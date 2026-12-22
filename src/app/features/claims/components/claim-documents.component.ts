import { DatePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { finalize } from 'rxjs';

import { NotificationService } from '../../../core/http/notification.service';
import { extractApiError } from '../../../core/models/api.models';
import {
  ACCEPTED_DOCUMENT_EXTENSIONS,
  formatDocumentSize,
  validateClaimDocumentFile,
} from '../../../shared/utils/claim-document.validation';
import { ClaimDocumentsApiService } from '../data-access/claim-documents-api.service';
import { ClaimDocumentDto } from '../models/document.models';

const PREVIEWABLE_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
]);

export interface DocumentPreviewState {
  document: ClaimDocumentDto;
  kind: 'image' | 'pdf' | 'text';
  objectUrl: string;
  safeUrl: SafeResourceUrl;
  textContent: string | null;
}

@Component({
  selector: 'app-claim-documents',
  imports: [DatePipe],
  templateUrl: './claim-documents.component.html',
})
export class ClaimDocumentsComponent {
  private readonly documentsApi = inject(ClaimDocumentsApiService);
  private readonly notificationService = inject(NotificationService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);

  readonly claimId = input.required<string>();
  readonly readOnly = input<boolean>(false);
  readonly documentsCountChange = output<number>();

  readonly documents = signal<ClaimDocumentDto[]>([]);
  readonly loading = signal(false);
  readonly uploading = signal(false);
  readonly dragActive = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly busyDocumentId = signal<string | null>(null);
  readonly preview = signal<DocumentPreviewState | null>(null);

  readonly acceptedFileExtensions = ACCEPTED_DOCUMENT_EXTENSIONS;

  constructor() {
    effect(() => {
      const id = this.claimId();
      if (!id) {
        return;
      }
      untracked(() => {
        this.closePreview();
        this.loadDocuments(id);
      });
    });

    this.destroyRef.onDestroy(() => this.revokeActivePreviewUrl());
  }

  refresh(): void {
    const id = this.claimId();
    if (id) {
      this.loadDocuments(id);
    }
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0] ?? null;
    if (inputEl) {
      inputEl.value = '';
    }
    if (file) {
      this.uploadFile(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.readOnly()) {
      this.dragActive.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    if (this.readOnly()) {
      return;
    }
    const file = event.dataTransfer?.files?.[0] ?? null;
    if (file) {
      this.uploadFile(file);
    }
  }

  uploadFile(file: File): void {
    if (this.readOnly() || this.uploading()) {
      return;
    }

    const validationError = validateClaimDocumentFile(file);
    if (validationError) {
      this.errorMessage.set(validationError);
      return;
    }

    this.uploading.set(true);
    this.errorMessage.set(null);

    this.documentsApi
      .uploadDocument(this.claimId(), file)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: (uploaded) => {
          this.documents.update((existing) => {
            const updated = [uploaded, ...existing];
            this.documentsCountChange.emit(updated.length);
            return updated;
          });
          this.notificationService.showSuccess(
            `Uploaded "${uploaded.fileName}".`,
            'Document Uploaded',
          );
        },
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          const msg = apiError?.message ?? 'Failed to upload document.';
          this.errorMessage.set(msg);
          this.notificationService.showError(msg, 'Document Upload Failed');
        },
      });
  }

  downloadDocument(doc: ClaimDocumentDto): void {
    if (this.busyDocumentId()) {
      return;
    }
    this.busyDocumentId.set(doc.id);
    this.errorMessage.set(null);

    this.documentsApi
      .downloadDocument(this.claimId(), doc.id, false)
      .pipe(finalize(() => this.busyDocumentId.set(null)))
      .subscribe({
        next: (blob) => {
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = objectUrl;
          link.download = doc.fileName;
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        },
        error: () => {
          const msg = `Unable to download "${doc.fileName}".`;
          this.errorMessage.set(msg);
          this.notificationService.showError(msg, 'Download Failed');
        },
      });
  }

  previewDocument(doc: ClaimDocumentDto): void {
    if (!this.isPreviewable(doc.contentType) || this.busyDocumentId()) {
      return;
    }
    this.busyDocumentId.set(doc.id);
    this.errorMessage.set(null);

    this.documentsApi
      .downloadDocument(this.claimId(), doc.id, true)
      .pipe(finalize(() => this.busyDocumentId.set(null)))
      .subscribe({
        next: (blob) => {
          this.revokeActivePreviewUrl();
          const objectUrl = URL.createObjectURL(blob);
          const safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl);

          if (doc.contentType.startsWith('text/')) {
            blob
              .text()
              .then((text) => {
                this.preview.set({
                  document: doc,
                  kind: 'text',
                  objectUrl,
                  safeUrl,
                  textContent: text,
                });
              })
              .catch(() => {
                this.preview.set({
                  document: doc,
                  kind: 'text',
                  objectUrl,
                  safeUrl,
                  textContent: '(Unable to decode text content)',
                });
              });
            return;
          }

          this.preview.set({
            document: doc,
            kind: doc.contentType.startsWith('image/') ? 'image' : 'pdf',
            objectUrl,
            safeUrl,
            textContent: null,
          });
        },
        error: () => {
          const msg = `Unable to preview "${doc.fileName}".`;
          this.errorMessage.set(msg);
          this.notificationService.showError(msg, 'Preview Failed');
        },
      });
  }

  openPreviewInNewTab(): void {
    const active = this.preview();
    if (active) {
      window.open(active.objectUrl, '_blank', 'noopener');
    }
  }

  closePreview(): void {
    this.revokeActivePreviewUrl();
    this.preview.set(null);
  }

  isPreviewable(contentType: string | null | undefined): boolean {
    if (!contentType) {
      return false;
    }
    return PREVIEWABLE_TYPES.has(contentType.toLowerCase());
  }

  isSafeHttpUrl(url: string | null | undefined): boolean {
    if (!url) {
      return false;
    }
    return url.startsWith('https://') || url.startsWith('http://');
  }

  formatBytes(sizeBytes: number): string {
    return formatDocumentSize(sizeBytes);
  }

  private loadDocuments(claimId: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.documentsApi
      .listDocuments(claimId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (docs) => {
          this.documents.set(docs);
          this.documentsCountChange.emit(docs.length);
        },
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          this.errorMessage.set(apiError?.message ?? 'Unable to load claim documents.');
        },
      });
  }

  private revokeActivePreviewUrl(): void {
    const current = this.preview();
    if (current?.objectUrl) {
      URL.revokeObjectURL(current.objectUrl);
    }
  }
}

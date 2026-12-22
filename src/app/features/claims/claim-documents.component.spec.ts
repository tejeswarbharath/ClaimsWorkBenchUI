import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClaimDocumentDto } from '../../core/models/document.models';
import { ClaimDocumentsComponent } from './claim-documents.component';

describe('ClaimDocumentsComponent', () => {
  let fixture: ComponentFixture<ClaimDocumentsComponent>;
  let component: ClaimDocumentsComponent;
  let httpMock: HttpTestingController;

  const sampleDoc: ClaimDocumentDto = {
    id: 'doc-1',
    claimId: 'claim-101',
    fileName: 'police-report.pdf',
    contentType: 'application/pdf',
    sizeBytes: 15360,
    storageUri: 'gs://protectyou-claims-documents/claims/claim-101/doc-1-police-report.pdf',
    consoleUrl:
      'https://console.cloud.google.com/storage/browser/_details/protectyou-claims-documents/claims/claim-101/doc-1-police-report.pdf',
    uploadedByUserId: 'user-1',
    uploadedByName: 'Maya Lin',
    uploadedAt: '2026-12-22T12:00:00Z',
  };

  function setup(initialDocs: ClaimDocumentDto[] = []): void {
    TestBed.configureTestingModule({
      imports: [ClaimDocumentsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ClaimDocumentsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('claimId', 'claim-101');
    fixture.detectChanges();

    httpMock.expectOne('/api/claims/claim-101/documents').flush(initialDocs);
    fixture.detectChanges();
  }

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('loads and displays documents with storage URI and GCS Console link', () => {
    setup([sampleDoc]);

    expect(
      fixture.nativeElement.querySelector('[data-testid="documents-count-badge"]')?.textContent?.trim(),
    ).toBe('1');
    expect(
      fixture.nativeElement.querySelector('[data-testid="document-row-doc-1"]')?.textContent,
    ).toContain('police-report.pdf');
    expect(
      fixture.nativeElement.querySelector('[data-testid="document-storage-uri-doc-1"]')?.textContent?.trim(),
    ).toBe(sampleDoc.storageUri);

    const consoleLink = fixture.nativeElement.querySelector(
      '[data-testid="document-console-link-doc-1"]',
    ) as HTMLAnchorElement | null;
    expect(consoleLink?.getAttribute('href')).toBe(sampleDoc.consoleUrl);
  });

  it('uploads selected file and prepends returned document', () => {
    setup([]);
    expect(fixture.nativeElement.querySelector('[data-testid="documents-empty"]')).not.toBeNull();

    const file = new File(['invoice bytes'], 'repair-invoice.pdf', { type: 'application/pdf' });
    component.uploadFile(file);

    const postReq = httpMock.expectOne('/api/claims/claim-101/documents');
    expect(postReq.request.method).toBe('POST');
    postReq.flush({
      ...sampleDoc,
      id: 'doc-2',
      fileName: 'repair-invoice.pdf',
    });
    fixture.detectChanges();

    expect(component.documents()).toHaveLength(1);
    expect(
      fixture.nativeElement.querySelector('[data-testid="document-row-doc-2"]')?.textContent,
    ).toContain('repair-invoice.pdf');
  });

  it('rejects empty, oversized, or unsupported file types before invoking API', () => {
    setup([]);

    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
    component.uploadFile(emptyFile);
    fixture.detectChanges();
    expect(component.errorMessage()).toContain('empty');

    const exeFile = new File(['MZ'], 'bad.exe', { type: 'application/octet-stream' });
    component.uploadFile(exeFile);
    fixture.detectChanges();
    expect(component.errorMessage()).toContain('Unsupported file type');

    httpMock.expectNone('/api/claims/claim-101/documents');
  });

  it('opens and closes inline preview modal and triggers download', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-doc-url');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    setup([sampleDoc]);

    const previewBtn = fixture.nativeElement.querySelector(
      '[data-testid="document-preview-btn-doc-1"]',
    ) as HTMLButtonElement;
    previewBtn.click();

    const previewReq = httpMock.expectOne('/api/claims/claim-101/documents/doc-1/download?inline=true');
    previewReq.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    fixture.detectChanges();

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.querySelector('[data-testid="document-preview-modal"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="preview-pdf-frame"]')).not.toBeNull();

    const closeBtn = fixture.nativeElement.querySelector(
      '[data-testid="preview-close-btn"]',
    ) as HTMLButtonElement;
    closeBtn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="document-preview-modal"]')).toBeNull();
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-doc-url');

    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const downloadBtn = fixture.nativeElement.querySelector(
      '[data-testid="document-download-btn-doc-1"]',
    ) as HTMLButtonElement;
    downloadBtn.click();

    const downloadReq = httpMock.expectOne('/api/claims/claim-101/documents/doc-1/download?inline=false');
    downloadReq.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    fixture.detectChanges();

    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
  });

  it('hides upload dropzone in readOnly mode while emitting loaded count and allowing downloads', () => {
    setup([sampleDoc]);
    const counts: number[] = [];
    component.documentsCountChange.subscribe((count) => counts.push(count));

    fixture.componentRef.setInput('readOnly', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="document-dropzone"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="documents-readonly-notice"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="document-download-btn-doc-1"]'),
    ).not.toBeNull();

    component.refresh();
    httpMock.expectOne('/api/claims/claim-101/documents').flush([sampleDoc]);
    fixture.detectChanges();
    expect(counts).toEqual([1]);
  });
});

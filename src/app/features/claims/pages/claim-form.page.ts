import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, concatMap, finalize, from, map, of, switchMap, toArray } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { MetaService } from '../../../core/http/meta.service';
import { NotificationService } from '../../../core/http/notification.service';
import { extractApiError } from '../../../core/models/api.models';
import { ClaimFormOptionsResponse, ClaimingAsset, IncidentType, InspectionAuthority, InsuranceTier, MarketCode, SettlementType } from '../../../core/models/meta.models';
import {
  ACCEPTED_DOCUMENT_EXTENSIONS,
  formatDocumentSize,
  validateClaimDocumentFile,
} from '../../../shared/utils/claim-document.validation';
import { ClaimAuditTimelineComponent } from '../components/claim-audit-timeline.component';
import { ClaimDocumentsComponent } from '../components/claim-documents.component';
import { ClaimWorkflowPanelComponent } from '../components/claim-workflow-panel.component';
import { ClaimDocumentsApiService } from '../data-access/claim-documents-api.service';
import { ClaimTransitionResult } from '../data-access/claim-workflow-api.service';
import { ClaimDetailResult, ClaimsApiService } from '../data-access/claims-api.service';
import { ClaimDetailResponse, ClaimUpsertRequest } from '../models/claim.models';
import { DEFAULT_CLAIM_FORM_OPTIONS } from '../models/default-claim-options';
import { ClaimEventResponse } from '../models/workflow.models';

@Component({
  selector: 'app-claim-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    ClaimDocumentsComponent,
    ClaimWorkflowPanelComponent,
    ClaimAuditTimelineComponent,
  ],
  templateUrl: './claim-form.page.html',
})
export class ClaimFormPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly claimsApi = inject(ClaimsApiService);
  private readonly claimDocumentsApi = inject(ClaimDocumentsApiService);
  private readonly metaService = inject(MetaService);
  private readonly notificationService = inject(NotificationService);
  protected readonly authService = inject(AuthService);

  readonly acceptedDocumentExtensions = ACCEPTED_DOCUMENT_EXTENSIONS;

  readonly claimId = signal<string | null>(null);
  readonly isEditMode = computed(() => this.claimId() !== null);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);
  readonly submitFieldErrors = signal<string[]>([]);
  readonly conflictStatus = signal<409 | 412 | null>(null);
  readonly conflictDetected = computed(() => this.conflictStatus() !== null);

  readonly loadedClaim = signal<ClaimDetailResponse | null>(null);
  readonly currentEtag = signal<string | null>(null);
  readonly highlightedReviewMode = signal<string | null>(null);
  readonly latestAuditEvent = signal<ClaimEventResponse | null>(null);
  readonly auditRefreshTrigger = signal(0);
  readonly claimDocumentsCount = signal<number | null>(null);

  readonly pendingDocuments = signal<File[]>([]);
  readonly pendingDocumentsError = signal<string | null>(null);
  readonly pendingDocumentsTouched = signal(false);
  readonly createDragActive = signal(false);

  readonly formOptions = computed<ClaimFormOptionsResponse>(
    () => this.metaService.options() ?? DEFAULT_CLAIM_FORM_OPTIONS,
  );

  readonly isClaimOwner = computed(() => {
    const claim = this.loadedClaim();
    const user = this.authService.currentUser();
    return !!claim && !!user && claim.ownerUserId === user.id;
  });

  readonly canManageDocuments = computed(
    () => !this.isEditMode() || this.authService.isAdmin() || this.isClaimOwner(),
  );

  readonly canExecuteWorkflow = computed(
    () => this.authService.isAdmin() || this.isClaimOwner(),
  );

  readonly isReadOnly = computed(() => {
    const claim = this.loadedClaim();
    if (!claim) {
      return false;
    }
    if (this.authService.isAdmin()) {
      return false;
    }
    return !this.isClaimOwner() || !claim.editableByCurrentUser || claim.status !== 'SUBMITTED';
  });

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
    email: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(255),
    ]),
    contactNumber: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(40)]),
    addressLine1: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(255),
    ]),
    addressLine2: this.fb.nonNullable.control('', [Validators.maxLength(255)]),
    city: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(120)]),
    pinCode: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(30)]),

    insuranceName: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(200),
    ]),
    insuranceType: this.fb.nonNullable.control<InsuranceTier>('GOLD_TIER', [Validators.required]),
    market: this.fb.nonNullable.control<MarketCode>('US', [Validators.required]),
    currency: this.fb.control<string>({ value: 'USD', disabled: true }),

    claimingAsset: this.fb.nonNullable.control<ClaimingAsset>('CARS', [Validators.required]),
    incidentType: this.fb.nonNullable.control<IncidentType>('ROAD_ACCIDENT', [
      Validators.required,
    ]),
    incidentInspectionAuthority: this.fb.nonNullable.control<InspectionAuthority>('POLICE', [
      Validators.required,
    ]),
    incidentLocation: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(500),
    ]),
    settlementType: this.fb.nonNullable.control<SettlementType>('CASHLESS_GARAGE_REPAIR', [
      Validators.required,
    ]),

    directorName: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
    directorEmail: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(255),
    ]),
    claimAdjusterName: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(150),
    ]),
    claimAdjusterEmail: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(255),
    ]),

    estimatedTotalRepairCosts: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    totalInsuredSum: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),

    partnerRepairCompany: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(200),
    ]),
    repairContactName: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(150),
    ]),
    repairContactNumber: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(40),
    ]),
    repairContactEmail: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(255),
    ]),
    repairCompanyFullAddress: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(500),
    ]),
  });

  readonly selectedMarketMeta = computed(() => {
    const code = this.form.controls.market.value;
    return this.formOptions().markets.find((market) => market.code === code) ?? null;
  });

  ngOnInit(): void {
    this.metaService.getFormOptions().subscribe({
      next: () => {
        if (!this.isEditMode()) {
          this.syncCurrencyForMarket(this.form.controls.market.value);
        }
      },
      error: () => {
        // Fallback options already cover all 6 markets and enum dropdowns
      },
    });

    this.form.controls.market.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((marketCode) => {
        this.syncCurrencyForMarket(marketCode);
      });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      this.claimId.set(id);
      if (id) {
        this.fetchClaim(id);
      } else {
        this.resetForCreateMode();
      }
    });

    this.route.queryParamMap?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((query) => {
      this.highlightedReviewMode.set(query.get('action'));
    });
  }

  onWorkflowUpdated(result: ClaimTransitionResult): void {
    this.conflictStatus.set(null);
    this.applyLoadedResult({ claim: result.claim, etag: result.etag });
    this.latestAuditEvent.set(result.event);
  }

  onConflictDetected(status: 409 | 412): void {
    this.conflictStatus.set(status);
  }

  reloadClaim(): void {
    const id = this.claimId();
    if (id) {
      this.fetchClaim(id, true);
    }
  }

  onCreateDocumentsSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement | null;
    const files = inputEl?.files ? Array.from(inputEl.files) : [];
    if (inputEl) {
      inputEl.value = '';
    }
    if (files.length > 0) {
      this.addPendingDocuments(files);
    }
  }

  onCreateDragOver(event: DragEvent): void {
    event.preventDefault();
    this.createDragActive.set(true);
  }

  onCreateDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.createDragActive.set(false);
  }

  onCreateDrop(event: DragEvent): void {
    event.preventDefault();
    this.createDragActive.set(false);
    const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    if (files.length > 0) {
      this.addPendingDocuments(files);
    }
  }

  addPendingDocuments(files: readonly File[]): void {
    this.pendingDocumentsTouched.set(true);
    let next = [...this.pendingDocuments()];
    for (const file of files) {
      const error = validateClaimDocumentFile(file);
      if (error) {
        this.pendingDocumentsError.set(error);
        return;
      }
      const alreadyAdded = next.some(
        (existing) => existing.name === file.name && existing.size === file.size,
      );
      if (!alreadyAdded) {
        next.push(file);
      }
    }
    this.pendingDocuments.set(next);
    this.pendingDocumentsError.set(
      next.length === 0
        ? 'At least one supporting document is required before submitting the claim.'
        : null,
    );
  }

  removePendingDocument(index: number): void {
    this.pendingDocumentsTouched.set(true);
    const updated = this.pendingDocuments().filter((_, idx) => idx !== index);
    this.pendingDocuments.set(updated);
    this.pendingDocumentsError.set(
      updated.length === 0
        ? 'At least one supporting document is required before submitting the claim.'
        : null,
    );
  }

  formatFileSize(sizeBytes: number): string {
    return formatDocumentSize(sizeBytes);
  }

  onSubmit(): void {
    if (this.isReadOnly() || this.saving()) {
      return;
    }

    this.submitError.set(null);
    this.submitFieldErrors.set([]);
    this.conflictStatus.set(null);

    const existingId = this.claimId();
    const missingInitialDoc = !existingId && this.pendingDocuments().length === 0;
    if (missingInitialDoc) {
      this.pendingDocumentsTouched.set(true);
      this.pendingDocumentsError.set(
        'At least one supporting document is required before submitting the claim.',
      );
    }

    if (this.form.invalid || missingInitialDoc) {
      this.form.markAllAsTouched();
      this.submitError.set(
        missingInitialDoc && this.form.invalid
          ? 'Please fix the highlighted validation errors and attach at least one supporting document before submitting.'
          : missingInitialDoc
            ? 'Please attach at least one supporting document before clicking Submit Claim.'
            : 'Please fix the highlighted validation errors before saving.',
      );
      return;
    }

    const payload = this.buildPayload();
    this.saving.set(true);

    if (existingId) {
      this.claimsApi
        .updateClaim(existingId, payload, this.currentEtag())
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (result) => {
            this.applyLoadedResult(result);
            this.notificationService.showSuccess(
              'Claim details saved successfully.',
              'Claim Updated',
            );
          },
          error: (err: unknown) => this.handleSubmitError(err),
        });
      return;
    }

    const filesToUpload = [...this.pendingDocuments()];
    let firstUploadError: string | null = null;
    this.claimsApi
      .createClaim(payload)
      .pipe(
        switchMap((createdResult) =>
          from(filesToUpload).pipe(
            concatMap((file) =>
              this.claimDocumentsApi.uploadDocument(createdResult.claim.id, file).pipe(
                map(() => true),
                catchError((err: unknown) => {
                  if (!firstUploadError) {
                    const apiErr = extractApiError(err);
                    const httpStatus = err instanceof HttpErrorResponse && err.status > 0 ? `HTTP ${err.status}` : null;
                    firstUploadError = apiErr?.message ?? httpStatus ?? 'storage upload error';
                  }
                  return of(false);
                }),
              ),
            ),
            toArray(),
            map((uploadResults) => ({ createdResult, uploadResults })),
          ),
        ),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: ({ createdResult, uploadResults }) => {
          this.applyLoadedResult(createdResult);
          const uploadedCount = uploadResults.filter(Boolean).length;
          const failedCount = uploadResults.length - uploadedCount;
          this.pendingDocuments.set([]);
          this.pendingDocumentsError.set(null);

          if (failedCount > 0) {
            const detailSuffix = firstUploadError ? ` (${firstUploadError})` : '';
            this.notificationService.showWarning(
              `Claim created, but ${failedCount} supporting document(s) failed to upload${detailSuffix}. Please re-upload below before submitting to the Director.`,
              'Document Upload Incomplete',
            );
          } else {
            this.notificationService.showSuccess(
              `New claim created in Submitted status with ${uploadedCount} supporting document(s).`,
              'Claim Submitted',
            );
          }
          void this.router.navigate(['/claims', createdResult.claim.id]);
        },
        error: (err: unknown) => this.handleSubmitError(err),
      });
  }

  fieldError(controlName: keyof typeof this.form.controls): string | null {
    const control = this.form.controls[controlName];
    if (!control.invalid || (!control.touched && !control.dirty)) {
      return null;
    }
    const serverError = control.getError('server') as unknown;
    if (typeof serverError === 'string') {
      return serverError;
    }
    if (control.hasError('required')) {
      return 'This field is required.';
    }
    if (control.hasError('email')) {
      return 'Enter a valid email address.';
    }
    if (control.hasError('min')) {
      return 'Value must be 0 or greater.';
    }
    if (control.hasError('maxlength')) {
      const maxErr = control.getError('maxlength') as { requiredLength: number };
      return `Must be at most ${maxErr.requiredLength} characters.`;
    }
    return 'Invalid value.';
  }

  private fetchClaim(id: string, refreshAuditTimeline = false): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.submitError.set(null);
    this.submitFieldErrors.set([]);
    this.conflictStatus.set(null);

    this.claimsApi
      .getClaim(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (result) => {
          this.latestAuditEvent.set(null);
          this.applyLoadedResult(result);
          if (refreshAuditTimeline) {
            this.auditRefreshTrigger.update((seq) => seq + 1);
            this.notificationService.showInfo(
              `Loaded latest claim (v${result.claim.version}) and refreshed audit timeline.`,
              'Claim Reloaded',
            );
          }
        },
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          this.loadedClaim.set(null);
          this.currentEtag.set(null);
          this.loadError.set(apiError?.message ?? 'Unable to load claim details.');
        },
      });
  }

  private applyLoadedResult(result: ClaimDetailResult): void {
    const claim = result.claim;
    this.loadedClaim.set(claim);
    this.currentEtag.set(result.etag);

    this.form.enable({ emitEvent: false });
    this.form.patchValue(
      {
        name: claim.name,
        email: claim.email,
        contactNumber: claim.contactNumber,
        addressLine1: claim.addressLine1,
        addressLine2: claim.addressLine2 ?? '',
        city: claim.city,
        pinCode: claim.pinCode,
        insuranceName: claim.insuranceName,
        insuranceType: claim.insuranceType,
        market: claim.market,
        currency: claim.currency,
        claimingAsset: claim.claimingAsset,
        incidentType: claim.incidentType,
        incidentInspectionAuthority: claim.incidentInspectionAuthority,
        incidentLocation: claim.incidentLocation,
        settlementType: claim.settlementType,
        directorName: claim.directorName,
        directorEmail: claim.directorEmail,
        claimAdjusterName: claim.claimAdjusterName,
        claimAdjusterEmail: claim.claimAdjusterEmail,
        estimatedTotalRepairCosts: claim.estimatedTotalRepairCosts,
        totalInsuredSum: claim.totalInsuredSum,
        partnerRepairCompany: claim.partnerRepairCompany,
        repairContactName: claim.repairContactName,
        repairContactNumber: claim.repairContactNumber,
        repairContactEmail: claim.repairContactEmail,
        repairCompanyFullAddress: claim.repairCompanyFullAddress,
      },
      { emitEvent: false },
    );

    if (this.isReadOnly()) {
      this.form.disable({ emitEvent: false });
    } else {
      this.form.controls.currency.disable({ emitEvent: false });
    }
    this.form.markAsPristine();
  }

  private resetForCreateMode(): void {
    this.loadedClaim.set(null);
    this.currentEtag.set(null);
    this.latestAuditEvent.set(null);
    this.auditRefreshTrigger.set(0);
    this.claimDocumentsCount.set(null);
    this.pendingDocuments.set([]);
    this.pendingDocumentsError.set(null);
    this.pendingDocumentsTouched.set(false);
    this.createDragActive.set(false);
    this.loadError.set(null);
    this.submitError.set(null);
    this.submitFieldErrors.set([]);
    this.conflictStatus.set(null);

    this.form.enable({ emitEvent: false });
    this.form.reset(
      {
        name: '',
        email: '',
        contactNumber: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        pinCode: '',
        insuranceName: '',
        insuranceType: 'GOLD_TIER',
        market: 'US',
        currency: this.metaService.resolveCurrencyForMarket('US'),
        claimingAsset: 'CARS',
        incidentType: 'ROAD_ACCIDENT',
        incidentInspectionAuthority: 'POLICE',
        incidentLocation: '',
        settlementType: 'CASHLESS_GARAGE_REPAIR',
        directorName: '',
        directorEmail: '',
        claimAdjusterName: '',
        claimAdjusterEmail: '',
        estimatedTotalRepairCosts: null,
        totalInsuredSum: null,
        partnerRepairCompany: '',
        repairContactName: '',
        repairContactNumber: '',
        repairContactEmail: '',
        repairCompanyFullAddress: '',
      },
      { emitEvent: false },
    );
    this.form.controls.currency.disable({ emitEvent: false });
    this.form.markAsPristine();
  }

  private syncCurrencyForMarket(marketCode: MarketCode): void {
    const resolved = this.metaService.resolveCurrencyForMarket(marketCode);
    this.form.controls.currency.setValue(resolved, { emitEvent: false });
  }

  private buildPayload(): ClaimUpsertRequest {
    const raw = this.form.getRawValue();
    const resolvedCurrency = this.metaService.resolveCurrencyForMarket(raw.market);
    const addressLine2 = raw.addressLine2.trim();

    return {
      name: raw.name.trim(),
      email: raw.email.trim(),
      contactNumber: raw.contactNumber.trim(),
      addressLine1: raw.addressLine1.trim(),
      addressLine2: addressLine2.length > 0 ? addressLine2 : null,
      city: raw.city.trim(),
      pinCode: raw.pinCode.trim(),
      insuranceName: raw.insuranceName.trim(),
      insuranceType: raw.insuranceType,
      market: raw.market,
      currency: resolvedCurrency,
      claimingAsset: raw.claimingAsset,
      incidentType: raw.incidentType,
      incidentInspectionAuthority: raw.incidentInspectionAuthority,
      incidentLocation: raw.incidentLocation.trim(),
      settlementType: raw.settlementType,
      directorName: raw.directorName.trim(),
      directorEmail: raw.directorEmail.trim(),
      claimAdjusterName: raw.claimAdjusterName.trim(),
      claimAdjusterEmail: raw.claimAdjusterEmail.trim(),
      estimatedTotalRepairCosts: Number(raw.estimatedTotalRepairCosts ?? 0),
      totalInsuredSum: Number(raw.totalInsuredSum ?? 0),
      partnerRepairCompany: raw.partnerRepairCompany.trim(),
      repairContactName: raw.repairContactName.trim(),
      repairContactNumber: raw.repairContactNumber.trim(),
      repairContactEmail: raw.repairContactEmail.trim(),
      repairCompanyFullAddress: raw.repairCompanyFullAddress.trim(),
      version: this.loadedClaim()?.version ?? null,
    };
  }

  private handleSubmitError(err: unknown): void {
    const apiError = extractApiError(err);
    const statusCode = apiError?.status ?? (err instanceof HttpErrorResponse ? err.status : null);

    if (statusCode === 409 || statusCode === 412) {
      this.conflictStatus.set(statusCode);
      this.submitError.set(
        apiError?.message ?? 'Stale ETag detected. Reload the latest claim before saving.',
      );
      return;
    }

    if (!apiError) {
      this.submitError.set('Unable to save claim. Please try again.');
      return;
    }

    this.submitError.set(apiError.message);

    if (apiError.fieldErrors.length > 0) {
      this.submitFieldErrors.set(
        apiError.fieldErrors.map((detail) => `${detail.field}: ${detail.message}`),
      );
      for (const detail of apiError.fieldErrors) {
        const control = this.form.get(detail.field);
        if (control) {
          control.setErrors({ server: detail.message });
          control.markAsTouched();
        }
      }
    }
  }
}

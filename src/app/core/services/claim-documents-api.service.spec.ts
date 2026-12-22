import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ClaimDocumentDto } from '../models/document.models';
import { ClaimDocumentsApiService } from './claim-documents-api.service';

describe('ClaimDocumentsApiService', () => {
  let service: ClaimDocumentsApiService;
  let httpMock: HttpTestingController;

  const sampleDoc: ClaimDocumentDto = {
    id: 'doc-1',
    claimId: 'claim-101',
    fileName: 'police-report.pdf',
    contentType: 'application/pdf',
    sizeBytes: 2048,
    storageUri: 'gs://protectyou-claims-documents/claims/claim-101/doc-1-police-report.pdf',
    consoleUrl:
      'https://console.cloud.google.com/storage/browser/_details/protectyou-claims-documents/claims/claim-101/doc-1-police-report.pdf',
    uploadedByUserId: 'user-1',
    uploadedByName: 'Maya Lin',
    uploadedAt: '2026-12-22T12:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClaimDocumentsApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lists documents for a claim', () => {
    let result: ClaimDocumentDto[] | undefined;
    service.listDocuments('claim-101').subscribe((docs) => (result = docs));

    const req = httpMock.expectOne('/api/claims/claim-101/documents');
    expect(req.request.method).toBe('GET');
    req.flush([sampleDoc]);

    expect(result).toEqual([sampleDoc]);
  });

  it('uploads multipart file with form field named file', () => {
    const file = new File(['hello pdf'], 'police-report.pdf', { type: 'application/pdf' });
    let uploaded: ClaimDocumentDto | undefined;
    service.uploadDocument('claim-101', file).subscribe((doc) => (uploaded = doc));

    const req = httpMock.expectOne('/api/claims/claim-101/documents');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('file')).toBeTruthy();
    req.flush(sampleDoc);

    expect(uploaded?.id).toBe('doc-1');
  });

  it('downloads document binary blob with inline parameter', () => {
    let blob: Blob | undefined;
    service.downloadDocument('claim-101', 'doc-1', true).subscribe((data) => (blob = data));

    const req = httpMock.expectOne('/api/claims/claim-101/documents/doc-1/download?inline=true');
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['pdf-bytes'], { type: 'application/pdf' }));

    expect(blob?.size).toBeGreaterThan(0);
  });
});

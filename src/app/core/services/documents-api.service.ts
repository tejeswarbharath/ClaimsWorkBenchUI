import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL, apiEndpoints } from '../config/api.config';
import { ClaimDocumentDto } from '../models/document.models';

@Injectable({ providedIn: 'root' })
export class DocumentsApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = apiEndpoints(inject(API_BASE_URL));

  listDocuments(claimId: string): Observable<ClaimDocumentDto[]> {
    return this.http.get<ClaimDocumentDto[]>(this.endpoints.claims.documents(claimId));
  }

  uploadDocument(claimId: string, file: File): Observable<ClaimDocumentDto> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<ClaimDocumentDto>(this.endpoints.claims.documents(claimId), formData);
  }

  downloadDocumentBlob(
    claimId: string,
    documentId: string,
    inline = false,
  ): Observable<Blob> {
    return this.http.get(this.endpoints.claims.documentDownload(claimId, documentId, inline), {
      responseType: 'blob',
    });
  }
}

export interface ClaimDocumentDto {
  id: string;
  claimId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageUri: string;
  consoleUrl: string;
  uploadedByUserId: string;
  uploadedByName: string;
  uploadedAt: string;
}

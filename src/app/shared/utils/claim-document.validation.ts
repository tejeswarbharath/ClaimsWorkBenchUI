export const MAX_DOCUMENT_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export const ALLOWED_DOCUMENT_EXTENSIONS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'txt',
  'csv',
  'doc',
  'docx',
  'xlsx',
]);

export const ACCEPTED_DOCUMENT_EXTENSIONS =
  '.pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.doc,.docx,.xlsx';

/** Validates file size and MIME/extension against ClaimDocumentController limits. */
export function validateClaimDocumentFile(file: File): string | null {
  if (file.size <= 0) {
    return `"${file.name}" is empty.`;
  }
  if (file.size > MAX_DOCUMENT_FILE_SIZE_BYTES) {
    return `"${file.name}" exceeds the 10 MB maximum upload limit.`;
  }
  const mimeType = file.type.trim().toLowerCase();
  if (mimeType && ALLOWED_DOCUMENT_MIME_TYPES.has(mimeType)) {
    return null;
  }
  const dotIndex = file.name.lastIndexOf('.');
  if (dotIndex > 0 && dotIndex < file.name.length - 1) {
    const ext = file.name.substring(dotIndex + 1).toLowerCase();
    if (ALLOWED_DOCUMENT_EXTENSIONS.has(ext)) {
      return null;
    }
  }
  return `Unsupported file type for "${file.name}". Allowed formats: PDF, PNG, JPG, WEBP, TXT, CSV, DOC/DOCX, XLSX.`;
}

/** Formats byte lengths into human-readable labels. */
export function formatDocumentSize(sizeBytes: number): string {
  if (!Number.isFinite(sizeBytes) || sizeBytes < 0) {
    return '0 B';
  }
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }
  if (sizeBytes < 1024 * 1024) {
    return `${(sizeBytes / 1024).toFixed(1)} KB`;
  }
  return `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`;
}

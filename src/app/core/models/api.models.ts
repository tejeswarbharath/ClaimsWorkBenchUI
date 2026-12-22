import { HttpErrorResponse } from '@angular/common/http';

export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  fieldErrors: FieldErrorDetail[];
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export function extractApiError(error: unknown): ApiError | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }
  const payload = error.error;
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const candidate = payload as Partial<ApiError>;
  if (typeof candidate.code !== 'string' || typeof candidate.message !== 'string') {
    return null;
  }
  return {
    timestamp: typeof candidate.timestamp === 'string' ? candidate.timestamp : '',
    status: typeof candidate.status === 'number' ? candidate.status : error.status,
    error: typeof candidate.error === 'string' ? candidate.error : error.statusText,
    code: candidate.code,
    message: candidate.message,
    path: typeof candidate.path === 'string' ? candidate.path : '',
    fieldErrors: Array.isArray(candidate.fieldErrors) ? candidate.fieldErrors : [],
  };
}

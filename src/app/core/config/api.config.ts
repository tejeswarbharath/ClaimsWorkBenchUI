import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    __CLAIMS_WORKBENCH_API_BASE_URL__?: string;
  }
}

/** Resolves the API base URL from optional runtime override or compile-time Angular environment. */
export function resolveApiBaseUrl(envApiBaseUrl: string = environment.apiBaseUrl): string {
  const runtimeOverride =
    typeof globalThis !== 'undefined'
      ? (globalThis as { __CLAIMS_WORKBENCH_API_BASE_URL__?: string }).__CLAIMS_WORKBENCH_API_BASE_URL__
      : undefined;
  const candidate = (runtimeOverride ?? envApiBaseUrl ?? '/api').trim();
  if (!candidate) {
    return '/api';
  }
  return candidate.replace(/\/+$/, '') || '/api';
}

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => resolveApiBaseUrl(),
});

export function apiEndpoints(baseUrl: string) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    auth: {
      login: `${normalizedBase}/auth/login`,
      me: `${normalizedBase}/auth/me`,
    },
    meta: {
      options: `${normalizedBase}/meta/options`,
      marketByCode: (code: string) => `${normalizedBase}/meta/markets/${encodeURIComponent(code)}`,
    },
    claims: {
      base: `${normalizedBase}/claims`,
      summary: `${normalizedBase}/claims/summary`,
      byId: (id: string) => `${normalizedBase}/claims/${encodeURIComponent(id)}`,
      documents: (claimId: string) =>
        `${normalizedBase}/claims/${encodeURIComponent(claimId)}/documents`,
      documentDownload: (claimId: string, documentId: string, inline = false) =>
        `${normalizedBase}/claims/${encodeURIComponent(claimId)}/documents/${encodeURIComponent(documentId)}/download?inline=${inline}`,
      workflowActions: (claimId: string) =>
        `${normalizedBase}/claims/${encodeURIComponent(claimId)}/workflow/actions`,
      events: (claimId: string) =>
        `${normalizedBase}/claims/${encodeURIComponent(claimId)}/events`,
    },
  } as const;
}

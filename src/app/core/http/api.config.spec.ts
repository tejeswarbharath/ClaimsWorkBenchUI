import { TestBed } from '@angular/core/testing';
import { API_BASE_URL, apiEndpoints, resolveApiBaseUrl } from './api.config';

describe('api.config', () => {
  afterEach(() => {
    delete (globalThis as { __CLAIMS_WORKBENCH_API_BASE_URL__?: string })
      .__CLAIMS_WORKBENCH_API_BASE_URL__;
  });

  it('provides /api as the default API_BASE_URL in development and tests', () => {
    TestBed.configureTestingModule({});
    expect(TestBed.inject(API_BASE_URL)).toBe('/api');
  });

  it('normalizes trailing slashes and blank fallbacks in resolveApiBaseUrl', () => {
    expect(resolveApiBaseUrl('https://claims-workbench-api.onrender.com/api///')).toBe(
      'https://claims-workbench-api.onrender.com/api',
    );
    expect(resolveApiBaseUrl('   ')).toBe('/api');
  });

  it('prefers optional runtime global override when present', () => {
    (globalThis as { __CLAIMS_WORKBENCH_API_BASE_URL__?: string })
      .__CLAIMS_WORKBENCH_API_BASE_URL__ = 'https://custom-api.onrender.com/api/';

    expect(resolveApiBaseUrl('/api')).toBe('https://custom-api.onrender.com/api');
  });

  it('builds complete endpoint URLs from an absolute production base URL', () => {
    const endpoints = apiEndpoints('https://claims-workbench-api.onrender.com/api/');
    expect(endpoints.auth.login).toBe('https://claims-workbench-api.onrender.com/api/auth/login');
    expect(endpoints.claims.workflowActions('claim-1')).toBe(
      'https://claims-workbench-api.onrender.com/api/claims/claim-1/workflow/actions',
    );
    expect(endpoints.claims.documentDownload('claim-1', 'doc-2', true)).toBe(
      'https://claims-workbench-api.onrender.com/api/claims/claim-1/documents/doc-2/download?inline=true',
    );
  });
});

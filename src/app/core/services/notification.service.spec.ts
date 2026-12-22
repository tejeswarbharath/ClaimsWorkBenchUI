import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { extractApiError } from '../models/api.models';
import { NotificationService } from './notification.service';

describe('NotificationService and ApiError helpers', () => {
  let notificationService: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    notificationService = TestBed.inject(NotificationService);
  });

  it('adds, dismisses, and clears notifications', () => {
    const errorId = notificationService.showError('Unauthorized access', 'Auth Error', 0);
    notificationService.showSuccess('Claim saved', 'Saved', 0);

    expect(notificationService.notifications()).toHaveLength(2);
    expect(notificationService.notifications()[0].kind).toBe('error');

    notificationService.dismiss(errorId);
    expect(notificationService.notifications()).toHaveLength(1);
    expect(notificationService.notifications()[0].kind).toBe('success');

    notificationService.clear();
    expect(notificationService.notifications()).toHaveLength(0);
  });

  it('extracts structured ApiError payloads from HttpErrorResponse', () => {
    const httpError = new HttpErrorResponse({
      status: 409,
      statusText: 'Conflict',
      error: {
        timestamp: '2026-12-22T12:00:00Z',
        status: 409,
        error: 'Conflict',
        code: 'CONFLICT',
        message: 'Stale claim version',
        path: '/api/claims/123',
        fieldErrors: [],
      },
    });

    const parsed = extractApiError(httpError);
    expect(parsed?.code).toBe('CONFLICT');
    expect(parsed?.message).toBe('Stale claim version');
    expect(extractApiError(new Error('plain error'))).toBeNull();
  });
});

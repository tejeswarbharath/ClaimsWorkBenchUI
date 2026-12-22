import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { API_BASE_URL, apiEndpoints } from '../config/api.config';
import { extractApiError } from '../models/api.models';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

export const jwtAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const notificationService = inject(NotificationService);
  const baseUrl = inject(API_BASE_URL).replace(/\/+$/, '');
  const endpoints = apiEndpoints(baseUrl);

  const isApiRequest = req.url.startsWith(`${baseUrl}/`) || req.url === baseUrl;
  const isLoginRequest = req.url === endpoints.auth.login;

  let outgoing = req;
  if (isApiRequest && !isLoginRequest && !req.headers.has('Authorization')) {
    const token = authService.getValidAccessToken();
    if (token) {
      outgoing = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }

  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiRequest) {
        const apiError = extractApiError(error);
        if (error.status === 401 && !isLoginRequest) {
          authService.logout(true);
          notificationService.showError(
            apiError?.message ?? 'Your session has expired. Please sign in again.',
            'Authentication Required',
          );
        } else if (error.status === 403) {
          notificationService.showError(
            apiError?.message ?? 'You do not have permission to perform this action.',
            'Access Denied',
          );
        } else if (error.status === 409 || error.status === 412) {
          notificationService.showWarning(
            apiError?.message ??
              'This record was modified elsewhere. Reload the latest version and try again.',
            error.status === 412 ? 'Precondition Failed (412)' : 'Version Conflict (409)',
          );
        }
      }
      return throwError(() => error);
    }),
  );
};

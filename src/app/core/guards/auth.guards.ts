import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.getValidAccessToken() !== null) {
    return true;
  }

  const redirect = state.url && state.url !== '/login' ? state.url : undefined;
  return router.createUrlTree(['/login'], redirect ? { queryParams: { redirect } } : undefined);
};

export const guestOnlyGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.getValidAccessToken() !== null) {
    return router.createUrlTree(['/dashboard']);
  }

  return true;
};

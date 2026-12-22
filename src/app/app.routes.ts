import { Routes } from '@angular/router';

import { authGuard, guestOnlyGuard } from './core/guards/auth.guards';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'claims/new',
    canActivate: [authGuard],
    loadComponent: () => import('./features/claims/claim-form.page').then((m) => m.ClaimFormPage),
  },
  {
    path: 'claims/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./features/claims/claim-form.page').then((m) => m.ClaimFormPage),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage),
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];

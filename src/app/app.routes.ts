import { Routes } from '@angular/router';

import { authGuard, guestOnlyGuard } from './core/guards/auth.guards';
import { AppShellComponent } from './layout/app-shell.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    component: AppShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'claims/new',
        loadComponent: () =>
          import('./features/claims/claim-form.page').then((m) => m.ClaimFormPage),
      },
      {
        path: 'claims/:id',
        loadComponent: () =>
          import('./features/claims/claim-form.page').then((m) => m.ClaimFormPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];

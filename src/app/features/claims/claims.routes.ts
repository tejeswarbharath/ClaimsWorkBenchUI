import { Routes } from '@angular/router';

export const CLAIMS_ROUTES: Routes = [
  {
    path: 'new',
    loadComponent: () => import('./pages/claim-form.page').then((m) => m.ClaimFormPage),
  },
  {
    path: ':id',
    loadComponent: () => import('./pages/claim-form.page').then((m) => m.ClaimFormPage),
  },
];

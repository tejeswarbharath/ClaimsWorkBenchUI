import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <div class="p-8 max-w-4xl mx-auto">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Claims Dashboard</h1>
          <p class="mt-1 text-sm text-slate-600">
            Signed in as {{ authService.currentUser()?.name }}
            ({{ authService.currentUser()?.roleDisplayName }})
          </p>
        </div>
        <div class="flex gap-3">
          <a
            routerLink="/claims/new"
            class="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white"
          >
            New Claim
          </a>
          <button
            type="button"
            (click)="authService.logout(true)"
            class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  `,
})
export class DashboardPage {
  protected readonly authService = inject(AuthService);
}

import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Claims Dashboard</h1>
          <p class="mt-1 text-sm text-slate-600">
            Signed in as {{ authService.currentUser()?.name }}
            ({{ authService.currentUser()?.roleDisplayName }})
          </p>
        </div>
        <a
          routerLink="/claims/new"
          class="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
        >
          New Claim
        </a>
      </div>
    </div>
  `,
})
export class DashboardPage {
  protected readonly authService = inject(AuthService);
}

import { Component, inject } from '@angular/core';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile-page',
  template: `
    <div class="p-8 max-w-3xl mx-auto">
      <h1 class="text-2xl font-bold text-slate-900">User Profile</h1>
      <p class="mt-2 text-sm text-slate-600">{{ authService.currentUser()?.email }}</p>
    </div>
  `,
})
export class ProfilePage {
  protected readonly authService = inject(AuthService);
}

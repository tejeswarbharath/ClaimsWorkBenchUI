import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-profile-page',
  imports: [RouterLink],
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  protected readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  readonly refreshing = signal(false);
  readonly avatarLoadFailed = signal(false);

  readonly userInitials = computed(() => {
    const name = this.authService.currentUser()?.name?.trim() ?? '';
    if (!name) {
      return 'PY';
    }
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  refreshProfile(): void {
    this.refreshing.set(true);
    this.authService
      .loadCurrentUser()
      .pipe(finalize(() => this.refreshing.set(false)))
      .subscribe({
        next: () => {
          this.avatarLoadFailed.set(false);
          this.notificationService.showSuccess('User profile synchronized.', 'Profile Updated');
        },
        error: () => {
          this.notificationService.showError('Unable to refresh profile from server.');
        },
      });
  }
}

import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../core/services/auth.service';
import { AppNotification, NotificationService } from '../core/services/notification.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app-shell.component.html',
})
export class AppShellComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  protected readonly authService = inject(AuthService);
  protected readonly notificationService = inject(NotificationService);

  readonly menuOpen = signal(false);
  readonly avatarLoadFailed = signal(false);
  private readonly openedByHover = signal(false);

  readonly currentYear = new Date().getFullYear();

  readonly userInitials = computed(() => {
    const name = this.authService.currentUser()?.name?.trim() ?? '';
    if (!name) {
      return 'PY';
    }
    const parts = name.split(/\s+/).filter(Boolean);
    return parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  onMenuWrapperMouseEnter(): void {
    if (!this.menuOpen()) {
      this.menuOpen.set(true);
      this.openedByHover.set(true);
    }
  }

  onMenuWrapperMouseLeave(): void {
    this.menuOpen.set(false);
    this.openedByHover.set(false);
  }

  toggleUserMenu(): void {
    if (this.menuOpen() && this.openedByHover()) {
      this.openedByHover.set(false);
      return;
    }
    this.menuOpen.update((open) => !open);
    this.openedByHover.set(false);
  }

  closeUserMenu(): void {
    this.menuOpen.set(false);
    this.openedByHover.set(false);
  }

  onLogout(): void {
    this.closeUserMenu();
    this.authService.logout(true);
  }

  onAvatarError(): void {
    this.avatarLoadFailed.set(true);
  }

  notificationClasses(kind: AppNotification['kind']): string {
    switch (kind) {
      case 'error':
        return 'border-rose-200 bg-rose-50 text-rose-900';
      case 'warning':
        return 'border-amber-200 bg-amber-50 text-amber-900';
      case 'success':
        return 'border-emerald-200 bg-emerald-50 text-emerald-900';
      default:
        return 'border-sky-200 bg-sky-50 text-sky-900';
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.menuOpen()) {
      return;
    }
    const menuContainer = this.elementRef.nativeElement.querySelector('[data-testid="user-menu"]');
    if (menuContainer && event.target instanceof Node && !menuContainer.contains(event.target)) {
      this.closeUserMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.menuOpen()) {
      this.closeUserMenu();
    }
  }
}

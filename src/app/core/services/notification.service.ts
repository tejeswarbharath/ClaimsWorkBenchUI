import { Injectable, signal } from '@angular/core';

export type NotificationKind = 'error' | 'warning' | 'success' | 'info';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title?: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly items = signal<AppNotification[]>([]);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private sequence = 0;

  readonly notifications = this.items.asReadonly();

  showError(message: string, title = 'Request Failed', autoDismissMs = 0): string {
    return this.push('error', message, title, autoDismissMs);
  }

  showWarning(message: string, title = 'Attention', autoDismissMs = 6000): string {
    return this.push('warning', message, title, autoDismissMs);
  }

  showSuccess(message: string, title = 'Success', autoDismissMs = 4000): string {
    return this.push('success', message, title, autoDismissMs);
  }

  showInfo(message: string, title?: string, autoDismissMs = 4000): string {
    return this.push('info', message, title, autoDismissMs);
  }

  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.items.update((list) => list.filter((item) => item.id !== id));
  }

  clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.items.set([]);
  }

  private push(
    kind: NotificationKind,
    message: string,
    title: string | undefined,
    autoDismissMs: number,
  ): string {
    const id = `notice-${++this.sequence}`;
    this.items.update((list) => [...list, { id, kind, title, message }]);

    if (autoDismissMs > 0) {
      const timer = setTimeout(() => this.dismiss(id), autoDismissMs);
      this.timers.set(id, timer);
    }
    return id;
  }
}

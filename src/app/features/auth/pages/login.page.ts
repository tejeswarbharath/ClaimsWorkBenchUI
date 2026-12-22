import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { extractApiError } from '../../../core/models/api.models';

interface DemoAccount {
  label: string;
  roleLabel: string;
  name: string;
  email: string;
  password: string;
}

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly demoAccounts: readonly DemoAccount[] = [
    {
      label: 'Fill Admin',
      roleLabel: 'Admin',
      name: 'Aarav Mehta',
      email: 'admin@protectyou.insure',
      password: 'Admin@123',
    },
    {
      label: 'Fill Contributor',
      roleLabel: 'Contributor',
      name: 'Maya Lin',
      email: 'contributor@protectyou.insure',
      password: 'Contributor@123',
    },
  ];

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly fieldErrors = signal<string[]>([]);

  fillDemoAccount(account: DemoAccount): void {
    this.form.setValue({
      email: account.email,
      password: account.password,
    });
    this.form.markAsDirty();
    this.errorMessage.set(null);
    this.fieldErrors.set([]);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.fieldErrors.set([]);

    const { email, password } = this.form.getRawValue();
    this.authService
      .login({ email: email.trim(), password })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          const target = this.resolveRedirectTarget();
          void this.router.navigateByUrl(target);
        },
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          this.errorMessage.set(
            apiError?.message ?? 'Unable to sign in. Verify your credentials and try again.',
          );
          if (apiError?.fieldErrors.length) {
            this.fieldErrors.set(apiError.fieldErrors.map((detail) => `${detail.field}: ${detail.message}`));
          }
        },
      });
  }

  private resolveRedirectTarget(): string {
    const redirect = this.route.snapshot.queryParamMap.get('redirect');
    if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
      return redirect;
    }
    return '/dashboard';
  }
}

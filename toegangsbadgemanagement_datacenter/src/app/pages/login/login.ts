import { Component, inject, signal } from '@angular/core';
import { FormField, email, form, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [FormField],
  template: `
    <section class="login-wrapper">
      <div class="card login-card">
        <div class="login-header">
          <span class="accent-bar" aria-hidden="true"></span>
          <h1>Aanmelden</h1>
          <p class="subtitle">Log in met je account voor badgebeheer.</p>
        </div>

        <form novalidate (submit)="onSubmit($event)">
          <label>
            E-mailadres
            <input
              type="email"
              autocomplete="email"
              placeholder="naam@bedrijf.be"
              [formField]="loginForm.email"
            />
          </label>
          @if (loginForm.email().touched() && loginForm.email().invalid()) {
            @for (err of loginForm.email().errors(); track $index) {
              <p class="error">{{ err.message }}</p>
            }
          }

          <label>
            Wachtwoord
            <input
              type="password"
              autocomplete="current-password"
              [formField]="loginForm.password"
            />
          </label>
          @if (loginForm.password().touched() && loginForm.password().invalid()) {
            @for (err of loginForm.password().errors(); track $index) {
              <p class="error">{{ err.message }}</p>
            }
          }

          @if (errorMessage()) {
            <p class="banner-error">{{ errorMessage() }}</p>
          }

          <div class="actions">
            <button
              type="submit"
              class="btn-primary"
              [disabled]="loginForm().invalid() || submitting()"
            >
              {{ submitting() ? 'Bezig met inloggen...' : 'Inloggen' }}
            </button>
          </div>
        </form>
      </div>
    </section>
  `,
  styles: `
    .login-wrapper {
      display: flex;
      justify-content: center;
      padding-top: 2.5rem;
    }

    .login-card {
      width: 100%;
      max-width: 440px;
    }

    .login-header {
      margin-bottom: 1.25rem;
    }

    .accent-bar {
      display: block;
      width: 36px;
      height: 3px;
      background: var(--color-brand-red);
      margin-bottom: 0.75rem;
    }

    .subtitle {
      margin: 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }

    .actions {
      margin-top: 0.5rem;
    }

    @media (max-width: 480px) {
      .login-wrapper {
        padding-top: 1rem;
      }
    }
  `,
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  private readonly credentials = signal({
    email: '',
    password: '',
  });

  loginForm = form(this.credentials, (f) => {
    required(f.email, { message: 'E-mailadres is verplicht' });
    email(f.email, { message: 'Vul een geldig e-mailadres in' });
    required(f.password, { message: 'Wachtwoord is verplicht' });
  });

  errorMessage = signal('');
  submitting = signal(false);

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set('');

    if (this.loginForm().invalid()) {
      this.loginForm.email().markAsTouched();
      this.loginForm.password().markAsTouched();
      return;
    }

    this.submitting.set(true);
    try {
      const { email: userEmail, password } = this.credentials();
      await this.auth.login(userEmail.trim(), password);
      await this.router.navigate(['/dashboard']);
    } catch (error) {
      this.errorMessage.set((error as ApiError).message ?? 'Inloggen mislukt');
    } finally {
      this.submitting.set(false);
    }
  }
}

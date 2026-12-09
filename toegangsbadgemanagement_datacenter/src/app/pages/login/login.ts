import { Component, inject, signal } from '@angular/core';
import { FormField, email, form, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { BrandLogo } from '../../components/brand-logo/brand-logo';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [FormField, BrandLogo, UiIcon],
  template: `
    <div class="login-layout">
      <aside class="login-brand-panel">
        <div class="brand-panel-inner">
          <app-brand-logo variant="dark" />

          <div class="hero-copy">
            <span class="hero-tag">Datacenter Security Platform</span>
            <h1>Fysieke toegangscontrole voor kritieke datacenterinfrastructuur.</h1>
            <p>
              Beheer badges per klantorganisatie, verifieer serverruimtetoegang live en volg
              veiligheidsincidenten centraal op.
            </p>
          </div>

          <ul class="trust-list">
            <li>
              <span class="trust-icon"><app-icon name="lock" [size]="17" /></span>
              <div>
                <strong>Rolgebaseerde isolatie per organisatie</strong>
                <span>Strikte scheiding tussen klanten, NOC-beheerders en security.</span>
              </div>
            </li>
            <li>
              <span class="trust-icon"><app-icon name="shield-check" [size]="17" /></span>
              <div>
                <strong>Realtime badgeverificatie per serverruimte</strong>
                <span>Directe controle op geldigheid, badgeblokkades en ruimtereacties.</span>
              </div>
            </li>
            <li>
              <span class="trust-icon"><app-icon name="alert-triangle" [size]="17" /></span>
              <div>
                <strong>Centrale incidentopvolging</strong>
                <span>Meld, monitor en handel toegangsincidenten auditbaar af.</span>
              </div>
            </li>
          </ul>

          <div class="compliance-strip">
            <span>ISO 27001 Ready</span>
            <span>Multi-tenant Isolatie</span>
            <span>EU Operations</span>
          </div>
        </div>
      </aside>

      <main class="login-form-panel">
        <div class="login-box">
          <div class="mobile-logo">
            <app-brand-logo variant="light" />
          </div>

          <div class="card login-card">
            <div class="login-header">
              <p class="page-eyebrow">Sentrion Portal</p>
              <h2>Aanmelden</h2>
              <p class="subtitle">Log in met je Sentrion-account om verder te gaan.</p>
            </div>

            <form novalidate class="form-wide" (submit)="onSubmit($event)">
              <div class="field-group">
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
              </div>

              <div class="field-group">
                <label>
                  Wachtwoord
                  <div class="password-wrap">
                    <input
                      [type]="showPassword() ? 'text' : 'password'"
                      autocomplete="current-password"
                      placeholder="Voer je wachtwoord in"
                      [formField]="loginForm.password"
                    />
                    <button
                      type="button"
                      class="password-toggle"
                      [attr.aria-label]="showPassword() ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'"
                      [attr.aria-pressed]="showPassword()"
                      (click)="togglePassword()"
                    >
                      <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="17" />
                    </button>
                  </div>
                </label>
                @if (loginForm.password().touched() && loginForm.password().invalid()) {
                  @for (err of loginForm.password().errors(); track $index) {
                    <p class="error">{{ err.message }}</p>
                  }
                }
              </div>

              @if (errorMessage()) {
                <p class="banner-error">{{ errorMessage() }}</p>
              }

              <button
                type="submit"
                class="btn-primary submit-btn"
                [disabled]="loginForm().invalid() || submitting()"
              >
                <app-icon name="lock" [size]="16" />
                <span>{{ submitting() ? 'Bezig met inloggen...' : 'Inloggen' }}</span>
              </button>
            </form>

            <p class="security-note">
              <app-icon name="shield-check" [size]="14" />
              <span>Beveiligde verbinding via httpOnly-sessiecookie</span>
            </p>
          </div>
        </div>
      </main>
    </div>
  `,
  styles: `
    .login-layout {
      min-height: 100dvh;
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    }

    .login-brand-panel {
      position: relative;
      background:
        radial-gradient(circle at 85% 15%, rgba(45, 212, 191, 0.16), transparent 45%),
        radial-gradient(circle at 12% 88%, rgba(15, 118, 110, 0.2), transparent 50%),
        linear-gradient(160deg, var(--brand-obsidian) 0%, var(--brand-slate) 100%);
      color: #ffffff;
      padding: 2.75rem clamp(1.75rem, 4vw, 3.75rem);
      display: flex;
      align-items: center;
      overflow: hidden;
    }

    .login-brand-panel::before {
      content: '';
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
      background-size: 36px 36px;
      pointer-events: none;
    }

    .brand-panel-inner {
      position: relative;
      max-width: 520px;
      width: 100%;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 2rem;
    }

    .hero-tag {
      display: inline-block;
      margin-bottom: 0.75rem;
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      background: rgba(45, 212, 191, 0.12);
      border: 1px solid rgba(45, 212, 191, 0.32);
      color: var(--brand-teal-bright);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .hero-copy h1 {
      color: #ffffff;
      font-size: clamp(1.65rem, 1.35rem + 1.2vw, 2.25rem);
      line-height: 1.18;
      margin-bottom: 0.85rem;
    }

    .hero-copy p {
      margin: 0;
      color: rgba(255, 255, 255, 0.76);
      font-size: 0.95rem;
    }

    .trust-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .trust-list li {
      display: flex;
      align-items: flex-start;
      gap: 0.85rem;
    }

    .trust-icon {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(45, 212, 191, 0.28);
      color: var(--brand-teal-bright);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 0.1rem;
    }

    .trust-list strong {
      display: block;
      font-size: 0.9rem;
      color: #ffffff;
      margin-bottom: 0.15rem;
    }

    .trust-list span {
      display: block;
      font-size: 0.8125rem;
      color: rgba(255, 255, 255, 0.68);
    }

    .compliance-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      padding-top: 1.25rem;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
    }

    .compliance-strip span {
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 0.72rem;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.82);
    }

    .login-form-panel {
      background: var(--brand-canvas);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem 1.25rem;
    }

    .login-box {
      width: 100%;
      max-width: 420px;
    }

    .mobile-logo {
      display: none;
      margin-bottom: 1.25rem;
      justify-content: center;
    }

    .login-card {
      padding: 2rem;
      box-shadow: var(--shadow-md);
    }

    .login-header {
      margin-bottom: 1.5rem;
    }

    .login-header h2 {
      font-size: 1.45rem;
      margin-bottom: 0.3rem;
    }

    .subtitle {
      margin: 0;
      color: var(--brand-muted);
      font-size: 0.875rem;
    }

    .password-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .password-wrap input {
      padding-right: 2.75rem;
    }

    .password-toggle {
      position: absolute;
      right: 0.35rem;
      background: transparent;
      border: none;
      color: var(--brand-muted);
      padding: 0.35rem 0.45rem;
      min-height: 0;
    }

    .password-toggle:hover:not(:disabled) {
      background: var(--surface-alt);
      color: var(--brand-obsidian);
    }

    .submit-btn {
      width: 100%;
      margin-top: 0.4rem;
      padding: 0.68rem 1rem;
    }

    .security-note {
      margin: 1.25rem 0 0;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      font-size: 0.78rem;
      color: var(--brand-muted);
    }

    @media (max-width: 900px) {
      .login-layout {
        grid-template-columns: 1fr;
      }

      .login-brand-panel {
        display: none;
      }

      .mobile-logo {
        display: flex;
      }

      .login-card {
        padding: 1.5rem;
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

  showPassword = signal(false);
  errorMessage = signal('');
  submitting = signal(false);

  togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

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

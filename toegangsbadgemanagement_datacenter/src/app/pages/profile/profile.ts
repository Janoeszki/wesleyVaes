import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormField, email, form, minLength, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { BrandLogo } from '../../components/brand-logo/brand-logo';
import { StatusLabel } from '../../components/status-label/status-label';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-profile',
  imports: [DatePipe, FormField, RouterLink, BrandLogo, StatusLabel, UiIcon],
  template: `
    <section>
      <div class="page-head">
        <div>
          <p class="page-eyebrow">Account</p>
          <h1>Profiel</h1>
          <p class="page-subtitle">Beheer je accountgegevens, digitale pas en wachtwoordbeveiliging.</p>
        </div>
      </div>

      <div class="profile-grid">
        <div class="profile-col">
          <div class="card">
            <div class="account-head">
              <span class="avatar-chip avatar-chip-lg" aria-hidden="true">{{ initials() }}</span>
              <div class="account-copy">
                <h2>Account</h2>
                <span class="role-pill">{{ auth.roleLabel() }}</span>
              </div>
            </div>

            <dl class="meta-grid">
              <div>
                <dt>E-mailadres</dt>
                <dd>{{ auth.user()?.email }}</dd>
              </div>
              <div>
                <dt>Rol</dt>
                <dd>{{ auth.roleLabel() }}</dd>
              </div>
            </dl>
          </div>

          @if (auth.isBadgeowner()) {
            <div class="pass-card">
              <div class="pass-card-head">
                <div>
                  <p class="pass-card-kicker">Digitale Datacenterpas</p>
                  @if (auth.user()?.badgeowner; as badge) {
                    <p class="pass-card-number">{{ badge.badge_number }}</p>
                  } @else {
                    <p class="pass-card-number">Geen badge</p>
                  }
                </div>
                <app-brand-logo variant="dark" [compact]="true" />
              </div>

              @if (auth.user()?.badgeowner; as badge) {
                <dl class="pass-card-meta">
                  <div>
                    <dt>Type</dt>
                    <dd>{{ badge.badge_type }}</dd>
                  </div>
                  <div>
                    <dt>Geldig vanaf</dt>
                    <dd class="tabular-nums">{{ badge.valid_from | date: 'dd/MM/yyyy HH:mm' }}</dd>
                  </div>
                  <div>
                    <dt>Geldig tot</dt>
                    <dd class="tabular-nums">
                      @if (badge.valid_until) {
                        {{ badge.valid_until | date: 'dd/MM/yyyy HH:mm' }}
                      } @else {
                        Onbeperkt
                      }
                    </dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>
                      <app-status-label [status]="badge.status" [isValid]="badge.is_valid" />
                    </dd>
                  </div>
                </dl>
              } @else {
                <p class="pass-empty">Geen badgegegevens gekoppeld aan dit account.</p>
              }
            </div>
          }
        </div>

        <div class="profile-col">
          @if (auth.isBadgeowner()) {
            <div class="card">
              <div class="card-head">
                <h2>Mijn gegevens</h2>
              </div>
              <form novalidate class="form-wide" (submit)="onSaveProfile($event)">
                <div class="form-grid">
                  <div class="field-group">
                    <label>
                      Voornaam
                      <input type="text" [formField]="profileForm.first_name" />
                    </label>
                    @if (profileForm.first_name().touched() && profileForm.first_name().invalid()) {
                      @for (err of profileForm.first_name().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>

                  <div class="field-group">
                    <label>
                      Achternaam
                      <input type="text" [formField]="profileForm.last_name" />
                    </label>
                    @if (profileForm.last_name().touched() && profileForm.last_name().invalid()) {
                      @for (err of profileForm.last_name().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>

                  <div class="field-group">
                    <label>
                      Telefoonnummer (optioneel)
                      <input type="text" [formField]="profileForm.phone" />
                    </label>
                  </div>

                  <div class="field-group">
                    <label>
                      E-mailadres
                      <input type="email" autocomplete="email" [formField]="profileForm.email" />
                    </label>
                    @if (profileForm.email().touched() && profileForm.email().invalid()) {
                      @for (err of profileForm.email().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>
                </div>

                @if (profileError()) {
                  <div class="banner-error">
                    <p class="error">{{ profileError() }}</p>
                    @if (profileSessionExpired()) {
                      <a routerLink="/login">Opnieuw inloggen</a>
                    }
                  </div>
                }

                @if (profileSuccess()) {
                  <p class="banner-success">{{ profileSuccess() }}</p>
                }

                <div class="actions">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="profileForm().invalid() || savingProfile()"
                  >
                    {{ savingProfile() ? 'Bezig met opslaan...' : 'Gegevens opslaan' }}
                  </button>
                </div>
              </form>
            </div>
          }

          <div class="card">
            <div class="card-head">
              <h2>Wachtwoord wijzigen</h2>
              <button
                type="button"
                class="btn-ghost btn-sm"
                [attr.aria-pressed]="showPasswords()"
                (click)="showPasswords.set(!showPasswords())"
              >
                <app-icon [name]="showPasswords() ? 'eye-off' : 'eye'" [size]="15" />
                <span>{{ showPasswords() ? 'Verbergen' : 'Tonen' }}</span>
              </button>
            </div>

            <form novalidate class="form-wide" (submit)="onChangePassword($event)">
              <div class="field-group">
                <label>
                  Huidig wachtwoord
                  <input
                    [type]="showPasswords() ? 'text' : 'password'"
                    autocomplete="current-password"
                    [formField]="passwordForm.currentPassword"
                  />
                </label>
                @if (
                  passwordForm.currentPassword().touched() && passwordForm.currentPassword().invalid()
                ) {
                  @for (err of passwordForm.currentPassword().errors(); track $index) {
                    <p class="error">{{ err.message }}</p>
                  }
                }
              </div>

              <div class="form-grid">
                <div class="field-group">
                  <label>
                    Nieuw wachtwoord
                    <input
                      [type]="showPasswords() ? 'text' : 'password'"
                      autocomplete="new-password"
                      [formField]="passwordForm.newPassword"
                    />
                  </label>
                  @if (passwordForm.newPassword().touched() && passwordForm.newPassword().invalid()) {
                    @for (err of passwordForm.newPassword().errors(); track $index) {
                      <p class="error">{{ err.message }}</p>
                    }
                  }
                </div>

                <div class="field-group">
                  <label>
                    Bevestig nieuw wachtwoord
                    <input
                      [type]="showPasswords() ? 'text' : 'password'"
                      autocomplete="new-password"
                      [formField]="passwordForm.confirmPassword"
                    />
                  </label>
                  @if (
                    passwordForm.confirmPassword().touched() && passwordForm.confirmPassword().invalid()
                  ) {
                    @for (err of passwordForm.confirmPassword().errors(); track $index) {
                      <p class="error">{{ err.message }}</p>
                    }
                  }
                </div>
              </div>

              @if (passwordError()) {
                <div class="banner-error">
                  <p class="error">{{ passwordError() }}</p>
                  @if (passwordSessionExpired()) {
                    <a routerLink="/login">Opnieuw inloggen</a>
                  }
                </div>
              }

              @if (passwordSuccess()) {
                <p class="banner-success">{{ passwordSuccess() }}</p>
              }

              <div class="actions">
                <button
                  type="submit"
                  class="btn-primary"
                  [disabled]="passwordForm().invalid() || savingPassword()"
                >
                  <app-icon name="lock" [size]="15" />
                  <span>{{ savingPassword() ? 'Bezig met wijzigen...' : 'Wachtwoord wijzigen' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: `
    .profile-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
      gap: 1.25rem;
      align-items: start;
    }

    .profile-col {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .account-head {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      margin-bottom: 1.15rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid var(--border);
    }

    .account-copy h2 {
      margin: 0 0 0.25rem;
    }

    .role-pill {
      display: inline-block;
      padding: 0.15rem 0.55rem;
      border-radius: 999px;
      background: var(--brand-teal-soft);
      border: 1px solid var(--brand-teal-border);
      color: var(--brand-teal-hover);
      font-size: 0.75rem;
      font-weight: 700;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
      gap: 0.85rem;
      margin: 0;
    }

    .meta-grid dt {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--brand-muted);
      font-weight: 700;
    }

    .meta-grid dd {
      margin: 0.2rem 0 0;
      font-weight: 600;
      overflow-wrap: anywhere;
    }

    .pass-empty {
      margin: 0;
      color: rgba(255, 255, 255, 0.72);
      font-size: 0.875rem;
    }

    @media (max-width: 920px) {
      .profile-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class Profile {
  readonly auth = inject(Auth);

  private readonly profileModel = signal({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
  });

  private readonly passwordModel = signal({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  profileForm = form(this.profileModel, (f) => {
    required(f.first_name, { message: 'Voornaam is verplicht' });
    required(f.last_name, { message: 'Achternaam is verplicht' });
    required(f.email, { message: 'E-mailadres is verplicht' });
    email(f.email, { message: 'Vul een geldig e-mailadres in' });
  });

  passwordForm = form(this.passwordModel, (f) => {
    required(f.currentPassword, { message: 'Huidig wachtwoord is verplicht' });
    required(f.newPassword, { message: 'Nieuw wachtwoord is verplicht' });
    minLength(f.newPassword, 8, { message: 'Nieuw wachtwoord moet minimaal 8 tekens bevatten' });
    required(f.confirmPassword, { message: 'Bevestig het nieuwe wachtwoord' });
    validate(f.confirmPassword, ({ value, valueOf }) => {
      const confirmValue = value();
      if (!confirmValue) {
        return undefined;
      }
      return confirmValue !== valueOf(f.newPassword)
        ? { kind: 'mismatch', message: 'Wachtwoorden komen niet overeen' }
        : undefined;
    });
  });

  showPasswords = signal(false);

  savingProfile = signal(false);
  profileError = signal('');
  profileSessionExpired = signal(false);
  profileSuccess = signal('');

  savingPassword = signal(false);
  passwordError = signal('');
  passwordSessionExpired = signal(false);
  passwordSuccess = signal('');

  // Derives initials from badgeowner name when present, falling back to email prefix or 'SN'.
  initials = computed(() => {
    const badge = this.auth.user()?.badgeowner;
    if (badge) {
      return ((badge.first_name[0] ?? '') + (badge.last_name[0] ?? '')).toUpperCase() || 'SN';
    }
    const addr = this.auth.user()?.email ?? '';
    return (addr.split('@')[0] ?? '').slice(0, 2).toUpperCase() || 'SN';
  });

  constructor() {
    // Syncs the profile form whenever auth.user()?.badgeowner changes.
    effect(() => {
      const badge = this.auth.user()?.badgeowner;
      if (!badge) {
        return;
      }
      untracked(() => {
        this.profileForm().reset({
          first_name: badge.first_name,
          last_name: badge.last_name,
          phone: badge.phone ?? '',
          email: badge.email,
        });
      });
    });
  }

  async onSaveProfile(event: Event): Promise<void> {
    event.preventDefault();
    this.profileError.set('');
    this.profileSessionExpired.set(false);
    this.profileSuccess.set('');

    if (this.profileForm().invalid()) {
      this.profileForm().markAsTouched();
      return;
    }

    this.savingProfile.set(true);
    try {
      const values = this.profileModel();
      await this.auth.updateProfile({
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        phone: values.phone.trim() || null,
        email: values.email.trim(),
      });
      this.profileSuccess.set('Gegevens bijgewerkt');
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError.status === 401) {
        this.profileSessionExpired.set(true);
        this.profileError.set('Je sessie is verlopen, log opnieuw in');
      } else if (apiError.status === 403) {
        this.profileError.set('Je hebt geen rechten voor deze actie');
      } else {
        this.profileError.set(apiError.message ?? 'Bijwerken mislukt');
      }
    } finally {
      this.savingProfile.set(false);
    }
  }

  async onChangePassword(event: Event): Promise<void> {
    event.preventDefault();
    this.passwordError.set('');
    this.passwordSessionExpired.set(false);
    this.passwordSuccess.set('');

    if (this.passwordForm().invalid()) {
      this.passwordForm().markAsTouched();
      return;
    }

    this.savingPassword.set(true);
    try {
      const { currentPassword, newPassword } = this.passwordModel();
      await this.auth.changePassword(currentPassword, newPassword);
      this.passwordForm().reset({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      this.passwordSuccess.set('Wachtwoord gewijzigd');
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError.status === 401) {
        // PATCH /me/password also returns 401 when the current password is wrong
        if (apiError.message === 'Huidig wachtwoord is fout') {
          this.passwordError.set(apiError.message);
        } else {
          this.passwordSessionExpired.set(true);
          this.passwordError.set('Je sessie is verlopen, log opnieuw in');
        }
      } else if (apiError.status === 403) {
        this.passwordError.set('Je hebt geen rechten voor deze actie');
      } else {
        this.passwordError.set(apiError.message ?? 'Wachtwoord wijzigen mislukt');
      }
    } finally {
      this.savingPassword.set(false);
    }
  }
}

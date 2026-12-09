import { Component, OnInit, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormField, email, form, minLength, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import {
  BadgeType,
  Badgeowner,
  CreateBadgeownerPayload,
  UpdateBadgeownerPayload,
} from '../../models/badgeowner';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { LocationStore } from '../../services/location-store';
import { toApiDateTime, toInputDateTime } from '../../utils/date';

interface BadgeownerFormModel {
  companyId: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  badge_type: BadgeType;
  valid_from: string;
  valid_until: string;
  initialPassword: string;
}

@Component({
  selector: 'app-badgeowner-form',
  imports: [FormField, RouterLink],
  template: `
    <form novalidate class="form-wide" (submit)="onSubmit($event)">
      <div class="form-section">
        <h3 class="form-section-title">Persoonsgegevens</h3>
        <div class="form-grid">
          @if (showCompanySelect()) {
            <div class="field-group span-full">
              <label>
                Company
                <select [formField]="badgeForm.companyId">
                  <option value="">-- Kies een company --</option>
                  @for (company of locationStore.companies(); track company.id) {
                    <option [value]="'' + company.id">{{ company.name }}</option>
                  }
                </select>
              </label>
              @if (badgeForm.companyId().touched() && badgeForm.companyId().invalid()) {
                @for (err of badgeForm.companyId().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>
          }

          <div class="field-group">
            <label>
              Voornaam
              <input type="text" [formField]="badgeForm.first_name" />
            </label>
            @if (badgeForm.first_name().touched() && badgeForm.first_name().invalid()) {
              @for (err of badgeForm.first_name().errors(); track $index) {
                <p class="error">{{ err.message }}</p>
              }
            }
          </div>

          <div class="field-group">
            <label>
              Achternaam
              <input type="text" [formField]="badgeForm.last_name" />
            </label>
            @if (badgeForm.last_name().touched() && badgeForm.last_name().invalid()) {
              @for (err of badgeForm.last_name().errors(); track $index) {
                <p class="error">{{ err.message }}</p>
              }
            }
          </div>

          <div class="field-group">
            <label>
              E-mailadres
              <input type="email" [formField]="badgeForm.email" />
            </label>
            @if (badgeForm.email().touched() && badgeForm.email().invalid()) {
              @for (err of badgeForm.email().errors(); track $index) {
                <p class="error">{{ err.message }}</p>
              }
            }
          </div>

          <div class="field-group">
            <label>
              Telefoonnummer (optioneel)
              <input type="text" [formField]="badgeForm.phone" />
            </label>
          </div>
        </div>
      </div>

      <div class="form-section">
        <h3 class="form-section-title">Badgeconfiguratie</h3>
        <div class="form-grid">
          <div class="field-group span-full">
            <span class="readonly-label">Badgenummer</span>
            @if (mode() === 'edit' && initial(); as badge) {
              <p class="readonly-badge-row">
                <span class="badge-code">{{ badge.badge_number }}</span>
                <span class="muted">Automatisch gegenereerd, niet wijzigbaar</span>
              </p>
            } @else {
              <p class="muted">
                Wordt bij aanmaak automatisch als unieke UUID-sleutel gegenereerd door de server.
              </p>
            }
          </div>

          <div class="field-group">
            <label>
              Badgetype
              <select [formField]="badgeForm.badge_type" (change)="onTypeChange()">
                <option value="langdurig">Langdurig</option>
                <option value="tijdelijk">Tijdelijk</option>
              </select>
            </label>
            @if (badgeForm.badge_type().touched() && badgeForm.badge_type().invalid()) {
              @for (err of badgeForm.badge_type().errors(); track $index) {
                <p class="error">{{ err.message }}</p>
              }
            }
          </div>

          <div class="field-group">
            <label>
              Geldig vanaf
              <input type="datetime-local" [formField]="badgeForm.valid_from" />
            </label>
            @if (badgeForm.valid_from().touched() && badgeForm.valid_from().invalid()) {
              @for (err of badgeForm.valid_from().errors(); track $index) {
                <p class="error">{{ err.message }}</p>
              }
            }
          </div>

          @if (formModel().badge_type === 'tijdelijk') {
            <div class="field-group">
              <label>
                Geldig tot
                <input type="datetime-local" [formField]="badgeForm.valid_until" />
              </label>
              @if (badgeForm.valid_until().touched() && badgeForm.valid_until().invalid()) {
                @for (err of badgeForm.valid_until().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>
          }

          @if (mode() === 'create') {
            <div class="field-group span-full">
              <label>
                Initieel wachtwoord
                <input
                  type="password"
                  autocomplete="new-password"
                  [formField]="badgeForm.initialPassword"
                />
              </label>
              @if (badgeForm.initialPassword().touched() && badgeForm.initialPassword().invalid()) {
                @for (err of badgeForm.initialPassword().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>
          }
        </div>
      </div>

      @if (errorMessage()) {
        <div class="banner-error">
          <p class="error">{{ errorMessage() }}</p>
          @if (sessionExpired()) {
            <a routerLink="/login">Opnieuw inloggen</a>
          }
        </div>
      }

      <div class="actions">
        <button type="submit" class="btn-primary" [disabled]="badgeForm().invalid() || saving()">
          {{ saving() ? 'Bezig met opslaan...' : mode() === 'create' ? 'Badgeowner aanmaken' : 'Wijzigingen opslaan' }}
        </button>
      </div>
    </form>
  `,
  styles: `
    .readonly-label {
      font-size: 0.8125rem;
      font-weight: 600;
      color: var(--brand-obsidian);
    }

    .readonly-badge-row {
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.6rem;
    }
  `,
})
export class BadgeownerForm implements OnInit {
  private readonly auth = inject(Auth);
  private readonly store = inject(BadgeownerStore);
  readonly locationStore = inject(LocationStore);

  initial = input<Badgeowner | null>(null);
  mode = input<'create' | 'edit'>('create');
  saved = output<Badgeowner>();

  // Only superadmin and noc_admin choose the company; the API derives it for clients.
  showCompanySelect = computed(() => this.auth.role() !== 'client');

  readonly formModel = signal<BadgeownerFormModel>(this.createEmptyModel());

  badgeForm = form(this.formModel, (f) => {
    required(f.companyId, {
      message: 'Kies een bedrijf',
      when: () => this.showCompanySelect(),
    });
    required(f.first_name, { message: 'Voornaam is verplicht' });
    required(f.last_name, { message: 'Achternaam is verplicht' });
    required(f.email, { message: 'E-mailadres is verplicht' });
    email(f.email, { message: 'Vul een geldig e-mailadres in' });
    required(f.badge_type, { message: 'Badgetype is verplicht' });
    required(f.valid_from, { message: 'Startdatum is verplicht' });

    required(f.initialPassword, {
      message: 'Initieel wachtwoord is verplicht',
      when: () => this.mode() === 'create',
    });
    minLength(f.initialPassword, 8, {
      message: 'Wachtwoord moet minimaal 8 tekens bevatten',
      when: () => this.mode() === 'create',
    });

    required(f.valid_until, {
      message: 'Einddatum is verplicht voor een tijdelijke badge',
      when: ({ valueOf }) => valueOf(f.badge_type) === 'tijdelijk',
    });

    // Enforces that temporary badges end strictly after valid_from.
    validate(f.valid_until, ({ value, valueOf }) => {
      if (valueOf(f.badge_type) !== 'tijdelijk') {
        return undefined;
      }
      const from = valueOf(f.valid_from);
      const until = value();
      if (!from || !until) {
        return undefined;
      }
      if (new Date(until) <= new Date(from)) {
        return {
          kind: 'dateOrder',
          message: 'De einddatum moet na de startdatum liggen',
        };
      }
      return undefined;
    });
  });

  saving = signal(false);
  errorMessage = signal('');
  sessionExpired = signal(false);

  constructor() {
    // Populates the form when editing an existing badgeowner without re-triggering signal tracking.
    effect(() => {
      const badge = this.initial();
      if (!badge) {
        return;
      }
      untracked(() => {
        this.badgeForm().reset({
          companyId: String(badge.company_id),
          first_name: badge.first_name,
          last_name: badge.last_name,
          email: badge.email,
          phone: badge.phone ?? '',
          badge_type: badge.badge_type,
          valid_from: toInputDateTime(badge.valid_from),
          valid_until: toInputDateTime(badge.valid_until),
          initialPassword: '',
        });
      });
    });
  }

  async ngOnInit(): Promise<void> {
    if (this.showCompanySelect() && this.locationStore.companies().length === 0) {
      try {
        await this.locationStore.loadCompanies();
      } catch (error) {
        this.handleError(error);
      }
    }
  }

  // Clears valid_until when switching back to a permanent badge.
  onTypeChange(): void {
    if (this.formModel().badge_type === 'langdurig' && this.formModel().valid_until) {
      this.formModel.update((current) => ({ ...current, valid_until: '' }));
    }
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set('');
    this.sessionExpired.set(false);

    if (this.badgeForm().invalid()) {
      this.badgeForm().markAsTouched();
      return;
    }

    this.saving.set(true);
    try {
      const values = this.formModel();
      const validFromApi = toApiDateTime(values.valid_from);
      const validUntilApi =
        values.badge_type === 'tijdelijk' ? toApiDateTime(values.valid_until) : null;

      let result: Badgeowner;

      if (this.mode() === 'create') {
        const payload: CreateBadgeownerPayload = {
          first_name: values.first_name.trim(),
          last_name: values.last_name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim() || null,
          badge_type: values.badge_type,
          valid_from: validFromApi,
          valid_until: validUntilApi,
          initialPassword: values.initialPassword,
        };
        if (this.showCompanySelect() && values.companyId) {
          payload.companyId = Number(values.companyId);   // API expects camelCase companyId
        }
        result = await this.store.create(payload);
        this.badgeForm().reset(this.createEmptyModel());
      } else {
        const badgeId = this.initial()?.id;
        if (!badgeId) {
          return;
        }
        const payload: UpdateBadgeownerPayload = {
          first_name: values.first_name.trim(),
          last_name: values.last_name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim() || null,
          badge_type: values.badge_type,
          valid_from: validFromApi,
          valid_until: validUntilApi,
        };
        if (this.showCompanySelect() && values.companyId) {
          payload.companyId = Number(values.companyId);
        }
        result = await this.store.update(badgeId, payload);
      }

      this.saved.emit(result);
    } catch (error) {
      this.handleError(error);
    } finally {
      this.saving.set(false);
    }
  }

  private createEmptyModel(): BadgeownerFormModel {
    return {
      companyId: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      badge_type: 'langdurig',
      valid_from: toInputDateTime(new Date().toISOString()),
      valid_until: '',
      initialPassword: '',
    };
  }

  private handleError(error: unknown): void {
    const apiError = error as ApiError;
    if (apiError.status === 401) {
      this.sessionExpired.set(true);
      this.errorMessage.set('Je sessie is verlopen, log opnieuw in');
      return;
    }
    if (apiError.status === 403) {
      this.errorMessage.set('Je hebt geen rechten voor deze actie');
      return;
    }
    this.errorMessage.set(apiError.message ?? 'Opslaan mislukt');
  }
}

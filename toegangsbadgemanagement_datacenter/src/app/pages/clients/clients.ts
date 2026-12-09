import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormField, email, form, minLength, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { ApiError } from '../../services/api';
import { ClientStore } from '../../services/client-store';
import { ConfirmService } from '../../services/confirm';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-clients',
  imports: [FormField, RouterLink, UiIcon],
  template: `
    <section>
      <div class="page-head">
        <div>
          <p class="page-eyebrow">Beheer</p>
          <h1>Clients</h1>
          <p class="page-subtitle">Beheer klantaccounts en toegangsstatus per organisatie.</p>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Totaal clients</span>
            <span class="kpi-icon kpi-slate"><app-icon name="users" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ clientStore.clients().length }}</div>
          <div class="kpi-sub">Geregistreerde klantaccounts</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Actief</span>
            <span class="kpi-icon kpi-emerald"><app-icon name="check" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ activeCount() }}</div>
          <div class="kpi-sub">Met geldige portaaltoegang</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Gedeactiveerd</span>
            <span class="kpi-icon kpi-amber"><app-icon name="lock" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ inactiveCount() }}</div>
          <div class="kpi-sub">Inactief gezet voor audit behoud</div>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="banner-error feedback-box">
          <p class="error">{{ errorMessage() }}</p>
          @if (sessionExpired()) {
            <a routerLink="/login">Opnieuw inloggen</a>
          }
        </div>
      }

      @if (successMessage()) {
        <p class="banner-success feedback-box">{{ successMessage() }}</p>
      }

      <div class="clients-grid">
        <div class="card">
          <div class="card-head">
            <h2>Overzicht</h2>
            <span class="count-pill">{{ clientStore.clients().length }} accounts</span>
          </div>
          <div class="table-wrap">
            <table class="responsive-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Actie</th>
                </tr>
              </thead>
              <tbody>
                @for (client of clientStore.clients(); track client.id) {
                  <tr>
                    <td data-label="Account">
                      <div class="user-cell">
                        <span class="avatar-chip" aria-hidden="true">{{ emailInitials(client.email) }}</span>
                        <span class="user-cell-name">{{ client.email }}</span>
                      </div>
                    </td>
                    <td data-label="Company">{{ client.company_name ?? '-' }}</td>
                    <td data-label="Status">
                      @if (client.is_active === 1) {
                        <span class="status-pill status-actief">
                          <span class="status-dot" aria-hidden="true"></span>
                          Actief
                        </span>
                      } @else {
                        <span class="status-pill status-ingetrokken">
                          <span class="status-dot" aria-hidden="true"></span>
                          Inactief
                        </span>
                      }
                    </td>
                    <td data-label="Actie">
                      @if (client.is_active === 1) {
                        <button
                          type="button"
                          class="btn-danger btn-sm"
                          [disabled]="busy()"
                          (click)="deactivateClient(client.id, client.email)"
                        >
                          Deactiveren
                        </button>
                      } @else {
                        <span class="muted">Gedeactiveerd</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="empty-cell">
                      <div class="empty-state">
                        <app-icon name="users" [size]="24" />
                        <strong>Geen clients gevonden</strong>
                        <span>Maak rechts een nieuw klantaccount aan voor een bedrijf.</span>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card create-card">
          <div class="card-head">
            <h2>Nieuwe client</h2>
          </div>
          <form novalidate class="form-wide" (submit)="onCreate($event)">
            <div class="field-group">
              <label>
                E-mailadres
                <input type="email" autocomplete="email" [formField]="clientForm.email" />
              </label>
              @if (clientForm.email().touched() && clientForm.email().invalid()) {
                @for (err of clientForm.email().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>

            <div class="field-group">
              <label>
                Wachtwoord
                <input type="password" autocomplete="new-password" [formField]="clientForm.password" />
              </label>
              @if (clientForm.password().touched() && clientForm.password().invalid()) {
                @for (err of clientForm.password().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>

            <div class="field-group">
              <label>
                Company
                <select [formField]="clientForm.companyId">
                  <option value="">-- Kies een company --</option>
                  @for (company of locationStore.companies(); track company.id) {
                    <option [value]="'' + company.id">{{ company.name }}</option>
                  }
                </select>
              </label>
              @if (clientForm.companyId().touched() && clientForm.companyId().invalid()) {
                @for (err of clientForm.companyId().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>

            <div class="actions">
              <button
                type="submit"
                class="btn-primary submit-full"
                [disabled]="clientForm().invalid() || saving()"
              >
                <app-icon name="plus" [size]="16" />
                <span>{{ saving() ? 'Bezig met opslaan...' : 'Client aanmaken' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `,
  styles: `
    .feedback-box {
      margin-bottom: 1rem;
    }

    .clients-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
      gap: 1.25rem;
      align-items: start;
    }

    .submit-full {
      width: 100%;
    }

    .empty-cell {
      padding: 0;
    }

    @media (max-width: 960px) {
      .clients-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class Clients implements OnInit {
  readonly clientStore = inject(ClientStore);
  readonly locationStore = inject(LocationStore);
  private readonly confirmService = inject(ConfirmService);

  private readonly formModel = signal({
    email: '',
    password: '',
    companyId: '',
  });

  clientForm = form(this.formModel, (f) => {
    required(f.email, { message: 'E-mailadres is verplicht' });
    email(f.email, { message: 'Vul een geldig e-mailadres in' });
    required(f.password, { message: 'Wachtwoord is verplicht' });
    minLength(f.password, 8, { message: 'Wachtwoord moet minimaal 8 tekens bevatten' });
    required(f.companyId, { message: 'Kies een company' });
  });

  saving = signal(false);
  busy = signal(false);
  errorMessage = signal('');
  sessionExpired = signal(false);
  successMessage = signal('');

  activeCount = computed(
    () => this.clientStore.clients().filter((client) => client.is_active === 1).length,
  );

  inactiveCount = computed(
    () => this.clientStore.clients().filter((client) => client.is_active !== 1).length,
  );

  emailInitials(addr: string): string {
    const local = addr.split('@')[0] ?? '';
    return local.slice(0, 2).toUpperCase() || 'CL';
  }

  async ngOnInit(): Promise<void> {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    try {
      await Promise.all([this.clientStore.load(), this.locationStore.loadCompanies()]);
    } catch (error) {
      this.handleError(error);
    }
  }

  async onCreate(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.successMessage.set('');

    if (this.clientForm().invalid()) {
      this.clientForm().markAsTouched();
      return;
    }

    this.saving.set(true);
    try {
      const { email: clientEmail, password, companyId } = this.formModel();
      await this.clientStore.create({
        email: clientEmail.trim(),
        password,
        companyId: Number(companyId),
      });
      this.clientForm().reset({ email: '', password: '', companyId: '' });
      this.successMessage.set('Client aangemaakt');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.saving.set(false);
    }
  }

  async deactivateClient(id: number, clientEmail: string): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Client deactiveren',
      message: `Het account ${clientEmail} krijgt geen portaaltoegang meer, maar auditgegevens blijven bewaard.`,
      confirmLabel: 'Deactiveren',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.successMessage.set('');
    this.busy.set(true);

    try {
      await this.clientStore.deactivate(id);
      this.successMessage.set('Client gedeactiveerd');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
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
    this.errorMessage.set(apiError.message ?? 'Er ging iets mis');
  }
}

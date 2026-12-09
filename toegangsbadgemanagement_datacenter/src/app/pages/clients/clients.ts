import { Component, OnInit, inject, signal } from '@angular/core';
import { FormField, email, form, minLength, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../services/api';
import { ClientStore } from '../../services/client-store';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-clients',
  imports: [FormField, RouterLink],
  template: `
    <section>
      <div class="page-head">
        <h1>Clients</h1>
        <p class="muted">Beheer klantaccounts per organisatie.</p>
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

      <div class="card list-card">
        <h2>Overzicht</h2>
        <div class="table-wrap">
          <table class="responsive-table">
            <thead>
              <tr>
                <th>E-mailadres</th>
                <th>Company</th>
                <th>Actief</th>
                <th>Actie</th>
              </tr>
            </thead>
            <tbody>
              @for (client of clientStore.clients(); track client.id) {
                <tr>
                  <td data-label="E-mailadres">{{ client.email }}</td>
                  <td data-label="Company">{{ client.company_name ?? '-' }}</td>
                  <td data-label="Actief">
                    @if (client.is_active === 1) {
                      <span class="status-actief">Ja</span>
                    } @else {
                      <span class="status-ingetrokken">Nee</span>
                    }
                  </td>
                  <td data-label="Actie">
                    @if (client.is_active === 1) {
                      <button
                        type="button"
                        class="btn-danger"
                        [disabled]="busy()"
                        (click)="deactivateClient(client.id)"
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
                  <td colspan="4" class="empty-cell">Geen clients gevonden</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>Nieuwe client</h2>
        <form novalidate (submit)="onCreate($event)">
          <label>
            E-mailadres
            <input type="email" autocomplete="email" [formField]="clientForm.email" />
          </label>
          @if (clientForm.email().touched() && clientForm.email().invalid()) {
            @for (err of clientForm.email().errors(); track $index) {
              <p class="error">{{ err.message }}</p>
            }
          }

          <label>
            Wachtwoord
            <input type="password" autocomplete="new-password" [formField]="clientForm.password" />
          </label>
          @if (clientForm.password().touched() && clientForm.password().invalid()) {
            @for (err of clientForm.password().errors(); track $index) {
              <p class="error">{{ err.message }}</p>
            }
          }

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

          <div class="actions">
            <button
              type="submit"
              class="btn-primary"
              [disabled]="clientForm().invalid() || saving()"
            >
              {{ saving() ? 'Bezig met opslaan...' : 'Client aanmaken' }}
            </button>
          </div>
        </form>
      </div>
    </section>
  `,
  styles: `
    .page-head {
      margin-bottom: 1rem;
    }

    .page-head h1 {
      margin-bottom: 0.2rem;
    }

    .muted {
      margin: 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }

    .feedback-box {
      margin-bottom: 1rem;
    }

    .list-card {
      margin-bottom: 1.25rem;
    }

    .empty-cell {
      text-align: center;
      color: var(--color-muted);
      padding: 1.25rem;
    }
  `,
})
export class Clients implements OnInit {
  readonly clientStore = inject(ClientStore);
  readonly locationStore = inject(LocationStore);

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

  async deactivateClient(id: number): Promise<void> {
    if (!confirm('Client deactiveren?')) {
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

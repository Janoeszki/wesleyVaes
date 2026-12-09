import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormField, form, maxLength, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { IncidentStatus } from '../../models/incident';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { IncidentStore } from '../../services/incident-store';

@Component({
  selector: 'app-incidents',
  imports: [DatePipe, FormField, RouterLink],
  template: `
    <section>
      <div class="page-head">
        <h1>Incidenten</h1>
        <p class="muted">
          Veiligheidsmeldingen over badges. Openstaand:
          <strong class="tabular-nums">{{ incidentStore.openCount() }}</strong>
        </p>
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
        <div class="filter-bar">
          <label>
            Filter op status
            <select [value]="statusFilter()" (change)="onStatusFilter($event)">
              <option value="">Alle incidenten</option>
              <option value="open">Open</option>
              <option value="afgehandeld">Afgehandeld</option>
            </select>
          </label>
        </div>

        <div class="table-wrap">
          <table class="responsive-table">
            <thead>
              <tr>
                <th>Tijdstip</th>
                <th>Badgeowner</th>
                <th>Badgenummer</th>
                <th>Reden</th>
                <th>Gemeld door</th>
                <th>Status</th>
                @if (auth.canResolveIncidents()) {
                  <th>Actie</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (inc of incidentStore.incidents(); track inc.id) {
                <tr>
                  <td data-label="Tijdstip" class="tabular-nums col-nowrap">
                    {{ inc.created_at | date: 'dd/MM/yyyy HH:mm' }}
                  </td>
                  <td data-label="Badgeowner">
                    <a [routerLink]="['/badgeowners', inc.badgeowner_id]">
                      {{ inc.first_name }} {{ inc.last_name }}
                    </a>
                  </td>
                  <td data-label="Badgenummer" class="tabular-nums col-nowrap">
                    {{ inc.badge_number }}
                  </td>
                  <td data-label="Reden" class="cell-stack">{{ inc.reason }}</td>
                  <td data-label="Gemeld door">{{ inc.reported_by_email }}</td>
                  <td data-label="Status" class="col-nowrap">
                    @if (inc.status === 'open') {
                      <span class="status-geblokkeerd">Open</span>
                    } @else {
                      <span class="status-actief">Afgehandeld</span>
                    }
                  </td>
                  @if (auth.canResolveIncidents()) {
                    <td data-label="Actie" class="col-nowrap">
                      @if (inc.status === 'open') {
                        <button
                          type="button"
                          class="btn-secondary"
                          [disabled]="busy()"
                          (click)="toggleStatus(inc.id, 'afgehandeld')"
                        >
                          Afhandelen
                        </button>
                      } @else {
                        <button
                          type="button"
                          class="btn-secondary"
                          [disabled]="busy()"
                          (click)="toggleStatus(inc.id, 'open')"
                        >
                          Heropenen
                        </button>
                      }
                    </td>
                  }
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="auth.canResolveIncidents() ? 7 : 6" class="empty-cell">
                    Geen incidenten gevonden
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (auth.canReportIncidents()) {
        <div class="card">
          <h2>Incident melden</h2>
          <form novalidate (submit)="onReport($event)">
            <label>
              Badgeowner
              <select [formField]="reportForm.badgeownerId">
                <option value="">-- Kies een badgeowner --</option>
                @for (b of badgeownerStore.badgeowners(); track b.id) {
                  <option [value]="'' + b.id">
                    {{ b.first_name }} {{ b.last_name }} ({{ b.badge_number }})
                  </option>
                }
              </select>
            </label>
            @if (reportForm.badgeownerId().touched() && reportForm.badgeownerId().invalid()) {
              @for (err of reportForm.badgeownerId().errors(); track $index) {
                <p class="error">{{ err.message }}</p>
              }
            }

            <label>
              Reden
              <textarea rows="3" [formField]="reportForm.reason"></textarea>
            </label>
            @if (reportForm.reason().touched() && reportForm.reason().invalid()) {
              @for (err of reportForm.reason().errors(); track $index) {
                <p class="error">{{ err.message }}</p>
              }
            }

            <div class="actions">
              <button
                type="submit"
                class="btn-primary"
                [disabled]="reportForm().invalid() || busy()"
              >
                {{ busy() ? 'Bezig met melden...' : 'Incident melden' }}
              </button>
            </div>
          </form>
        </div>
      }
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

    @media (min-width: 769px) {
      .col-nowrap {
        white-space: nowrap;
      }
    }
  `,
})
export class Incidents implements OnInit {
  readonly auth = inject(Auth);
  readonly incidentStore = inject(IncidentStore);
  readonly badgeownerStore = inject(BadgeownerStore);

  private readonly reportModel = signal({
    badgeownerId: '',
    reason: '',
  });

  reportForm = form(this.reportModel, (f) => {
    required(f.badgeownerId, { message: 'Kies een badgeowner' });
    required(f.reason, { message: 'Reden is verplicht' });
    maxLength(f.reason, 500, { message: 'Reden mag maximaal 500 tekens bevatten' });
  });

  statusFilter = signal('');
  busy = signal(false);
  errorMessage = signal('');
  sessionExpired = signal(false);
  successMessage = signal('');

  async ngOnInit(): Promise<void> {
    this.clearFeedback();
    try {
      await Promise.all([this.incidentStore.load(), this.badgeownerStore.load()]);
    } catch (error) {
      this.handleError(error);
    }
  }

  async onStatusFilter(event: Event): Promise<void> {
    const value = (event.target as HTMLSelectElement).value;
    this.statusFilter.set(value);
    this.clearFeedback();

    try {
      await this.incidentStore.load((value as IncidentStatus) || undefined);
    } catch (error) {
      this.handleError(error);
    }
  }

  async onReport(event: Event): Promise<void> {
    event.preventDefault();
    this.clearFeedback();

    if (this.reportForm().invalid()) {
      this.reportForm().markAsTouched();
      return;
    }

    this.busy.set(true);
    try {
      const { badgeownerId, reason } = this.reportModel();
      await this.incidentStore.report(Number(badgeownerId), reason.trim());
      this.reportForm().reset({ badgeownerId: '', reason: '' });
      this.successMessage.set('Incident gemeld');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  async toggleStatus(id: number, nextStatus: IncidentStatus): Promise<void> {
    this.clearFeedback();
    this.busy.set(true);
    try {
      await this.incidentStore.setStatus(id, nextStatus);
      this.successMessage.set('Incidentstatus bijgewerkt');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  private clearFeedback(): void {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.successMessage.set('');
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

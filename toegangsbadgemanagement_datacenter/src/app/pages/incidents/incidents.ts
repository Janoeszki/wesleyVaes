import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormField, form, maxLength, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { IncidentStatus } from '../../models/incident';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { IncidentStore } from '../../services/incident-store';

@Component({
  selector: 'app-incidents',
  imports: [DatePipe, FormField, RouterLink, UiIcon],
  template: `
    <section>
      <div class="page-head">
        <div>
          <p class="page-eyebrow">Beveiliging</p>
          <h1>Incidenten</h1>
          <p class="page-subtitle">Veiligheidsmeldingen over badges centraal bekijken en opvolgen.</p>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Openstaand</span>
            <span
              class="kpi-icon"
              [class.kpi-amber]="incidentStore.openCount() > 0"
              [class.kpi-emerald]="incidentStore.openCount() === 0"
            >
              <app-icon name="alert-triangle" [size]="17" />
            </span>
          </div>
          <div class="kpi-value">{{ incidentStore.openCount() }}</div>
          <div class="kpi-sub">Nog af te handelen meldingen</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Afgehandeld</span>
            <span class="kpi-icon kpi-emerald"><app-icon name="check" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ resolvedCount() }}</div>
          <div class="kpi-sub">Afgesloten in dit overzicht</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Totaal</span>
            <span class="kpi-icon kpi-slate"><app-icon name="shield-alert" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ incidentStore.incidents().length }}</div>
          <div class="kpi-sub">Meldingen binnen selectie</div>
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

      <div class="card list-card">
        <div class="card-head">
          <h2>Meldingenoverzicht</h2>
          <div class="segmented-tabs" role="tablist" aria-label="Filter incidenten op status">
            <button
              type="button"
              class="tab-btn"
              [class.active]="statusFilter() === ''"
              (click)="setStatusFilter('')"
            >
              Alle
            </button>
            <button
              type="button"
              class="tab-btn"
              [class.active]="statusFilter() === 'open'"
              (click)="setStatusFilter('open')"
            >
              Open
            </button>
            <button
              type="button"
              class="tab-btn"
              [class.active]="statusFilter() === 'afgehandeld'"
              (click)="setStatusFilter('afgehandeld')"
            >
              Afgehandeld
            </button>
          </div>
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
                    <a [routerLink]="['/badgeowners', inc.badgeowner_id]" class="owner-link">
                      {{ inc.first_name }} {{ inc.last_name }}
                    </a>
                  </td>
                  <td data-label="Badgenummer" class="col-nowrap">
                    <span class="badge-code">{{ inc.badge_number }}</span>
                  </td>
                  <td data-label="Reden" class="cell-stack">{{ inc.reason }}</td>
                  <td data-label="Gemeld door">{{ inc.reported_by_email }}</td>
                  <td data-label="Status" class="col-nowrap">
                    @if (inc.status === 'open') {
                      <span class="status-pill status-geblokkeerd">
                        <span class="status-dot" aria-hidden="true"></span>
                        Open
                      </span>
                    } @else {
                      <span class="status-pill status-actief">
                        <span class="status-dot" aria-hidden="true"></span>
                        Afgehandeld
                      </span>
                    }
                  </td>
                  @if (auth.canResolveIncidents()) {
                    <td data-label="Actie" class="col-nowrap">
                      @if (inc.status === 'open') {
                        <button
                          type="button"
                          class="btn-secondary btn-sm"
                          [disabled]="busy()"
                          (click)="toggleStatus(inc.id, 'afgehandeld')"
                        >
                          Afhandelen
                        </button>
                      } @else {
                        <button
                          type="button"
                          class="btn-secondary btn-sm"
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
                    <div class="empty-state">
                      <app-icon name="shield-check" [size]="24" />
                      <strong>Geen incidenten gevonden</strong>
                      <span>Er zijn geen meldingen voor deze filterselectie.</span>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (auth.canReportIncidents()) {
        <div class="card report-card">
          <div class="card-head">
            <h2>Incident melden</h2>
          </div>
          <form novalidate class="form-wide" (submit)="onReport($event)">
            <div class="field-group">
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
            </div>

            <div class="field-group">
              <label>
                Reden
                <textarea rows="3" [formField]="reportForm.reason"></textarea>
              </label>
              @if (reportForm.reason().touched() && reportForm.reason().invalid()) {
                @for (err of reportForm.reason().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>

            <div class="actions">
              <button
                type="submit"
                class="btn-primary"
                [disabled]="reportForm().invalid() || busy()"
              >
                <app-icon name="alert-triangle" [size]="16" />
                <span>{{ busy() ? 'Bezig met melden...' : 'Incident melden' }}</span>
              </button>
            </div>
          </form>
        </div>
      }
    </section>
  `,
  styles: `
    .feedback-box,
    .list-card {
      margin-bottom: 1.25rem;
    }

    .owner-link {
      font-weight: 600;
      color: var(--brand-obsidian);
    }

    .report-card {
      max-width: 680px;
    }

    .empty-cell {
      padding: 0;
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

  resolvedCount = computed(
    () => this.incidentStore.incidents().filter((i) => i.status === 'afgehandeld').length,
  );

  async ngOnInit(): Promise<void> {
    this.clearFeedback();
    try {
      await Promise.all([this.incidentStore.load(), this.badgeownerStore.load()]);
    } catch (error) {
      this.handleError(error);
    }
  }

  async setStatusFilter(value: '' | IncidentStatus): Promise<void> {
    this.statusFilter.set(value);
    this.clearFeedback();

    try {
      await this.incidentStore.load(value || undefined);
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

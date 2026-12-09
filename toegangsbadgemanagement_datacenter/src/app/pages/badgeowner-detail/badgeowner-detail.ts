import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormField, form, maxLength, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AccessEditor } from '../../components/access-editor/access-editor';
import { BadgeownerForm } from '../../components/badgeowner-form/badgeowner-form';
import { StatusLabel } from '../../components/status-label/status-label';
import { BadgeStatus } from '../../models/badgeowner';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { IncidentStore } from '../../services/incident-store';

@Component({
  selector: 'app-badgeowner-detail',
  imports: [DatePipe, FormField, RouterLink, StatusLabel, BadgeownerForm, AccessEditor],
  template: `
    <section>
      <p class="back-link"><a routerLink="/badgeowners">Terug naar badgeowners</a></p>

      @if (errorMessage()) {
        <div class="banner-error">
          <p class="error">{{ errorMessage() }}</p>
          @if (sessionExpired()) {
            <a routerLink="/login">Opnieuw inloggen</a>
          }
        </div>
      }

      @if (successMessage()) {
        <p class="banner-success">{{ successMessage() }}</p>
      }

      @if (loading()) {
        <div class="card">Gegevens laden...</div>
      } @else if (store.selected(); as badge) {
        <div class="card detail-card">
          <div class="detail-head">
            <div>
              <h1>{{ badge.first_name }} {{ badge.last_name }}</h1>
              <p class="muted tabular-nums">Badgenummer: {{ badge.badge_number }}</p>
            </div>
            <app-status-label [status]="badge.status" [isValid]="badge.is_valid" />
          </div>

          <dl class="detail-grid">
            <div>
              <dt>Company</dt>
              <dd>{{ badge.company_name ?? '-' }}</dd>
            </div>
            <div>
              <dt>E-mailadres</dt>
              <dd>{{ badge.email }}</dd>
            </div>
            <div>
              <dt>Telefoonnummer</dt>
              <dd>{{ badge.phone || '-' }}</dd>
            </div>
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
          </dl>

          @if (auth.canEditBadgeowners() || auth.canChangeStatus()) {
            <div class="manage-bar">
              @if (auth.canEditBadgeowners()) {
                <button type="button" class="btn-secondary" (click)="editing.set(!editing())">
                  {{ editing() ? 'Annuleren' : 'Bewerken' }}
                </button>
              }

              @if (auth.canChangeStatus()) {
                <div class="status-controls">
                  <select aria-label="Badgestatus" [value]="selectedStatus()" (change)="onStatusChange($event)">
                    <option value="actief">Actief</option>
                    <option value="geblokkeerd">Geblokkeerd</option>
                    <option value="ingetrokken">Ingetrokken</option>
                  </select>
                  <button
                    type="button"
                    [disabled]="busy() || selectedStatus() === badge.status"
                    (click)="saveStatus()"
                  >
                    Status opslaan
                  </button>
                </div>
              }

              @if (auth.canEditBadgeowners()) {
                <button
                  type="button"
                  class="btn-danger"
                  [disabled]="busy()"
                  (click)="deleteBadgeowner()"
                >
                  Verwijderen
                </button>
              }
            </div>
          }

          @if (editing() && auth.canEditBadgeowners()) {
            <div class="edit-box">
              <h2>Gegevens bewerken</h2>
              <app-badgeowner-form [initial]="badge" mode="edit" (saved)="onEditSaved()" />
            </div>
          }
        </div>

        <app-access-editor [badgeowner]="badge" [readonly]="!auth.canEditAccess()" />

        @if (auth.canReportIncidents()) {
          <section class="card incident-card">
            <h2>Incident melden</h2>
            <form novalidate (submit)="reportIncident($event, badge.id)">
              <label>
                Reden
                <textarea rows="3" [formField]="incidentForm.reason"></textarea>
              </label>
              @if (incidentForm.reason().touched() && incidentForm.reason().invalid()) {
                @for (err of incidentForm.reason().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              @if (incidentSuccess()) {
                <p class="banner-success">
                  {{ incidentSuccess() }}
                  <a routerLink="/incidents">Bekijk incidenten</a>
                </p>
              }

              <div class="actions">
                <button
                  type="submit"
                  class="btn-primary"
                  [disabled]="incidentForm().invalid() || busy()"
                >
                  Incident melden
                </button>
              </div>
            </form>
          </section>
        }
      }
    </section>
  `,
  styles: `
    .back-link {
      margin: 0 0 0.75rem;
    }

    .detail-card {
      margin-bottom: 1rem;
    }

    .detail-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid var(--color-border);
    }

    .detail-head h1 {
      margin-bottom: 0.2rem;
    }

    .muted {
      margin: 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
      gap: 0.85rem;
      margin: 0 0 1.25rem;
    }

    .detail-grid dt {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--color-muted);
      font-weight: 700;
    }

    .detail-grid dd {
      margin: 0.2rem 0 0;
      overflow-wrap: anywhere;
    }

    .manage-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      padding-top: 1rem;
      border-top: 1px solid var(--color-border);
    }

    .status-controls {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .edit-box {
      margin-top: 1.25rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--color-border);
    }

    .incident-card {
      margin-top: 1.25rem;
    }

    @media (max-width: 640px) {
      .manage-bar {
        flex-direction: column;
        align-items: stretch;
      }

      .manage-bar > button {
        width: 100%;
      }

      .status-controls {
        flex-wrap: wrap;
        width: 100%;
      }

      .status-controls select {
        flex: 1 1 150px;
      }

      .status-controls button {
        flex: 1 1 140px;
      }
    }
  `,
})
export class BadgeownerDetail implements OnInit {
  readonly auth = inject(Auth);
  readonly store = inject(BadgeownerStore);
  private readonly incidentStore = inject(IncidentStore);
  private readonly router = inject(Router);

  id = input.required<string>();

  private readonly incidentModel = signal({ reason: '' });

  incidentForm = form(this.incidentModel, (f) => {
    required(f.reason, { message: 'Reden is verplicht' });
    maxLength(f.reason, 500, { message: 'Reden mag maximaal 500 tekens bevatten' });
  });

  loading = signal(false);
  busy = signal(false);
  editing = signal(false);
  selectedStatus = signal<BadgeStatus>('actief');
  errorMessage = signal('');
  sessionExpired = signal(false);
  successMessage = signal('');
  incidentSuccess = signal('');

  async ngOnInit(): Promise<void> {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.successMessage.set('');

    // Wis vorige selectie zodat een 404 nooit verouderde badgegegevens toont
    this.store.selected.set(null);
    this.store.access.set([]);

    const numericId = Number(this.id());
    if (!Number.isInteger(numericId) || numericId <= 0) {
      this.errorMessage.set('Badgeowner niet gevonden');
      return;
    }

    this.loading.set(true);
    try {
      await this.store.loadOne(numericId);
      await this.store.loadAccess(numericId);
      const loaded = this.store.selected();
      if (loaded) {
        this.selectedStatus.set(loaded.status);
      }
    } catch (error) {
      this.handleError(error);
    } finally {
      this.loading.set(false);
    }
  }

  onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as BadgeStatus;
    this.selectedStatus.set(value);
  }

  onEditSaved(): void {
    this.editing.set(false);
    const current = this.store.selected();
    if (current) {
      this.selectedStatus.set(current.status);
    }
    this.successMessage.set('Badgeowner bijgewerkt');
  }

  async saveStatus(): Promise<void> {
    const badge = this.store.selected();
    const nextStatus = this.selectedStatus();
    if (!badge || nextStatus === badge.status) {
      return;
    }

    if (nextStatus === 'ingetrokken' && !confirm('Badge definitief intrekken?')) {
      this.selectedStatus.set(badge.status);
      return;
    }

    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.successMessage.set('');
    this.busy.set(true);

    try {
      const updated = await this.store.setStatus(badge.id, nextStatus);
      this.selectedStatus.set(updated.status);
      this.successMessage.set('Status bijgewerkt');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  async deleteBadgeowner(): Promise<void> {
    const badge = this.store.selected();
    if (!badge) {
      return;
    }
    if (!confirm('Badgeowner definitief verwijderen?')) {
      return;
    }

    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.busy.set(true);

    try {
      await this.store.remove(badge.id);
      await this.router.navigate(['/badgeowners']);
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  async reportIncident(event: Event, badgeownerId: number): Promise<void> {
    event.preventDefault();
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.incidentSuccess.set('');

    if (this.incidentForm().invalid()) {
      this.incidentForm().markAsTouched();
      return;
    }

    this.busy.set(true);
    try {
      await this.incidentStore.report(badgeownerId, this.incidentModel().reason.trim());
      this.incidentForm().reset({ reason: '' });
      this.incidentSuccess.set('Incident gemeld.');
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
    if (apiError.status === 404) {
      this.errorMessage.set('Badgeowner niet gevonden');
      return;
    }
    this.errorMessage.set(apiError.message ?? 'Er ging iets mis');
  }
}

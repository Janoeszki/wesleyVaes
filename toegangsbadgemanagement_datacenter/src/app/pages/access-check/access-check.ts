import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { AccessCheckResult } from '../../models/access';
import { ApiError, api, buildQuery } from '../../services/api';
import { LocationStore } from '../../services/location-store';

interface CheckHistoryEntry {
  badgeNumber: string;
  roomLabel: string;
  allowed: boolean;
  reason: string | null;
  checkedAt: string;
}

@Component({
  selector: 'app-access-check',
  imports: [DatePipe, FormField, RouterLink, UiIcon],
  template: `
    <section>
      <div class="page-head">
        <div>
          <p class="page-eyebrow">Beveiliging</p>
          <h1>Live access-check</h1>
          <p class="page-subtitle">
            Verifieer in real time of een badge toegang heeft tot een specifieke serverruimte.
          </p>
        </div>
      </div>

      <div class="gate-grid">
        <div class="card">
          <div class="card-head">
            <h2>Controle uitvoeren</h2>
          </div>

          <form novalidate class="form-wide" (submit)="onCheck($event)">
            <div class="field-group">
              <label>
                Badgenummer
                <input
                  type="text"
                  class="mono"
                  placeholder="bv. 550e8400-e29b-41d4-a716-446655440000"
                  [formField]="checkForm.badgeNumber"
                />
              </label>
              @if (checkForm.badgeNumber().touched() && checkForm.badgeNumber().invalid()) {
                @for (err of checkForm.badgeNumber().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
            </div>

            <div class="field-group">
              <label>
                Serverruimte
                <select [formField]="checkForm.serverRoomId">
                  <option value="">-- Kies een serverruimte --</option>
                  @for (room of locationStore.serverRooms(); track room.id) {
                    <option [value]="'' + room.id">
                      {{ room.datacenter_name }} / {{ room.hall_name }} / {{ room.name }}
                      @if (room.company_name) {
                        ({{ room.company_name }})
                      }
                    </option>
                  }
                </select>
              </label>
              @if (checkForm.serverRoomId().touched() && checkForm.serverRoomId().invalid()) {
                @for (err of checkForm.serverRoomId().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }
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
              <button
                type="submit"
                class="btn-primary"
                [disabled]="checkForm().invalid() || checking()"
              >
                <app-icon name="shield-check" [size]="16" />
                <span>{{ checking() ? 'Bezig met controleren...' : 'Controleer toegang' }}</span>
              </button>
            </div>
          </form>
        </div>

        <div class="card verdict-panel">
          <div class="card-head">
            <h2>Verificatiestatus</h2>
          </div>

          @if (result(); as verdict) {
            <div
              class="verdict-card"
              [class.allowed]="verdict.allowed"
              [class.denied]="!verdict.allowed"
            >
              <div class="verdict-head">
                <span class="verdict-badge">
                  <app-icon [name]="verdict.allowed ? 'shield-check' : 'shield-alert'" [size]="22" />
                </span>
                <div>
                  <p class="verdict-kicker">Resultaat</p>
                  <p class="verdict-status">
                    {{ verdict.allowed ? 'Toegang toegestaan' : 'Toegang geweigerd' }}
                  </p>
                </div>
              </div>

              @if (!verdict.allowed) {
                <p class="verdict-reason">{{ verdict.reason ?? 'Onbekende reden' }}</p>
              }

              @if (lastChecked(); as latest) {
                <dl class="verdict-meta">
                  <div>
                    <dt>Badgenummer</dt>
                    <dd class="mono">{{ latest.badgeNumber }}</dd>
                  </div>
                  <div>
                    <dt>Serverruimte</dt>
                    <dd>{{ latest.roomLabel }}</dd>
                  </div>
                  <div>
                    <dt>Tijdstip</dt>
                    <dd class="tabular-nums">{{ latest.checkedAt | date: 'dd/MM/yyyy HH:mm:ss' }}</dd>
                  </div>
                </dl>
              }
            </div>
          } @else {
            <div class="empty-state">
              <app-icon name="shield-check" [size]="28" />
              <strong>Klaar voor poortverificatie</strong>
              <span>Vul een badgenummer en serverruimte in om een live toegangscheck uit te voeren.</span>
            </div>
          }
        </div>
      </div>

      @if (recentChecks().length > 0) {
        <div class="card history-card">
          <div class="card-head">
            <h2>Recente controles in deze sessie</h2>
            <span class="count-pill">{{ recentChecks().length }}</span>
          </div>
          <div class="table-wrap">
            <table class="responsive-table">
              <thead>
                <tr>
                  <th>Tijdstip</th>
                  <th>Badgenummer</th>
                  <th>Serverruimte</th>
                  <th>Status</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                @for (entry of recentChecks(); track entry.checkedAt + entry.badgeNumber) {
                  <tr>
                    <td data-label="Tijdstip" class="tabular-nums">
                      {{ entry.checkedAt | date: 'HH:mm:ss' }}
                    </td>
                    <td data-label="Badgenummer">
                      <span class="badge-code">{{ entry.badgeNumber }}</span>
                    </td>
                    <td data-label="Serverruimte">{{ entry.roomLabel }}</td>
                    <td data-label="Status">
                      @if (entry.allowed) {
                        <span class="status-pill status-actief">
                          <span class="status-dot" aria-hidden="true"></span>
                          Toegestaan
                        </span>
                      } @else {
                        <span class="status-pill status-ingetrokken">
                          <span class="status-dot" aria-hidden="true"></span>
                          Geweigerd
                        </span>
                      }
                    </td>
                    <td data-label="Detail">{{ entry.reason ?? 'Geldig' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .gate-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.25rem;
      align-items: start;
    }

    .verdict-card {
      border-radius: var(--radius-md);
      padding: 1.25rem;
      border: 1px solid var(--border);
    }

    .verdict-card.allowed {
      background: var(--status-success-bg);
      border-color: var(--status-success-border);
      color: var(--status-success-text);
    }

    .verdict-card.denied {
      background: var(--status-danger-bg);
      border-color: var(--status-danger-border);
      color: var(--status-danger-text);
    }

    .verdict-head {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }

    .verdict-badge {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.72);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .verdict-kicker {
      margin: 0;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      opacity: 0.85;
    }

    .verdict-status {
      margin: 0.1rem 0 0;
      font-size: 1.15rem;
      font-weight: 700;
    }

    .verdict-reason {
      margin: 0.85rem 0 0;
      font-size: 0.9rem;
      font-weight: 600;
    }

    .verdict-meta {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
      gap: 0.75rem;
      margin: 1rem 0 0;
      padding-top: 0.9rem;
      border-top: 1px solid rgba(11, 19, 43, 0.1);
      color: var(--brand-obsidian);
    }

    .verdict-meta dt {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--brand-muted);
      font-weight: 700;
    }

    .verdict-meta dd {
      margin: 0.15rem 0 0;
      font-size: 0.875rem;
      font-weight: 600;
    }

    .history-card {
      margin-top: 1.25rem;
    }

    @media (max-width: 860px) {
      .gate-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class AccessCheck implements OnInit {
  readonly locationStore = inject(LocationStore);

  private readonly checkModel = signal({
    badgeNumber: '',
    serverRoomId: '',
  });

  checkForm = form(this.checkModel, (f) => {
    required(f.badgeNumber, { message: 'Badgenummer is verplicht' });
    required(f.serverRoomId, { message: 'Kies een serverruimte' });
  });

  checking = signal(false);
  result = signal<AccessCheckResult | null>(null);
  lastChecked = signal<CheckHistoryEntry | null>(null);
  recentChecks = signal<CheckHistoryEntry[]>([]);
  errorMessage = signal('');
  sessionExpired = signal(false);

  async ngOnInit(): Promise<void> {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    try {
      await this.locationStore.loadServerRooms();
    } catch (error) {
      this.handleError(error);
    }
  }

  // Queries GET /access-check and appends the verdict to in-memory session history.
  // Nothing is persisted to the backend.
  async onCheck(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.result.set(null);

    if (this.checkForm().invalid()) {
      this.checkForm().markAsTouched();
      return;
    }

    this.checking.set(true);
    try {
      const { badgeNumber, serverRoomId } = this.checkModel();
      const trimmedBadge = badgeNumber.trim();
      const numericRoomId = Number(serverRoomId);
      const query = buildQuery({
        badgeNumber: trimmedBadge,
        serverRoomId: numericRoomId,
      });
      const response = await api<AccessCheckResult>('/access-check' + query);
      this.result.set(response);

      const room = this.locationStore.serverRooms().find((r) => r.id === numericRoomId);
      const roomLabel = room
        ? `${room.datacenter_name} / ${room.hall_name} / ${room.name}`
        : `Serverruimte #${numericRoomId}`;

      const entry: CheckHistoryEntry = {
        badgeNumber: trimmedBadge,
        roomLabel,
        allowed: response.allowed,
        reason: response.reason,
        checkedAt: new Date().toISOString(),
      };

      this.lastChecked.set(entry);
      this.recentChecks.update((items) => [entry, ...items].slice(0, 5));   // keep only the 5 most recent checks
    } catch (error) {
      this.handleError(error);
    } finally {
      this.checking.set(false);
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
    this.errorMessage.set(apiError.message ?? 'Controle mislukt');
  }
}

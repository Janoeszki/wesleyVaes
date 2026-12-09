import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Badgeowner } from '../../models/badgeowner';
import { ApiError } from '../../services/api';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-access-editor',
  imports: [RouterLink],
  template: `
    <section class="card access-card">
      <h2>Toegangsrechten</h2>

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

      @if (readonly()) {
        @if (store.access().length > 0) {
          <ul class="readonly-list">
            @for (room of store.access(); track room.id) {
              <li>
                <strong>{{ room.datacenter_name }}</strong> / {{ room.hall_name }} / {{ room.name }}
              </li>
            }
          </ul>
        } @else {
          <p class="muted">Geen serverruimtes toegewezen.</p>
        }
      } @else {
        @if (locationStore.roomsGrouped().length === 0) {
          <p class="muted">Geen serverruimtes beschikbaar voor dit bedrijf.</p>
        } @else {
          <div class="groups">
            @for (dc of locationStore.roomsGrouped(); track dc.datacenterName) {
              <div class="dc-group">
                <h3>{{ dc.datacenterName }}</h3>
                @for (hall of dc.halls; track hall.hallName) {
                  <div class="hall-group">
                    <p class="hall-title">{{ hall.hallName }}</p>
                    <div class="room-list">
                      @for (room of hall.rooms; track room.id) {
                        <label class="checkbox-label">
                          <input
                            type="checkbox"
                            [checked]="selectedIds().includes(room.id)"
                            (change)="toggleRoom(room.id)"
                          />
                          <span>{{ room.name }}</span>
                        </label>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="actions">
            <button
              type="button"
              class="btn-primary"
              [disabled]="!isDirty() || saving()"
              (click)="save()"
            >
              {{ saving() ? 'Bezig met opslaan...' : 'Toegang opslaan' }}
            </button>
          </div>
        }
      }
    </section>
  `,
  styles: `
    .access-card {
      margin-top: 1.25rem;
    }

    .muted {
      color: var(--color-muted);
      margin: 0;
    }

    .readonly-list {
      margin: 0;
      padding-left: 1.25rem;
      overflow-wrap: break-word;
    }

    .readonly-list li + li {
      margin-top: 0.35rem;
    }

    .groups {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .dc-group {
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      padding: 0.75rem 1rem;
      background: var(--color-surface-hover);
    }

    .dc-group h3 {
      font-size: 0.95rem;
      margin-bottom: 0.5rem;
    }

    .hall-group + .hall-group {
      margin-top: 0.75rem;
    }

    .hall-title {
      margin: 0 0 0.35rem;
      font-size: 0.8125rem;
      font-weight: 700;
      color: var(--color-muted);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .room-list {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .room-list .checkbox-label {
      min-height: 36px;
    }
  `,
})
export class AccessEditor {
  readonly store = inject(BadgeownerStore);
  readonly locationStore = inject(LocationStore);

  badgeowner = input.required<Badgeowner>();
  readonly = input(false);

  selectedIds = signal<number[]>([]);
  saving = signal(false);
  errorMessage = signal('');
  sessionExpired = signal(false);
  successMessage = signal('');

  isDirty = computed(() => {
    const current = [...this.selectedIds()].sort((a, b) => a - b);
    const saved = this.store
      .access()
      .map((r) => r.id)
      .sort((a, b) => a - b);

    if (current.length !== saved.length) {
      return true;
    }
    return current.some((id, index) => id !== saved[index]);
  });

  constructor() {
    effect(() => {
      const ids = this.store.access().map((room) => room.id);
      untracked(() => {
        this.selectedIds.set(ids);
      });
    });

    effect(() => {
      const companyId = this.badgeowner().company_id;
      const isReadonly = this.readonly();
      if (!isReadonly && companyId) {
        untracked(() => {
          void this.loadCompanyRooms(companyId);
        });
      }
    });
  }

  toggleRoom(roomId: number): void {
    this.successMessage.set('');
    this.selectedIds.update((ids) =>
      ids.includes(roomId) ? ids.filter((id) => id !== roomId) : [...ids, roomId],
    );
  }

  async save(): Promise<void> {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.successMessage.set('');
    this.saving.set(true);

    try {
      await this.store.saveAccess(this.badgeowner().id, this.selectedIds());
      this.successMessage.set('Toegangsrechten opgeslagen');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.saving.set(false);
    }
  }

  private async loadCompanyRooms(companyId: number): Promise<void> {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    try {
      await this.locationStore.loadServerRooms(companyId);
    } catch (error) {
      this.handleError(error);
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
    this.errorMessage.set(apiError.message ?? 'Actie mislukt');
  }
}

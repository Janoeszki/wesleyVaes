import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Badgeowner } from '../../models/badgeowner';
import { ApiError } from '../../services/api';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { LocationStore } from '../../services/location-store';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-access-editor',
  imports: [RouterLink, UiIcon],
  template: `
    <section class="card access-card">
      <div class="card-head">
        <div class="access-title">
          <app-icon name="key" [size]="18" />
          <h2>Toegangsrechten</h2>
        </div>
        <span class="count-pill">
          {{ readonly() ? store.access().length : selectedIds().length }} serverruimtes
        </span>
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

      @if (readonly()) {
        @if (store.access().length > 0) {
          <ul class="readonly-list">
            @for (room of store.access(); track room.id) {
              <li>
                <span class="room-chip">
                  <app-icon name="server" [size]="14" />
                  <span>
                    <strong>{{ room.datacenter_name }}</strong> / {{ room.hall_name }} / {{ room.name }}
                  </span>
                </span>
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
                        <label
                          class="checkbox-label room-option"
                          [class.checked]="selectedIds().includes(room.id)"
                        >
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
              <app-icon name="check" [size]="15" />
              <span>{{ saving() ? 'Bezig met opslaan...' : 'Toegang opslaan' }}</span>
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

    .access-title {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--brand-teal);
    }

    .access-title h2 {
      margin: 0;
    }

    .feedback-box {
      margin-bottom: 1rem;
    }

    .readonly-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
    }

    .room-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.4rem 0.75rem;
      border-radius: var(--radius-sm);
      background: var(--surface-alt);
      border: 1px solid var(--border);
      font-size: 0.85rem;
      color: var(--brand-obsidian);
    }

    .groups {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
      gap: 1rem;
      margin-bottom: 1.1rem;
    }

    .dc-group {
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 0.9rem 1rem;
      background: var(--surface-hover);
    }

    .dc-group h3 {
      font-size: 0.95rem;
      margin-bottom: 0.65rem;
    }

    .hall-group + .hall-group {
      margin-top: 0.85rem;
    }

    .hall-title {
      margin: 0 0 0.4rem;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--brand-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .room-list {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .room-option {
      min-height: 38px;
      padding: 0.4rem 0.65rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .room-option.checked {
      border-color: var(--brand-teal-border);
      background: var(--brand-teal-soft);
      color: var(--brand-teal-hover);
      font-weight: 600;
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

  // Compares sorted room IDs against saved access so saving is enabled only on real changes.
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
    // Syncs local checkboxes from the store using untracked() to avoid write cycles.
    effect(() => {
      const ids = this.store.access().map((room) => room.id);
      untracked(() => {
        this.selectedIds.set(ids);
      });
    });

    // Loads selectable company server rooms whenever editing a badgeowner.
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

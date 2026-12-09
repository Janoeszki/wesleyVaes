import { Component, OnInit, inject, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { AccessCheckResult } from '../../models/access';
import { ApiError, api, buildQuery } from '../../services/api';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-access-check',
  imports: [FormField, RouterLink],
  template: `
    <section>
      <div class="page-head">
        <h1>Access-check</h1>
        <p class="muted">Controleer of een badge op dit moment toegang heeft tot een serverruimte.</p>
      </div>

      <div class="card">
        <form novalidate (submit)="onCheck($event)">
          <label>
            Badgenummer
            <input
              type="text"
              placeholder="bv. BADGE-1001"
              [formField]="checkForm.badgeNumber"
            />
          </label>
          @if (checkForm.badgeNumber().touched() && checkForm.badgeNumber().invalid()) {
            @for (err of checkForm.badgeNumber().errors(); track $index) {
              <p class="error">{{ err.message }}</p>
            }
          }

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

          <div class="actions">
            <button
              type="submit"
              class="btn-primary"
              [disabled]="checkForm().invalid() || checking()"
            >
              {{ checking() ? 'Bezig met controleren...' : 'Controleer toegang' }}
            </button>
          </div>
        </form>

        @if (errorMessage()) {
          <div class="banner-error feedback-box">
            <p class="error">{{ errorMessage() }}</p>
            @if (sessionExpired()) {
              <a routerLink="/login">Opnieuw inloggen</a>
            }
          </div>
        }

        @if (result(); as verdict) {
          <div class="verdict-box">
            @if (verdict.allowed) {
              <p class="banner-success verdict-text">Toegang toegestaan</p>
            } @else {
              <p class="banner-error verdict-text">
                Toegang geweigerd: {{ verdict.reason ?? 'onbekende reden' }}
              </p>
            }
          </div>
        }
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

    .feedback-box,
    .verdict-box {
      margin-top: 1rem;
    }

    .verdict-text {
      margin: 0;
      font-weight: 700;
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
      const query = buildQuery({
        badgeNumber: badgeNumber.trim(),
        serverRoomId: Number(serverRoomId),
      });
      const response = await api<AccessCheckResult>('/access-check' + query);
      this.result.set(response);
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

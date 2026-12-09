import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeownerList } from '../../components/badgeowner-list/badgeowner-list';
import { BadgeStatus, BadgeType } from '../../models/badgeowner';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-badgeowners',
  imports: [RouterLink, BadgeownerList],
  template: `
    <section>
      <div class="page-head">
        <div>
          <h1>Badgeowners</h1>
          <p class="muted">Overzicht en filtering van alle toegangsbadges.</p>
        </div>
        @if (auth.canCreateBadgeowners()) {
          <a routerLink="/badgeowners/new" class="btn-link">Nieuwe badgeowner</a>
        }
      </div>

      <div class="card">
        <form class="filter-bar" (submit)="onFilter($event)">
          <label>
            Zoeken
            <input
              type="text"
              placeholder="Naam, e-mail of badgenummer"
              [value]="search()"
              (input)="search.set($any($event.target).value)"
            />
          </label>

          <label>
            Status
            <select [value]="status()" (change)="status.set($any($event.target).value)">
              <option value="">Alle statussen</option>
              <option value="actief">Actief</option>
              <option value="geblokkeerd">Geblokkeerd</option>
              <option value="ingetrokken">Ingetrokken</option>
            </select>
          </label>

          <label>
            Type
            <select [value]="type()" (change)="type.set($any($event.target).value)">
              <option value="">Alle types</option>
              <option value="langdurig">Langdurig</option>
              <option value="tijdelijk">Tijdelijk</option>
            </select>
          </label>

          @if (auth.role() !== 'client') {
            <label>
              Company
              <select [value]="companyId()" (change)="companyId.set($any($event.target).value)">
                <option value="">Alle companies</option>
                @for (company of locationStore.companies(); track company.id) {
                  <option [value]="'' + company.id">{{ company.name }}</option>
                }
              </select>
            </label>
          }

          <div class="actions">
            <button type="submit" [disabled]="loading()">Filteren</button>
            <button type="button" class="btn-secondary" [disabled]="loading()" (click)="resetFilters()">
              Wissen
            </button>
          </div>
        </form>

        @if (errorMessage()) {
          <div class="banner-error error-box">
            <p class="error">{{ errorMessage() }}</p>
            @if (sessionExpired()) {
              <a routerLink="/login">Opnieuw inloggen</a>
            }
          </div>
        }

        <app-badgeowner-list />
      </div>
    </section>
  `,
  styles: `
    .page-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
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

    .btn-link {
      display: inline-block;
      padding: 0.5rem 0.95rem;
      border-radius: var(--radius-sm);
      background: var(--color-brand-red);
      color: var(--color-surface);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.875rem;
    }

    .btn-link:hover {
      background: var(--color-brand-red-hover);
      color: var(--color-surface);
    }

    .error-box {
      margin-bottom: 1rem;
    }

    @media (max-width: 480px) {
      .btn-link {
        width: 100%;
        text-align: center;
        min-height: 44px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
    }
  `,
})
export class Badgeowners implements OnInit {
  readonly auth = inject(Auth);
  private readonly store = inject(BadgeownerStore);
  readonly locationStore = inject(LocationStore);

  search = signal('');
  status = signal('');
  type = signal('');
  companyId = signal('');

  loading = signal(false);
  errorMessage = signal('');
  sessionExpired = signal(false);

  async ngOnInit(): Promise<void> {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.loading.set(true);

    try {
      const tasks: Promise<void>[] = [this.store.load()];
      if (this.auth.role() !== 'client') {
        tasks.push(this.locationStore.loadCompanies());
      }
      await Promise.all(tasks);
    } catch (error) {
      this.handleError(error);
    } finally {
      this.loading.set(false);
    }
  }

  async onFilter(event: Event): Promise<void> {
    event.preventDefault();
    await this.loadFiltered();
  }

  async resetFilters(): Promise<void> {
    this.search.set('');
    this.status.set('');
    this.type.set('');
    this.companyId.set('');
    await this.loadFiltered();
  }

  private async loadFiltered(): Promise<void> {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.loading.set(true);

    try {
      await this.store.load({
        search: this.search() || undefined,
        status: (this.status() as BadgeStatus) || undefined,
        type: (this.type() as BadgeType) || undefined,
        companyId: this.companyId() ? Number(this.companyId()) : undefined,
      });
    } catch (error) {
      this.handleError(error);
    } finally {
      this.loading.set(false);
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
    this.errorMessage.set(apiError.message ?? 'Laden van badgeowners mislukt');
  }
}

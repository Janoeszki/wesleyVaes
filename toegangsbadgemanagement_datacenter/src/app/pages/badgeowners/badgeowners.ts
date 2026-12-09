import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeownerList } from '../../components/badgeowner-list/badgeowner-list';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { BadgeStatus, BadgeType } from '../../models/badgeowner';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-badgeowners',
  imports: [RouterLink, BadgeownerList, UiIcon],
  template: `
    <section>
      <div class="page-head">
        <div>
          <p class="page-eyebrow">Toegangsbeheer</p>
          <h1>Badgeowners</h1>
          <p class="page-subtitle">Overzicht, filtering en rechtenbeheer van toegangsbadges.</p>
        </div>
        @if (auth.canCreateBadgeowners()) {
          <a routerLink="/badgeowners/new" class="btn-link">
            <app-icon name="plus" [size]="16" />
            <span>Nieuwe badgeowner</span>
          </a>
        }
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Totaal</span>
            <span class="kpi-icon kpi-slate"><app-icon name="users" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ store.badgeowners().length }}</div>
          <div class="kpi-sub">Zichtbare badgehouders</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Geldige badges</span>
            <span class="kpi-icon kpi-emerald"><app-icon name="badge" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ store.validCount() }}</div>
          <div class="kpi-sub">Actief en binnen geldigheid</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Tijdelijke badges</span>
            <span class="kpi-icon kpi-teal"><app-icon name="clock" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ store.temporaryCount() }}</div>
          <div class="kpi-sub">Met automatische einddatum</div>
        </div>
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
            <button type="submit" class="btn-primary" [disabled]="loading()">
              <app-icon name="search" [size]="15" />
              <span>Filteren</span>
            </button>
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
    .error-box {
      margin-bottom: 1rem;
    }
  `,
})
export class Badgeowners implements OnInit {
  readonly auth = inject(Auth);
  readonly store = inject(BadgeownerStore);
  readonly locationStore = inject(LocationStore);

  search = signal('');
  status = signal('');
  type = signal('');
  companyId = signal('');

  loading = signal(false);
  errorMessage = signal('');
  sessionExpired = signal(false);

  // Skips loading companies for clients because their list is always scoped to their own company.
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

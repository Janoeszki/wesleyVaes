import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandLogo } from '../../components/brand-logo/brand-logo';
import { StatusLabel } from '../../components/status-label/status-label';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { ClientStore } from '../../services/client-store';
import { IncidentStore } from '../../services/incident-store';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, BrandLogo, StatusLabel, UiIcon],
  template: `
    <section>
      <div class="page-head">
        <div>
          <p class="page-eyebrow">Overzicht</p>
          <h1>Welkom, {{ auth.user()?.email }}</h1>
          <p class="page-subtitle">
            Actieve rol: <strong>{{ auth.roleLabel() }}</strong>. Live status en snelle toegang
            tot jouw modules.
          </p>
        </div>

        @if (auth.canCreateBadgeowners()) {
          <a routerLink="/badgeowners/new" class="btn-link">
            <app-icon name="plus" [size]="16" />
            <span>Nieuwe badgeowner</span>
          </a>
        } @else if (auth.canCheckAccess()) {
          <a routerLink="/access-check" class="btn-link">
            <app-icon name="shield-check" [size]="16" />
            <span>Live access-check</span>
          </a>
        }
      </div>

      @if (!auth.isBadgeowner()) {
        <div class="kpi-grid">
          @if (auth.canViewBadgeowners()) {
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">Geldige badges</span>
                <span class="kpi-icon kpi-emerald"><app-icon name="badge" [size]="17" /></span>
              </div>
              <div class="kpi-value">
                {{ loading() ? '-' : badgeownerStore.validCount() }}
              </div>
              <div class="kpi-sub tabular-nums">
                Van {{ badgeownerStore.badgeowners().length }} geregistreerde badges
              </div>
            </div>

            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">Tijdelijke badges</span>
                <span class="kpi-icon kpi-teal"><app-icon name="clock" [size]="17" /></span>
              </div>
              <div class="kpi-value">
                {{ loading() ? '-' : badgeownerStore.temporaryCount() }}
              </div>
              <div class="kpi-sub">Bezoekers en tijdelijke interventies</div>
            </div>
          }

          @if (auth.canViewIncidents()) {
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">Open incidenten</span>
                <span
                  class="kpi-icon"
                  [class.kpi-amber]="incidentStore.openCount() > 0"
                  [class.kpi-emerald]="incidentStore.openCount() === 0"
                >
                  <app-icon name="alert-triangle" [size]="17" />
                </span>
              </div>
              <div class="kpi-value">
                {{ loading() ? '-' : incidentStore.openCount() }}
              </div>
              <div class="kpi-sub">
                {{
                  incidentStore.openCount() === 0
                    ? 'Alle meldingen afgehandeld'
                    : 'Vereist beveiligingsopvolging'
                }}
              </div>
            </div>
          }

          @if (auth.canViewLocations()) {
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">Serverruimtes</span>
                <span class="kpi-icon kpi-slate"><app-icon name="server" [size]="17" /></span>
              </div>
              <div class="kpi-value">
                {{ loading() ? '-' : locationStore.serverRooms().length }}
              </div>
              <div class="kpi-sub tabular-nums">
                Verspreid over {{ locationStore.datacenters().length }} datacenters
              </div>
            </div>
          } @else if (auth.canManageClients()) {
            <div class="kpi-card">
              <div class="kpi-head">
                <span class="kpi-label">Actieve clients</span>
                <span class="kpi-icon kpi-slate"><app-icon name="users" [size]="17" /></span>
              </div>
              <div class="kpi-value">
                {{ loading() ? '-' : activeClientsCount() }}
              </div>
              <div class="kpi-sub tabular-nums">
                Van {{ clientStore.clients().length }} klantaccounts
              </div>
            </div>
          }
        </div>
      }

      @if (auth.isBadgeowner()) {
        <div class="pass-grid">
          @if (auth.user()?.badgeowner; as badge) {
            <div class="pass-card">
              <div class="pass-card-head">
                <div>
                  <p class="pass-card-kicker">Digitale Datacenterpas</p>
                  <p class="pass-card-number">{{ badge.badge_number }}</p>
                </div>
                <app-brand-logo variant="dark" [compact]="true" />
              </div>

              <dl class="pass-card-meta">
                <div>
                  <dt>Badgenummer</dt>
                  <dd class="mono">{{ badge.badge_number }}</dd>
                </div>
                <div>
                  <dt>Type</dt>
                  <dd>{{ badge.badge_type }}</dd>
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
                <div>
                  <dt>Status</dt>
                  <dd>
                    <app-status-label [status]="badge.status" [isValid]="badge.is_valid" />
                  </dd>
                </div>
              </dl>
            </div>
          } @else {
            <div class="card">
              <p class="muted">Geen badgegegevens gekoppeld aan dit account.</p>
            </div>
          }

          <div class="card pass-side-card">
            <h2>Mijn gegevens</h2>
            <p class="muted">
              Controleer je contactinformatie of wijzig je wachtwoord in het accountprofiel.
            </p>
            <div class="actions">
              <a routerLink="/profile" class="btn-link">
                <app-icon name="edit" [size]="16" />
                <span>Gegevens bewerken</span>
              </a>
            </div>
          </div>
        </div>
      } @else {
        <div class="tile-grid">
          @if (auth.canManageClients()) {
            <a routerLink="/clients" class="card tile">
              <div class="tile-top">
                <span class="kpi-icon kpi-teal"><app-icon name="users" [size]="18" /></span>
                <app-icon name="chevron-right" [size]="16" />
              </div>
              <h2>Clients</h2>
              <p>Klantaccounts aanmaken, bekijken en deactiveren.</p>
            </a>
          }

          @if (auth.canViewBadgeowners()) {
            <a routerLink="/badgeowners" class="card tile">
              <div class="tile-top">
                <span class="kpi-icon kpi-emerald"><app-icon name="badge" [size]="18" /></span>
                <app-icon name="chevron-right" [size]="16" />
              </div>
              <h2>{{ auth.role() === 'client' ? 'Mijn badgeowners' : 'Badgeowners' }}</h2>
              <p>Badges raadplegen, filteren en toegangsrechten opvolgen.</p>
            </a>
          }

          @if (auth.role() === 'client') {
            <a routerLink="/badgeowners/new" class="card tile">
              <div class="tile-top">
                <span class="kpi-icon kpi-teal"><app-icon name="plus" [size]="18" /></span>
                <app-icon name="chevron-right" [size]="16" />
              </div>
              <h2>Nieuwe badgeowner</h2>
              <p>Registreer een nieuwe medewerker voor jouw organisatie.</p>
            </a>
          }

          @if (auth.canViewLocations()) {
            <a routerLink="/locations" class="card tile">
              <div class="tile-top">
                <span class="kpi-icon kpi-slate"><app-icon name="building" [size]="18" /></span>
                <app-icon name="chevron-right" [size]="16" />
              </div>
              <h2>Locaties</h2>
              <p>Overzicht van companies, datacenters, zalen en serverruimtes.</p>
            </a>
          }

          @if (auth.canCheckAccess()) {
            <a routerLink="/access-check" class="card tile">
              <div class="tile-top">
                <span class="kpi-icon kpi-teal"><app-icon name="shield-check" [size]="18" /></span>
                <app-icon name="chevron-right" [size]="16" />
              </div>
              <h2>Access-check</h2>
              <p>Controleer live of een badge toegang heeft tot een lokaal.</p>
            </a>
          }

          @if (auth.canViewIncidents()) {
            <a routerLink="/incidents" class="card tile">
              <div class="tile-top">
                <span class="kpi-icon kpi-amber"><app-icon name="alert-triangle" [size]="18" /></span>
                <app-icon name="chevron-right" [size]="16" />
              </div>
              <h2>Incidenten</h2>
              <p>Veiligheidsmeldingen bekijken en opvolgen.</p>
            </a>
          }
        </div>

        @if (auth.canViewIncidents()) {
          <div class="card incident-preview">
            <div class="card-head">
              <div>
                <h2>Openstaande incidenten</h2>
                <p class="muted">Recente veiligheidsmeldingen die aandacht vragen.</p>
              </div>
              <a routerLink="/incidents" class="btn-secondary btn-sm">Alle incidenten</a>
            </div>

            @if (openIncidents().length > 0) {
              <ul class="incident-feed">
                @for (inc of openIncidents(); track inc.id) {
                  <li>
                    <div class="feed-main">
                      <a [routerLink]="['/badgeowners', inc.badgeowner_id]" class="feed-title">
                        {{ inc.first_name }} {{ inc.last_name }}
                      </a>
                      <span class="badge-code">{{ inc.badge_number }}</span>
                      <p class="feed-reason">{{ inc.reason }}</p>
                    </div>
                    <div class="feed-meta">
                      <span class="status-pill status-geblokkeerd">
                        <span class="status-dot" aria-hidden="true"></span>
                        Open
                      </span>
                      <span class="feed-time tabular-nums">
                        {{ inc.created_at | date: 'dd/MM/yyyy HH:mm' }}
                      </span>
                    </div>
                  </li>
                }
              </ul>
            } @else {
              <div class="banner-success">
                Geen openstaande incidenten. Alle toegangslogs zijn afgehandeld.
              </div>
            }
          </div>
        }
      }
    </section>
  `,
  styles: `
    .tile-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: 1rem;
    }

    .tile {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      text-decoration: none;
      color: inherit;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
    }

    a.tile:hover {
      border-color: var(--brand-teal);
      box-shadow: var(--shadow-md);
      transform: translateY(-1px);
      text-decoration: none;
      color: inherit;
    }

    .tile-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 0.35rem;
      color: var(--brand-muted);
    }

    .tile h2 {
      font-size: 1.02rem;
      margin: 0;
    }

    .tile p {
      margin: 0;
      color: var(--brand-muted);
      font-size: 0.85rem;
    }

    .pass-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
      gap: 1.25rem;
      align-items: stretch;
    }

    .pass-side-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1rem;
    }

    .incident-preview {
      margin-top: 1.5rem;
    }

    .incident-feed {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .incident-feed li {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 0.75rem 1rem;
      padding: 0.85rem 0;
      border-top: 1px solid var(--border);
    }

    .incident-feed li:first-child {
      border-top: none;
      padding-top: 0;
    }

    .incident-feed li:last-child {
      padding-bottom: 0;
    }

    .feed-main {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem 0.65rem;
      min-width: 0;
      flex: 1 1 280px;
    }

    .feed-title {
      font-weight: 700;
      color: var(--brand-obsidian);
    }

    .feed-reason {
      width: 100%;
      margin: 0.15rem 0 0;
      font-size: 0.875rem;
      color: var(--brand-muted);
    }

    .feed-meta {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.35rem;
    }

    .feed-time {
      font-size: 0.78rem;
      color: var(--brand-muted);
    }

    @media (max-width: 820px) {
      .pass-grid {
        grid-template-columns: 1fr;
      }

      .feed-meta {
        flex-direction: row;
        align-items: center;
      }
    }
  `,
})
export class Dashboard implements OnInit {
  readonly auth = inject(Auth);
  readonly badgeownerStore = inject(BadgeownerStore);
  readonly incidentStore = inject(IncidentStore);
  readonly locationStore = inject(LocationStore);
  readonly clientStore = inject(ClientStore);

  loading = signal(false);

  openIncidents = computed(() =>
    this.incidentStore
      .incidents()
      .filter((i) => i.status === 'open')
      .slice(0, 4),   // preview at most 4 open incidents
  );

  activeClientsCount = computed(
    () => this.clientStore.clients().filter((c) => c.is_active === 1).length,
  );

  // Loads only stores permitted for the current role via Promise.allSettled so one failed request does not block other widgets.
  async ngOnInit(): Promise<void> {
    const tasks: Promise<unknown>[] = [];

    if (this.auth.canViewBadgeowners()) {
      tasks.push(this.badgeownerStore.load());
    }
    if (this.auth.canViewIncidents()) {
      tasks.push(this.incidentStore.load());
    }
    if (this.auth.canViewLocations()) {
      tasks.push(this.locationStore.loadAll());
    }
    if (this.auth.canManageClients()) {
      tasks.push(this.clientStore.load());
    }

    if (tasks.length === 0) {
      return;
    }

    this.loading.set(true);
    try {
      await Promise.allSettled(tasks);
    } finally {
      this.loading.set(false);
    }
  }
}

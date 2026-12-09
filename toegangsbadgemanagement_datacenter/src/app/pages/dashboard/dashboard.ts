import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusLabel } from '../../components/status-label/status-label';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, StatusLabel],
  template: `
    <section>
      <div class="card welcome-card">
        <h1>Welkom, {{ auth.user()?.email }} ({{ auth.roleLabel() }})</h1>
        <p class="muted">Kies hieronder een onderdeel om verder te gaan.</p>
      </div>

      <div class="tile-grid">
        @if (auth.canManageClients()) {
          <a routerLink="/clients" class="card tile">
            <h2>Clients</h2>
            <p>Klantaccounts aanmaken, bekijken en deactiveren.</p>
          </a>
        }

        @if (auth.canViewBadgeowners()) {
          <a routerLink="/badgeowners" class="card tile">
            <h2>{{ auth.role() === 'client' ? 'Mijn badgeowners' : 'Badgeowners' }}</h2>
            <p>Badges raadplegen, filteren en toegangsrechten opvolgen.</p>
          </a>
        }

        @if (auth.role() === 'client') {
          <a routerLink="/badgeowners/new" class="card tile">
            <h2>Nieuwe badgeowner</h2>
            <p>Registreer een nieuwe medewerker voor jouw organisatie.</p>
          </a>
        }

        @if (auth.canViewLocations()) {
          <a routerLink="/locations" class="card tile">
            <h2>Locaties</h2>
            <p>Overzicht van companies, datacenters, zalen en serverruimtes.</p>
          </a>
        }

        @if (auth.canCheckAccess()) {
          <a routerLink="/access-check" class="card tile">
            <h2>Access-check</h2>
            <p>Controleer live of een badge toegang heeft tot een lokaal.</p>
          </a>
        }

        @if (auth.canViewIncidents()) {
          <a routerLink="/incidents" class="card tile">
            <h2>Incidenten</h2>
            <p>Veiligheidsmeldingen bekijken en opvolgen.</p>
          </a>
        }

        @if (auth.isBadgeowner()) {
          <div class="card tile badge-summary">
            <div class="tile-head">
              <h2>Mijn gegevens</h2>
              <a routerLink="/profile" class="profile-link">Gegevens bewerken</a>
            </div>
            @if (auth.user()?.badgeowner; as badge) {
              <dl class="badge-meta">
                <div>
                  <dt>Badgenummer</dt>
                  <dd class="tabular-nums">{{ badge.badge_number }}</dd>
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
            } @else {
              <p class="muted">Geen badgegegevens gekoppeld aan dit account.</p>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .welcome-card {
      margin-bottom: 1.25rem;
      border-left: 4px solid var(--color-brand-red);
    }

    .welcome-card h1 {
      margin-bottom: 0.25rem;
      font-size: 1.35rem;
      overflow-wrap: anywhere;
    }

    .muted {
      margin: 0;
      color: var(--color-muted);
    }

    .tile-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: 1rem;
    }

    .tile {
      display: block;
      text-decoration: none;
      color: inherit;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    a.tile:hover {
      border-color: var(--color-brand-red);
      background: var(--color-surface-hover);
      color: inherit;
    }

    .tile h2 {
      font-size: 1.05rem;
      margin-bottom: 0.35rem;
    }

    .tile p {
      margin: 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }

    .badge-summary {
      grid-column: 1 / -1;
    }

    .tile-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 0.75rem;
    }

    .tile-head h2 {
      margin: 0;
    }

    .profile-link {
      font-size: 0.875rem;
      font-weight: 600;
    }

    .badge-meta {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
      gap: 0.75rem;
      margin: 0;
    }

    .badge-meta dt {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--color-muted);
      font-weight: 700;
    }

    .badge-meta dd {
      margin: 0.2rem 0 0;
      font-weight: 600;
    }
  `,
})
export class Dashboard {
  readonly auth = inject(Auth);
}

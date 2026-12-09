import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './services/auth';
import { BadgeownerStore } from './services/badgeowner-store';
import { ClientStore } from './services/client-store';
import { IncidentStore } from './services/incident-store';
import { LocationStore } from './services/location-store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a routerLink="/dashboard" class="brand">
          <span class="brand-dots" aria-hidden="true">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
          </span>
          <span class="brand-title">Badgebeheer Datacenter</span>
        </a>

        <nav class="nav-links" aria-label="Hoofdnavigatie">
          @if (auth.isLoggedIn()) {
            <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
            @if (auth.canViewBadgeowners()) {
              <a routerLink="/badgeowners" routerLinkActive="active">Badgeowners</a>
            }
            @if (auth.canManageClients()) {
              <a routerLink="/clients" routerLinkActive="active">Clients</a>
            }
            @if (auth.canViewLocations()) {
              <a routerLink="/locations" routerLinkActive="active">Locaties</a>
            }
            @if (auth.canCheckAccess()) {
              <a routerLink="/access-check" routerLinkActive="active">Access-check</a>
            }
            @if (auth.canViewIncidents()) {
              <a routerLink="/incidents" routerLinkActive="active">Incidenten</a>
            }
            <a routerLink="/profile" routerLinkActive="active">Profiel</a>
          } @else {
            <a routerLink="/login" routerLinkActive="active">Inloggen</a>
          }
        </nav>

        @if (auth.isLoggedIn()) {
          <div class="user-bar">
            <span class="user-info">
              {{ auth.user()?.email }}
              <span class="role-badge">{{ auth.roleLabel() }}</span>
            </span>
            <button type="button" class="btn-logout" (click)="logout()">Uitloggen</button>
          </div>
        }
      </div>
    </header>
    <main class="page-container">
      <router-outlet />
    </main>
  `,
  styles: `
    .topbar {
      background: var(--color-navy);
      color: var(--color-surface);
      border-bottom: 1px solid var(--color-navy-slate);
    }

    .topbar-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 1.5rem;
      min-height: 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: var(--color-surface);
      text-decoration: none;
    }

    .brand:hover {
      color: var(--color-surface);
    }

    .brand-dots {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--color-brand-dot);
    }

    .brand-title {
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: 0.01em;
    }

    .nav-links {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.25rem;
    }

    .nav-links a {
      color: var(--color-surface-alt);
      text-decoration: none;
      font-size: 0.875rem;
      font-weight: 600;
      padding: 1rem 0.65rem;
      border-bottom: 3px solid transparent;
    }

    .nav-links a:hover {
      color: var(--color-surface);
    }

    .nav-links a.active {
      color: var(--color-surface);
      border-bottom-color: var(--color-brand-red);
    }

    .user-bar {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .user-info {
      font-size: 0.8125rem;
      color: var(--color-surface-alt);
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
    }

    .role-badge {
      padding: 0.1rem 0.45rem;
      border-radius: var(--radius-sm);
      background: var(--color-navy-slate);
      color: var(--color-surface);
      font-weight: 600;
      font-size: 0.75rem;
    }

    .btn-logout {
      background: transparent;
      border-color: var(--color-muted);
      color: var(--color-surface);
      font-size: 0.8125rem;
      padding: 0.3rem 0.65rem;
    }

    .btn-logout:hover:not(:disabled) {
      background: var(--color-brand-red);
      border-color: var(--color-brand-red);
    }
  `,
})
export class App {
  readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly badgeownerStore = inject(BadgeownerStore);
  private readonly clientStore = inject(ClientStore);
  private readonly incidentStore = inject(IncidentStore);
  private readonly locationStore = inject(LocationStore);

  async logout(): Promise<void> {
    await this.auth.logout();
    this.badgeownerStore.clear();
    this.clientStore.clear();
    this.incidentStore.clear();
    this.locationStore.clear();
    await this.router.navigate(['/login']);
  }
}

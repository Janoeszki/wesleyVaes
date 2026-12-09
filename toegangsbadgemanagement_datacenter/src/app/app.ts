import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './services/auth';
import { BadgeownerStore } from './services/badgeowner-store';
import { ClientStore } from './services/client-store';
import { IncidentStore } from './services/incident-store';
import { LocationStore } from './services/location-store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  host: {
    '(document:keydown.escape)': 'closeMenu()',
  },
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a routerLink="/dashboard" class="brand" (click)="closeMenu()">
          <span class="brand-dots" aria-hidden="true">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
          </span>
          <span class="brand-title">Badgebeheer Datacenter</span>
        </a>

        @if (auth.isLoggedIn()) {
          <button
            type="button"
            class="menu-toggle"
            [class.open]="menuOpen()"
            [attr.aria-expanded]="menuOpen()"
            aria-controls="main-nav-panel"
            [attr.aria-label]="menuOpen() ? 'Navigatiemenu sluiten' : 'Navigatiemenu openen'"
            (click)="toggleMenu()"
          >
            <span class="menu-bar" aria-hidden="true"></span>
            <span class="menu-bar" aria-hidden="true"></span>
            <span class="menu-bar" aria-hidden="true"></span>
          </button>

          <div id="main-nav-panel" class="topbar-panel" [class.open]="menuOpen()">
            <nav class="nav-links" aria-label="Hoofdnavigatie">
              <a routerLink="/dashboard" routerLinkActive="active" (click)="closeMenu()">Dashboard</a>
              @if (auth.canViewBadgeowners()) {
                <a routerLink="/badgeowners" routerLinkActive="active" (click)="closeMenu()">Badgeowners</a>
              }
              @if (auth.canManageClients()) {
                <a routerLink="/clients" routerLinkActive="active" (click)="closeMenu()">Clients</a>
              }
              @if (auth.canViewLocations()) {
                <a routerLink="/locations" routerLinkActive="active" (click)="closeMenu()">Locaties</a>
              }
              @if (auth.canCheckAccess()) {
                <a routerLink="/access-check" routerLinkActive="active" (click)="closeMenu()">Access-check</a>
              }
              @if (auth.canViewIncidents()) {
                <a routerLink="/incidents" routerLinkActive="active" (click)="closeMenu()">Incidenten</a>
              }
              <a routerLink="/profile" routerLinkActive="active" (click)="closeMenu()">Profiel</a>
            </nav>

            <div class="user-bar">
              <span class="user-info">
                <span class="user-email" [title]="auth.user()?.email ?? ''">{{ auth.user()?.email }}</span>
                <span class="role-badge">{{ auth.roleLabel() }}</span>
              </span>
              <button type="button" class="btn-logout" (click)="logout()">Uitloggen</button>
            </div>
          </div>
        } @else {
          <nav class="nav-links nav-guest" aria-label="Hoofdnavigatie">
            <a routerLink="/login" routerLinkActive="active">Inloggen</a>
          </nav>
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
      flex-wrap: nowrap;
      gap: 1rem;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-shrink: 0;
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
      white-space: nowrap;
    }

    .menu-toggle {
      display: none;
    }

    .topbar-panel {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex: 1;
      min-width: 0;
      gap: 0.75rem;
    }

    .nav-links {
      display: flex;
      align-items: center;
      flex-wrap: nowrap;
      gap: 0.15rem;
    }

    .nav-links a {
      color: var(--color-surface-alt);
      text-decoration: none;
      font-size: 0.875rem;
      font-weight: 600;
      padding: 1rem 0.55rem;
      border-bottom: 3px solid transparent;
      white-space: nowrap;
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
      flex-shrink: 0;
      gap: 0.65rem;
    }

    .user-info {
      font-size: 0.8125rem;
      color: var(--color-surface-alt);
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
    }

    .user-email {
      max-width: 190px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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

    @media (max-width: 1023px) {
      .topbar-inner {
        padding: 0.4rem 1rem;
        flex-wrap: wrap;
        gap: 0.5rem;
      }

      .menu-toggle {
        display: inline-flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        gap: 5px;
        width: 44px;
        height: 44px;
        padding: 0;
        background: transparent;
        border: 1px solid var(--color-navy-slate);
      }

      .menu-bar {
        width: 20px;
        height: 2px;
        background: var(--color-surface);
        transition: transform 0.15s ease, opacity 0.15s ease;
      }

      .menu-toggle.open .menu-bar:nth-child(1) {
        transform: translateY(7px) rotate(45deg);
      }

      .menu-toggle.open .menu-bar:nth-child(2) {
        opacity: 0;
      }

      .menu-toggle.open .menu-bar:nth-child(3) {
        transform: translateY(-7px) rotate(-45deg);
      }

      .topbar-panel {
        display: none;
        width: 100%;
        flex-direction: column;
        align-items: stretch;
        gap: 0.75rem;
        padding: 0.5rem 0 0.75rem;
        border-top: 1px solid var(--color-navy-slate);
      }

      .topbar-panel.open {
        display: flex;
      }

      .nav-links {
        flex-direction: column;
        align-items: stretch;
        gap: 0.25rem;
      }

      .nav-links a {
        display: flex;
        align-items: center;
        min-height: 44px;
        padding: 0.6rem 0.75rem;
        border-bottom: none;
        border-left: 3px solid transparent;
        border-radius: var(--radius-sm);
      }

      .nav-links a.active {
        border-left-color: var(--color-brand-red);
        background: rgba(255, 255, 255, 0.08);
      }

      .nav-guest {
        flex-direction: row;
        width: auto;
      }

      .nav-guest a {
        border-left: none;
        border-bottom: 3px solid transparent;
        padding: 0.5rem 0.65rem;
      }

      .user-bar {
        flex-direction: column;
        align-items: stretch;
        gap: 0.65rem;
        padding-top: 0.75rem;
        border-top: 1px solid var(--color-navy-slate);
      }

      .user-info {
        flex-wrap: wrap;
      }

      .user-email {
        max-width: none;
        white-space: normal;
        overflow-wrap: anywhere;
      }

      .btn-logout {
        width: 100%;
        min-height: 44px;
      }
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

  menuOpen = signal(false);

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  async logout(): Promise<void> {
    this.closeMenu();
    await this.auth.logout();
    this.badgeownerStore.clear();
    this.clientStore.clear();
    this.incidentStore.clear();
    this.locationStore.clear();
    await this.router.navigate(['/login']);
  }
}

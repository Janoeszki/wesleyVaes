import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BrandLogo } from './components/brand-logo/brand-logo';
import { ConfirmDialog } from './components/confirm-dialog/confirm-dialog';
import { UiIcon } from './components/ui-icon/ui-icon';
import { Auth } from './services/auth';
import { BadgeownerStore } from './services/badgeowner-store';
import { ClientStore } from './services/client-store';
import { IncidentStore } from './services/incident-store';
import { LocationStore } from './services/location-store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BrandLogo, UiIcon, ConfirmDialog],
  host: {
    '(document:keydown.escape)': 'closeMenu()',
  },
  template: `
    @if (auth.isLoggedIn()) {
      <div class="app-shell">
        @if (menuOpen()) {
          <div class="sidebar-backdrop" (click)="closeMenu()" aria-hidden="true"></div>
        }

        <aside id="main-nav-panel" class="sidebar" [class.open]="menuOpen()" aria-label="Hoofdnavigatie">
          <div class="sidebar-head">
            <a routerLink="/dashboard" class="sidebar-brand" (click)="closeMenu()">
              <app-brand-logo variant="dark" />
            </a>
            <button
              type="button"
              class="sidebar-close"
              aria-label="Navigatiemenu sluiten"
              (click)="closeMenu()"
            >
              <app-icon name="x" [size]="18" />
            </button>
          </div>

          <nav class="sidebar-nav">
            <div class="nav-group">
              <p class="nav-group-label">Overzicht</p>
              <a routerLink="/dashboard" routerLinkActive="active" (click)="closeMenu()">
                <app-icon name="dashboard" [size]="17" />
                <span>Dashboard</span>
              </a>
            </div>

            @if (auth.canViewBadgeowners() || auth.canManageClients() || auth.canViewLocations()) {
              <div class="nav-group">
                <p class="nav-group-label">Beheer</p>
                @if (auth.canViewBadgeowners()) {
                  <a routerLink="/badgeowners" routerLinkActive="active" (click)="closeMenu()">
                    <app-icon name="badge" [size]="17" />
                    <span>Badgeowners</span>
                  </a>
                }
                @if (auth.canManageClients()) {
                  <a routerLink="/clients" routerLinkActive="active" (click)="closeMenu()">
                    <app-icon name="users" [size]="17" />
                    <span>Clients</span>
                  </a>
                }
                @if (auth.canViewLocations()) {
                  <a routerLink="/locations" routerLinkActive="active" (click)="closeMenu()">
                    <app-icon name="building" [size]="17" />
                    <span>Locaties</span>
                  </a>
                }
              </div>
            }

            @if (auth.canCheckAccess() || auth.canViewIncidents()) {
              <div class="nav-group">
                <p class="nav-group-label">Beveiliging</p>
                @if (auth.canCheckAccess()) {
                  <a routerLink="/access-check" routerLinkActive="active" (click)="closeMenu()">
                    <app-icon name="shield-check" [size]="17" />
                    <span>Access-check</span>
                  </a>
                }
                @if (auth.canViewIncidents()) {
                  <a routerLink="/incidents" routerLinkActive="active" (click)="closeMenu()">
                    <app-icon name="alert-triangle" [size]="17" />
                    <span>Incidenten</span>
                  </a>
                }
              </div>
            }

            <div class="nav-group">
              <p class="nav-group-label">Account</p>
              <a routerLink="/profile" routerLinkActive="active" (click)="closeMenu()">
                <app-icon name="user" [size]="17" />
                <span>Profiel</span>
              </a>
            </div>
          </nav>

          <div class="sidebar-foot">
            <div class="account-card">
              <span class="avatar-chip">{{ userInitials() }}</span>
              <div class="account-meta">
                <span class="account-email" [title]="auth.user()?.email ?? ''">
                  {{ auth.user()?.email }}
                </span>
                <span class="account-role">{{ auth.roleLabel() }}</span>
              </div>
            </div>
            <button type="button" class="btn-logout" (click)="logout()">
              <app-icon name="log-out" [size]="16" />
              <span>Uitloggen</span>
            </button>
          </div>
        </aside>

        <div class="workspace-col">
          <header class="utility-bar">
            <div class="utility-left">
              <button
                type="button"
                class="menu-toggle"
                [attr.aria-expanded]="menuOpen()"
                aria-controls="main-nav-panel"
                [attr.aria-label]="menuOpen() ? 'Navigatiemenu sluiten' : 'Navigatiemenu openen'"
                (click)="toggleMenu()"
              >
                <app-icon name="menu" [size]="20" />
              </button>

              <a routerLink="/dashboard" class="mobile-brand" aria-label="Sentrion Dashboard">
                <app-brand-logo variant="light" [compact]="true" />
              </a>

              <div class="status-cluster">
                <span class="live-pill">
                  <span class="live-dot" aria-hidden="true"></span>
                  Operationeel
                </span>
                <span class="workspace-label">Sentrion Portal</span>
              </div>
            </div>

            <div class="utility-right">
              @if (auth.canCheckAccess()) {
                <a routerLink="/access-check" class="quick-link">
                  <app-icon name="shield-check" [size]="15" />
                  <span>Access-check</span>
                </a>
              } @else if (auth.role() === 'client') {
                <a routerLink="/badgeowners/new" class="quick-link">
                  <app-icon name="plus" [size]="15" />
                  <span>Nieuwe badgeowner</span>
                </a>
              }
              <span class="role-chip">{{ auth.roleLabel() }}</span>
            </div>
          </header>

          <main class="workspace-main">
            <div class="page-container">
              <router-outlet />
            </div>
          </main>
        </div>
      </div>
    } @else {
      <router-outlet />
    }

    <app-confirm-dialog />
  `,
  styles: `
    .sidebar-brand,
    .sidebar-brand:hover {
      text-decoration: none;
    }

    .sidebar-close {
      display: none;
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: #ffffff;
      padding: 0.4rem;
    }

    .nav-group {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .nav-group-label {
      margin: 0 0 0.25rem;
      padding: 0 0.65rem;
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      color: rgba(255, 255, 255, 0.46);
    }

    .sidebar-foot {
      padding: 0.9rem 0.9rem 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
    }

    .account-card {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      min-width: 0;
    }

    .account-meta {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .account-email {
      font-size: 0.8rem;
      font-weight: 600;
      color: #ffffff;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .account-role {
      font-size: 0.72rem;
      color: var(--brand-teal-bright);
      font-weight: 600;
    }

    .btn-logout {
      width: 100%;
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(255, 255, 255, 0.14);
      color: rgba(255, 255, 255, 0.9);
      padding: 0.48rem 0.75rem;
      font-size: 0.8125rem;
    }

    .btn-logout:hover:not(:disabled) {
      background: rgba(220, 38, 38, 0.22);
      border-color: rgba(248, 113, 113, 0.45);
      color: #ffffff;
    }

    .utility-left,
    .utility-right {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .menu-toggle,
    .mobile-brand,
    .sidebar-backdrop {
      display: none;
    }

    .status-cluster {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }

    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      background: var(--status-success-bg);
      border: 1px solid var(--status-success-border);
      color: var(--status-success-text);
      font-size: 0.75rem;
      font-weight: 700;
    }

    .live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--status-success-dot);
    }

    .workspace-label {
      font-size: 0.825rem;
      font-weight: 600;
      color: var(--brand-muted);
    }

    .quick-link {
      display: inline-flex;
      align-items: center;
      gap: 0.38rem;
      padding: 0.38rem 0.72rem;
      border-radius: var(--radius-sm);
      background: var(--brand-teal-soft);
      border: 1px solid var(--brand-teal-border);
      color: var(--brand-teal-hover);
      font-size: 0.8rem;
      font-weight: 600;
      text-decoration: none;
    }

    .quick-link:hover {
      background: var(--brand-teal);
      border-color: var(--brand-teal);
      color: #ffffff;
      text-decoration: none;
    }

    .role-chip {
      padding: 0.22rem 0.65rem;
      border-radius: 999px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      color: var(--brand-obsidian);
      font-size: 0.75rem;
      font-weight: 700;
    }

    .workspace-main {
      flex: 1;
    }

    @media (max-width: 1023px) {
      .sidebar {
        position: fixed;
        left: 0;
        top: 0;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
        box-shadow: var(--shadow-lg);
      }

      .sidebar.open {
        transform: translateX(0);
      }

      .sidebar-close {
        display: inline-flex;
      }

      .sidebar-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 35;
        background: rgba(11, 19, 43, 0.5);
      }

      .utility-bar {
        padding: 0 1rem;
      }

      .menu-toggle {
        display: inline-flex;
        background: var(--surface);
        border: 1px solid var(--border);
        color: var(--brand-obsidian);
        padding: 0.45rem;
        min-height: 40px;
      }

      .menu-toggle:hover:not(:disabled) {
        background: var(--surface-alt);
        border-color: var(--border-strong);
      }

      .mobile-brand {
        display: inline-flex;
      }

      .status-cluster,
      .quick-link {
        display: none;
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

  // Derives 2-letter initials from the email local part, falling back to 'SN'.
  userInitials = computed(() => {
    const email = this.auth.user()?.email ?? '';
    const local = email.split('@')[0] ?? '';
    const parts = local.split(/[._-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return local.slice(0, 2).toUpperCase() || 'SN';
  });

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  // Clears the session cookie and resets all in-memory stores before redirecting to /login.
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

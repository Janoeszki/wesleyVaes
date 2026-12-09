import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { StatusLabel } from '../status-label/status-label';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-badgeowner-list',
  imports: [DatePipe, RouterLink, StatusLabel, UiIcon],
  template: `
    <div class="table-wrap">
      <table class="responsive-table">
        <thead>
          <tr>
            <th>Badgeowner</th>
            @if (auth.role() !== 'client') {
              <th>Company</th>
            }
            <th>Badgenummer</th>
            <th>Type</th>
            <th>Geldig tot</th>
            <th>Status</th>
            <th>Actie</th>
          </tr>
        </thead>
        <tbody>
          @for (b of store.badgeowners(); track b.id) {
            <tr>
              <td data-label="Badgeowner">
                <div class="user-cell">
                  <span class="avatar-chip" aria-hidden="true">
                    {{ initials(b.first_name, b.last_name) }}
                  </span>
                  <div class="user-cell-meta">
                    <span class="user-cell-name">{{ b.first_name }} {{ b.last_name }}</span>
                    <span class="user-cell-sub">{{ b.email }}</span>
                  </div>
                </div>
              </td>
              @if (auth.role() !== 'client') {
                <td data-label="Company">{{ b.company_name ?? '-' }}</td>
              }
              <td data-label="Badgenummer">
                <span class="badge-code">{{ b.badge_number }}</span>
              </td>
              <td data-label="Type">
                <span class="type-pill">{{ b.badge_type }}</span>
              </td>
              <td data-label="Geldig tot" class="tabular-nums">
                @if (b.valid_until) {
                  {{ b.valid_until | date: 'dd/MM/yyyy HH:mm' }}
                } @else {
                  Onbeperkt
                }
              </td>
              <td data-label="Status">
                <app-status-label [status]="b.status" [isValid]="b.is_valid" />
              </td>
              <td data-label="Actie">
                <a [routerLink]="['/badgeowners', b.id]" class="detail-link">
                  <span>Details</span>
                  <app-icon name="chevron-right" [size]="15" />
                </a>
              </td>
            </tr>
          } @empty {
            <tr>
              <td [attr.colspan]="auth.role() !== 'client' ? 7 : 6" class="empty-cell">
                <div class="empty-state">
                  <app-icon name="badge" [size]="24" />
                  <strong>Geen badgeowners gevonden</strong>
                  <span>Pas je zoekopdracht of filters aan om resultaten te zien.</span>
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .detail-link {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.3rem 0.6rem;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      font-size: 0.8125rem;
      font-weight: 600;
      color: var(--brand-obsidian);
      text-decoration: none;
    }

    .detail-link:hover {
      border-color: var(--brand-teal);
      color: var(--brand-teal);
      background: var(--brand-teal-soft);
      text-decoration: none;
    }

    .empty-cell {
      padding: 0;
    }
  `,
})
export class BadgeownerList {
  readonly store = inject(BadgeownerStore);
  readonly auth = inject(Auth);

  initials(firstName: string, lastName: string): string {
    return ((firstName[0] ?? '') + (lastName[0] ?? '')).toUpperCase() || 'BO';
  }
}

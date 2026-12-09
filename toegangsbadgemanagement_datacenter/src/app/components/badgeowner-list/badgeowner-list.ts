import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { StatusLabel } from '../status-label/status-label';

@Component({
  selector: 'app-badgeowner-list',
  imports: [DatePipe, RouterLink, StatusLabel],
  template: `
    <div class="summary-bar">
      <span class="summary-item">
        Geldige badges: <strong class="tabular-nums">{{ store.validCount() }}</strong>
      </span>
      <span class="summary-item">
        Tijdelijke badges: <strong class="tabular-nums">{{ store.temporaryCount() }}</strong>
      </span>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Naam</th>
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
              <td>{{ b.first_name }} {{ b.last_name }}</td>
              @if (auth.role() !== 'client') {
                <td>{{ b.company_name ?? '-' }}</td>
              }
              <td class="tabular-nums">{{ b.badge_number }}</td>
              <td>{{ b.badge_type }}</td>
              <td class="tabular-nums">
                @if (b.valid_until) {
                  {{ b.valid_until | date: 'dd/MM/yyyy HH:mm' }}
                } @else {
                  Onbeperkt
                }
              </td>
              <td>
                <app-status-label [status]="b.status" [isValid]="b.is_valid" />
              </td>
              <td>
                <a [routerLink]="['/badgeowners', b.id]">Details</a>
              </td>
            </tr>
          } @empty {
            <tr>
              <td [attr.colspan]="auth.role() !== 'client' ? 7 : 6" class="empty-cell">
                Geen badgeowners gevonden
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .summary-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 1.25rem;
      margin-bottom: 0.75rem;
      font-size: 0.875rem;
      color: var(--color-muted);
    }

    .summary-item strong {
      color: var(--color-navy);
    }

    .empty-cell {
      text-align: center;
      color: var(--color-muted);
      padding: 1.25rem;
    }
  `,
})
export class BadgeownerList {
  readonly store = inject(BadgeownerStore);
  readonly auth = inject(Auth);
}

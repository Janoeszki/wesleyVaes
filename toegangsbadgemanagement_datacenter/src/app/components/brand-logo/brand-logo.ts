import { Component, input } from '@angular/core';

@Component({
  selector: 'app-brand-logo',
  template: `
    <span class="brand-lockup" [class.light]="variant() === 'light'" [class.compact]="compact()">
      <svg
        class="brand-mark"
        viewBox="0 0 32 32"
        width="32"
        height="32"
        fill="none"
        aria-hidden="true"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          [attr.fill]="variant() === 'dark' ? '#1C2541' : '#0B132B'"
        />
        <path
          d="M9 11.5C9 9.567 10.567 8 12.5 8H19.5C21.433 8 23 9.567 23 11.5V14.5"
          stroke="#2DD4BF"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <path
          d="M23 20.5C23 22.433 21.433 24 19.5 24H12.5C10.567 24 9 22.433 9 20.5V17.5"
          stroke="#FFFFFF"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <rect x="13.5" y="13.5" width="5" height="5" rx="1.5" fill="#2DD4BF" />
      </svg>

      @if (!compact()) {
        <span class="brand-copy">
          <span class="brand-name">Sentrion</span>
          <span class="brand-sub">Access Control</span>
        </span>
      }
    </span>
  `,
  styles: `
    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 0.7rem;
      color: #ffffff;
    }

    .brand-lockup.light {
      color: var(--brand-obsidian);
    }

    .brand-mark {
      flex-shrink: 0;
      display: block;
    }

    .brand-copy {
      display: flex;
      flex-direction: column;
      line-height: 1.05;
    }

    .brand-name {
      font-size: 1.1rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .brand-sub {
      margin-top: 0.18rem;
      font-size: 0.625rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--brand-teal-bright);
    }

    .brand-lockup.light .brand-sub {
      color: var(--brand-teal);
    }
  `,
})
export class BrandLogo {
  variant = input<'dark' | 'light'>('dark');
  compact = input(false);
}

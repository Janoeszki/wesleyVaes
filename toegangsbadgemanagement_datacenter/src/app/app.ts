import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">
          <span class="brand-dots" aria-hidden="true">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
          </span>
          <span class="brand-title">Badgebeheer Datacenter</span>
        </div>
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
      padding: 0.75rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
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
  `,
})
export class App {}

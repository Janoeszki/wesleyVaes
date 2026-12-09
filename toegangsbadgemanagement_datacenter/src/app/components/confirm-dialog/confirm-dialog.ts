import { Component, inject } from '@angular/core';
import { ConfirmService } from '../../services/confirm';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-confirm-dialog',
  imports: [UiIcon],
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (confirm.active(); as state) {
      <div class="dialog-backdrop" (click)="cancel()">
        <div
          class="dialog-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          (click)="$event.stopPropagation()"
        >
          <div class="dialog-head">
            <span class="dialog-icon" [class.danger]="state.tone === 'danger'">
              <app-icon
                [name]="state.tone === 'danger' ? 'alert-triangle' : 'shield-check'"
                [size]="20"
              />
            </span>
            <div>
              <h2 id="confirm-dialog-title">{{ state.title }}</h2>
              <p>{{ state.message }}</p>
            </div>
          </div>

          <div class="dialog-actions">
            <button type="button" class="btn-secondary" (click)="cancel()">
              {{ state.cancelLabel }}
            </button>
            <button
              type="button"
              [class]="state.tone === 'danger' ? 'btn-danger' : 'btn-primary'"
              (click)="accept()"
            >
              {{ state.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .dialog-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(11, 19, 43, 0.56);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }

    .dialog-panel {
      width: 100%;
      max-width: 440px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-lg);
      padding: 1.4rem;
    }

    .dialog-head {
      display: flex;
      align-items: flex-start;
      gap: 0.9rem;
      margin-bottom: 1.25rem;
    }

    .dialog-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: var(--brand-teal-soft);
      color: var(--brand-teal);
      border: 1px solid var(--brand-teal-border);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dialog-icon.danger {
      background: var(--status-danger-bg);
      color: var(--status-danger-text);
      border-color: var(--status-danger-border);
    }

    .dialog-head h2 {
      margin: 0 0 0.35rem;
      font-size: 1.05rem;
    }

    .dialog-head p {
      margin: 0;
      color: var(--brand-muted);
      font-size: 0.875rem;
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.6rem;
      flex-wrap: wrap;
    }
  `,
})
export class ConfirmDialog {
  readonly confirm = inject(ConfirmService);

  onEscape(): void {
    if (this.confirm.active()) {
      this.confirm.respond(false);
    }
  }

  cancel(): void {
    this.confirm.respond(false);
  }

  accept(): void {
    this.confirm.respond(true);
  }
}

import { Component, computed, input } from '@angular/core';
import { BadgeStatus } from '../../models/badgeowner';

@Component({
  selector: 'app-status-label',
  template: `
    <span class="status-pill" [class]="cssClass()">
      <span class="status-dot" aria-hidden="true"></span>
      {{ label() }}
    </span>
  `,
})
export class StatusLabel {
  status = input.required<BadgeStatus>();
  isValid = input.required<boolean>();

  // Een actieve badge waarvan de geldigheidsdatum verstreken is krijgt label Verlopen.
  label = computed(() => {
    const current = this.status();
    if (current === 'ingetrokken') {
      return 'Ingetrokken';
    }
    if (current === 'geblokkeerd') {
      return 'Geblokkeerd';
    }
    if (!this.isValid()) {
      return 'Verlopen';
    }
    return 'Actief';
  });

  cssClass = computed(() => {
    const current = this.status();
    if (current === 'ingetrokken') {
      return 'status-ingetrokken';
    }
    if (current === 'geblokkeerd' || !this.isValid()) {
      return 'status-geblokkeerd';
    }
    return 'status-actief';
  });
}

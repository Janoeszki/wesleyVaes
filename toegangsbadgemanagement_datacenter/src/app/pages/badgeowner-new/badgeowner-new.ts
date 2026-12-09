import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BadgeownerForm } from '../../components/badgeowner-form/badgeowner-form';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { Badgeowner } from '../../models/badgeowner';

@Component({
  selector: 'app-badgeowner-new',
  imports: [RouterLink, BadgeownerForm, UiIcon],
  template: `
    <section>
      <p class="back-link">
        <a routerLink="/badgeowners">
          <app-icon name="arrow-left" [size]="15" />
          <span>Terug naar badgeowners</span>
        </a>
      </p>

      <div class="page-head">
        <div>
          <p class="page-eyebrow">Toegangsbeheer</p>
          <h1>Nieuwe badgeowner</h1>
          <p class="page-subtitle">
            Registreer een medewerker of bezoeker. Een uniek badgenummer wordt automatisch gegenereerd.
          </p>
        </div>
      </div>

      <div class="card form-card">
        <app-badgeowner-form mode="create" (saved)="onSaved($event)" />
      </div>
    </section>
  `,
  styles: `
    .form-card {
      max-width: 780px;
    }
  `,
})
export class BadgeownerNew {
  private readonly router = inject(Router);

  async onSaved(created: Badgeowner): Promise<void> {
    await this.router.navigate(['/badgeowners', created.id]);
  }
}

import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BadgeownerForm } from '../../components/badgeowner-form/badgeowner-form';
import { Badgeowner } from '../../models/badgeowner';

@Component({
  selector: 'app-badgeowner-new',
  imports: [RouterLink, BadgeownerForm],
  template: `
    <section>
      <p class="back-link"><a routerLink="/badgeowners">Terug naar badgeowners</a></p>
      <div class="card">
        <h1>Nieuwe badgeowner</h1>
        <app-badgeowner-form mode="create" (saved)="onSaved($event)" />
      </div>
    </section>
  `,
  styles: `
    .back-link {
      margin: 0 0 0.75rem;
    }
  `,
})
export class BadgeownerNew {
  private readonly router = inject(Router);

  async onSaved(created: Badgeowner): Promise<void> {
    await this.router.navigate(['/badgeowners', created.id]);
  }
}

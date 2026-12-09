import { Component, OnInit, inject, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { LocationStore } from '../../services/location-store';

@Component({
  selector: 'app-locations',
  imports: [FormField, RouterLink],
  template: `
    <section>
      <div class="page-head">
        <h1>Locaties &amp; bedrijven</h1>
        <p class="muted">Overzicht van companies, datacenters, zalen en serverruimtes.</p>
      </div>

      @if (errorMessage()) {
        <div class="banner-error feedback-box">
          <p class="error">{{ errorMessage() }}</p>
          @if (sessionExpired()) {
            <a routerLink="/login">Opnieuw inloggen</a>
          }
        </div>
      }

      @if (successMessage()) {
        <p class="banner-success feedback-box">{{ successMessage() }}</p>
      }

      <div class="section-grid">
        <div class="card">
          <h2>Companies</h2>
          <div class="table-wrap">
            <table class="responsive-table">
              <thead>
                <tr>
                  <th>Naam</th>
                  <th>BTW-nummer</th>
                  @if (auth.canManageLocations()) {
                    <th>Actie</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (company of locationStore.companies(); track company.id) {
                  <tr>
                    <td data-label="Naam">{{ company.name }}</td>
                    <td data-label="BTW-nummer" class="tabular-nums">{{ company.vat_number || '-' }}</td>
                    @if (auth.canManageLocations()) {
                      <td data-label="Actie">
                        <button
                          type="button"
                          class="btn-danger"
                          [disabled]="busy()"
                          (click)="deleteCompany(company.id)"
                        >
                          Verwijderen
                        </button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="auth.canManageLocations() ? 3 : 2" class="empty-cell">
                      Geen companies gevonden
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (auth.canManageLocations()) {
            <form novalidate class="sub-form" (submit)="addCompany($event)">
              <h3>Company toevoegen</h3>
              <label>
                Naam
                <input type="text" [formField]="companyForm.name" />
              </label>
              @if (companyForm.name().touched() && companyForm.name().invalid()) {
                @for (err of companyForm.name().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <label>
                BTW-nummer (optioneel)
                <input type="text" [formField]="companyForm.vat_number" />
              </label>

              <button
                type="submit"
                class="btn-primary"
                [disabled]="companyForm().invalid() || busy()"
              >
                Company opslaan
              </button>
            </form>
          }
        </div>

        <div class="card">
          <h2>Datacenters</h2>
          <div class="table-wrap">
            <table class="responsive-table">
              <thead>
                <tr>
                  <th>Naam</th>
                  <th>Adres</th>
                  @if (auth.canManageLocations()) {
                    <th>Actie</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (dc of locationStore.datacenters(); track dc.id) {
                  <tr>
                    <td data-label="Naam">{{ dc.name }}</td>
                    <td data-label="Adres" class="cell-stack">{{ dc.address }}</td>
                    @if (auth.canManageLocations()) {
                      <td data-label="Actie">
                        <button
                          type="button"
                          class="btn-danger"
                          [disabled]="busy()"
                          (click)="deleteDatacenter(dc.id)"
                        >
                          Verwijderen
                        </button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="auth.canManageLocations() ? 3 : 2" class="empty-cell">
                      Geen datacenters gevonden
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (auth.canManageLocations()) {
            <form novalidate class="sub-form" (submit)="addDatacenter($event)">
              <h3>Datacenter toevoegen</h3>
              <label>
                Naam
                <input type="text" [formField]="datacenterForm.name" />
              </label>
              @if (datacenterForm.name().touched() && datacenterForm.name().invalid()) {
                @for (err of datacenterForm.name().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <label>
                Adres
                <input type="text" [formField]="datacenterForm.address" />
              </label>
              @if (datacenterForm.address().touched() && datacenterForm.address().invalid()) {
                @for (err of datacenterForm.address().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <button
                type="submit"
                class="btn-primary"
                [disabled]="datacenterForm().invalid() || busy()"
              >
                Datacenter opslaan
              </button>
            </form>
          }
        </div>

        <div class="card">
          <h2>Zalen</h2>
          <div class="table-wrap">
            <table class="responsive-table">
              <thead>
                <tr>
                  <th>Zaal</th>
                  <th>Datacenter</th>
                  @if (auth.canManageLocations()) {
                    <th>Actie</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (hall of locationStore.halls(); track hall.id) {
                  <tr>
                    <td data-label="Zaal">{{ hall.name }}</td>
                    <td data-label="Datacenter">{{ hall.datacenter_name ?? '-' }}</td>
                    @if (auth.canManageLocations()) {
                      <td data-label="Actie">
                        <button
                          type="button"
                          class="btn-danger"
                          [disabled]="busy()"
                          (click)="deleteHall(hall.id)"
                        >
                          Verwijderen
                        </button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="auth.canManageLocations() ? 3 : 2" class="empty-cell">
                      Geen zalen gevonden
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (auth.canManageLocations()) {
            <form novalidate class="sub-form" (submit)="addHall($event)">
              <h3>Zaal toevoegen</h3>
              <label>
                Datacenter
                <select [formField]="hallForm.datacenterId">
                  <option value="">-- Kies een datacenter --</option>
                  @for (dc of locationStore.datacenters(); track dc.id) {
                    <option [value]="'' + dc.id">{{ dc.name }}</option>
                  }
                </select>
              </label>
              @if (hallForm.datacenterId().touched() && hallForm.datacenterId().invalid()) {
                @for (err of hallForm.datacenterId().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <label>
                Zaalnaam
                <input type="text" [formField]="hallForm.name" />
              </label>
              @if (hallForm.name().touched() && hallForm.name().invalid()) {
                @for (err of hallForm.name().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <button
                type="submit"
                class="btn-primary"
                [disabled]="hallForm().invalid() || busy()"
              >
                Zaal opslaan
              </button>
            </form>
          }
        </div>

        <div class="card">
          <h2>Serverruimtes</h2>
          <div class="table-wrap">
            <table class="responsive-table">
              <thead>
                <tr>
                  <th>Serverruimte</th>
                  <th>Datacenter</th>
                  <th>Zaal</th>
                  <th>Company</th>
                  @if (auth.canManageLocations()) {
                    <th>Actie</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (room of locationStore.serverRooms(); track room.id) {
                  <tr>
                    <td data-label="Serverruimte">{{ room.name }}</td>
                    <td data-label="Datacenter">{{ room.datacenter_name ?? '-' }}</td>
                    <td data-label="Zaal">{{ room.hall_name ?? '-' }}</td>
                    <td data-label="Company">{{ room.company_name ?? '-' }}</td>
                    @if (auth.canManageLocations()) {
                      <td data-label="Actie">
                        <button
                          type="button"
                          class="btn-danger"
                          [disabled]="busy()"
                          (click)="deleteServerRoom(room.id)"
                        >
                          Verwijderen
                        </button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="auth.canManageLocations() ? 5 : 4" class="empty-cell">
                      Geen serverruimtes gevonden
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (auth.canManageLocations()) {
            <form novalidate class="sub-form" (submit)="addServerRoom($event)">
              <h3>Serverruimte toevoegen</h3>
              <label>
                Zaal
                <select [formField]="serverRoomForm.hallId">
                  <option value="">-- Kies een zaal --</option>
                  @for (hall of locationStore.halls(); track hall.id) {
                    <option [value]="'' + hall.id">
                      {{ hall.datacenter_name }} - {{ hall.name }}
                    </option>
                  }
                </select>
              </label>
              @if (serverRoomForm.hallId().touched() && serverRoomForm.hallId().invalid()) {
                @for (err of serverRoomForm.hallId().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <label>
                Company
                <select [formField]="serverRoomForm.companyId">
                  <option value="">-- Kies een company --</option>
                  @for (company of locationStore.companies(); track company.id) {
                    <option [value]="'' + company.id">{{ company.name }}</option>
                  }
                </select>
              </label>
              @if (serverRoomForm.companyId().touched() && serverRoomForm.companyId().invalid()) {
                @for (err of serverRoomForm.companyId().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <label>
                Naam serverruimte
                <input type="text" [formField]="serverRoomForm.name" />
              </label>
              @if (serverRoomForm.name().touched() && serverRoomForm.name().invalid()) {
                @for (err of serverRoomForm.name().errors(); track $index) {
                  <p class="error">{{ err.message }}</p>
                }
              }

              <button
                type="submit"
                class="btn-primary"
                [disabled]="serverRoomForm().invalid() || busy()"
              >
                Serverruimte opslaan
              </button>
            </form>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .page-head {
      margin-bottom: 1rem;
    }

    .page-head h1 {
      margin-bottom: 0.2rem;
    }

    .muted {
      margin: 0;
      color: var(--color-muted);
      font-size: 0.875rem;
    }

    .feedback-box {
      margin-bottom: 1rem;
    }

    .section-grid {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .sub-form {
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid var(--color-border);
    }

    .sub-form h3 {
      font-size: 0.95rem;
      margin-bottom: 0.25rem;
    }

    .empty-cell {
      text-align: center;
      color: var(--color-muted);
      padding: 1rem;
    }
  `,
})
export class Locations implements OnInit {
  readonly auth = inject(Auth);
  readonly locationStore = inject(LocationStore);

  private readonly companyModel = signal({ name: '', vat_number: '' });
  private readonly datacenterModel = signal({ name: '', address: '' });
  private readonly hallModel = signal({ datacenterId: '', name: '' });
  private readonly serverRoomModel = signal({ hallId: '', companyId: '', name: '' });

  companyForm = form(this.companyModel, (f) => {
    required(f.name, { message: 'Bedrijfsnaam is verplicht' });
  });

  datacenterForm = form(this.datacenterModel, (f) => {
    required(f.name, { message: 'Datacenternaam is verplicht' });
    required(f.address, { message: 'Adres is verplicht' });
  });

  hallForm = form(this.hallModel, (f) => {
    required(f.datacenterId, { message: 'Kies een datacenter' });
    required(f.name, { message: 'Zaalnaam is verplicht' });
  });

  serverRoomForm = form(this.serverRoomModel, (f) => {
    required(f.hallId, { message: 'Kies een zaal' });
    required(f.companyId, { message: 'Kies een company' });
    required(f.name, { message: 'Naam is verplicht' });
  });

  busy = signal(false);
  errorMessage = signal('');
  sessionExpired = signal(false);
  successMessage = signal('');

  async ngOnInit(): Promise<void> {
    this.clearFeedback();
    try {
      await this.locationStore.loadAll();
    } catch (error) {
      this.handleError(error);
    }
  }

  async addCompany(event: Event): Promise<void> {
    event.preventDefault();
    this.clearFeedback();

    if (this.companyForm().invalid()) {
      this.companyForm().markAsTouched();
      return;
    }

    this.busy.set(true);
    try {
      const { name, vat_number } = this.companyModel();
      await this.locationStore.createCompany({
        name: name.trim(),
        vat_number: vat_number.trim() || null,
      });
      this.companyForm().reset({ name: '', vat_number: '' });
      this.successMessage.set('Company toegevoegd');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  async deleteCompany(id: number): Promise<void> {
    if (!confirm('Company verwijderen?')) {
      return;
    }
    await this.runDelete(() => this.locationStore.removeCompany(id), 'Company verwijderd');
  }

  async addDatacenter(event: Event): Promise<void> {
    event.preventDefault();
    this.clearFeedback();

    if (this.datacenterForm().invalid()) {
      this.datacenterForm().markAsTouched();
      return;
    }

    this.busy.set(true);
    try {
      const { name, address } = this.datacenterModel();
      await this.locationStore.createDatacenter({
        name: name.trim(),
        address: address.trim(),
      });
      this.datacenterForm().reset({ name: '', address: '' });
      this.successMessage.set('Datacenter toegevoegd');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  async deleteDatacenter(id: number): Promise<void> {
    if (!confirm('Datacenter verwijderen?')) {
      return;
    }
    await this.runDelete(() => this.locationStore.removeDatacenter(id), 'Datacenter verwijderd');
  }

  async addHall(event: Event): Promise<void> {
    event.preventDefault();
    this.clearFeedback();

    if (this.hallForm().invalid()) {
      this.hallForm().markAsTouched();
      return;
    }

    this.busy.set(true);
    try {
      const { datacenterId, name } = this.hallModel();
      await this.locationStore.createHall({
        datacenterId: Number(datacenterId),
        name: name.trim(),
      });
      this.hallForm().reset({ datacenterId: '', name: '' });
      this.successMessage.set('Zaal toegevoegd');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  async deleteHall(id: number): Promise<void> {
    if (!confirm('Zaal verwijderen?')) {
      return;
    }
    await this.runDelete(() => this.locationStore.removeHall(id), 'Zaal verwijderd');
  }

  async addServerRoom(event: Event): Promise<void> {
    event.preventDefault();
    this.clearFeedback();

    if (this.serverRoomForm().invalid()) {
      this.serverRoomForm().markAsTouched();
      return;
    }

    this.busy.set(true);
    try {
      const { hallId, companyId, name } = this.serverRoomModel();
      await this.locationStore.createServerRoom({
        hallId: Number(hallId),
        companyId: Number(companyId),
        name: name.trim(),
      });
      this.serverRoomForm().reset({ hallId: '', companyId: '', name: '' });
      this.successMessage.set('Serverruimte toegevoegd');
    } catch (error) {
      this.handleError(error);
    } finally {
      this.busy.set(false);
    }
  }

  async deleteServerRoom(id: number): Promise<void> {
    if (
      !confirm(
        'Serverruimte verwijderen? Bestaande toegangsrechten op dit lokaal worden mee verwijderd.',
      )
    ) {
      return;
    }
    await this.runDelete(
      () => this.locationStore.removeServerRoom(id),
      'Serverruimte verwijderd',
    );
  }

  private async runDelete(action: () => Promise<void>, successText: string): Promise<void> {
    this.clearFeedback();
    this.busy.set(true);
    try {
      await action();
      this.successMessage.set(successText);
    } catch (error) {
      this.handleError(error, true);
    } finally {
      this.busy.set(false);
    }
  }

  private clearFeedback(): void {
    this.errorMessage.set('');
    this.sessionExpired.set(false);
    this.successMessage.set('');
  }

  private handleError(error: unknown, isDelete = false): void {
    const apiError = error as ApiError;
    if (apiError.status === 401) {
      this.sessionExpired.set(true);
      this.errorMessage.set('Je sessie is verlopen, log opnieuw in');
      return;
    }
    if (apiError.status === 403) {
      this.errorMessage.set('Je hebt geen rechten voor deze actie');
      return;
    }
    if (apiError.status === 409 && isDelete) {
      this.errorMessage.set('Kan niet verwijderen: nog in gebruik');
      return;
    }
    this.errorMessage.set(apiError.message ?? 'Er ging iets mis');
  }
}

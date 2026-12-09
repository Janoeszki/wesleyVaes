import { Component, OnInit, inject, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { UiIcon } from '../../components/ui-icon/ui-icon';
import { ApiError } from '../../services/api';
import { Auth } from '../../services/auth';
import { ConfirmService } from '../../services/confirm';
import { LocationStore } from '../../services/location-store';

type LocationTab = 'all' | 'companies' | 'datacenters' | 'halls' | 'rooms';

@Component({
  selector: 'app-locations',
  imports: [FormField, RouterLink, UiIcon],
  template: `
    <section>
      <div class="page-head">
        <div>
          <p class="page-eyebrow">Infrastructuur</p>
          <h1>Locaties &amp; bedrijven</h1>
          <p class="page-subtitle">Overzicht van companies, datacenters, zalen en serverruimtes.</p>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Companies</span>
            <span class="kpi-icon kpi-teal"><app-icon name="building" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ locationStore.companies().length }}</div>
          <div class="kpi-sub">Klantorganisaties</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Datacenters</span>
            <span class="kpi-icon kpi-slate"><app-icon name="map-pin" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ locationStore.datacenters().length }}</div>
          <div class="kpi-sub">Fysieke vestigingen</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Zalen</span>
            <span class="kpi-icon kpi-emerald"><app-icon name="layers" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ locationStore.halls().length }}</div>
          <div class="kpi-sub">Beveiligde datahallen</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Serverruimtes</span>
            <span class="kpi-icon kpi-teal"><app-icon name="server" [size]="17" /></span>
          </div>
          <div class="kpi-value">{{ locationStore.serverRooms().length }}</div>
          <div class="kpi-sub">Toegangsgecontroleerde lokalen</div>
        </div>
      </div>

      <div class="tabs-row">
        <div class="segmented-tabs" role="tablist" aria-label="Locaties filteren">
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'all'"
            (click)="activeTab.set('all')"
          >
            Alles
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'companies'"
            (click)="activeTab.set('companies')"
          >
            Companies <span class="tab-count">{{ locationStore.companies().length }}</span>
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'datacenters'"
            (click)="activeTab.set('datacenters')"
          >
            Datacenters <span class="tab-count">{{ locationStore.datacenters().length }}</span>
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'halls'"
            (click)="activeTab.set('halls')"
          >
            Zalen <span class="tab-count">{{ locationStore.halls().length }}</span>
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'rooms'"
            (click)="activeTab.set('rooms')"
          >
            Serverruimtes <span class="tab-count">{{ locationStore.serverRooms().length }}</span>
          </button>
        </div>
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
        @if (activeTab() === 'all' || activeTab() === 'companies') {
          <div class="card">
            <div class="card-head">
              <h2>Companies</h2>
              <span class="count-pill">{{ locationStore.companies().length }}</span>
            </div>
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
                      <td data-label="Naam"><strong>{{ company.name }}</strong></td>
                      <td data-label="BTW-nummer" class="mono tabular-nums">
                        {{ company.vat_number || '-' }}
                      </td>
                      @if (auth.canManageLocations()) {
                        <td data-label="Actie">
                          <button
                            type="button"
                            class="btn-danger btn-sm"
                            [disabled]="busy()"
                            (click)="deleteCompany(company.id, company.name)"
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
              <form novalidate class="sub-form form-wide" (submit)="addCompany($event)">
                <h3>Company toevoegen</h3>
                <div class="form-grid">
                  <div class="field-group">
                    <label>
                      Naam
                      <input type="text" [formField]="companyForm.name" />
                    </label>
                    @if (companyForm.name().touched() && companyForm.name().invalid()) {
                      @for (err of companyForm.name().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>

                  <div class="field-group">
                    <label>
                      BTW-nummer (optioneel)
                      <input type="text" class="mono" [formField]="companyForm.vat_number" />
                    </label>
                  </div>
                </div>

                <div class="actions">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="companyForm().invalid() || busy()"
                  >
                    Company opslaan
                  </button>
                </div>
              </form>
            }
          </div>
        }

        @if (activeTab() === 'all' || activeTab() === 'datacenters') {
          <div class="card">
            <div class="card-head">
              <h2>Datacenters</h2>
              <span class="count-pill">{{ locationStore.datacenters().length }}</span>
            </div>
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
                      <td data-label="Naam"><strong>{{ dc.name }}</strong></td>
                      <td data-label="Adres" class="cell-stack">{{ dc.address }}</td>
                      @if (auth.canManageLocations()) {
                        <td data-label="Actie">
                          <button
                            type="button"
                            class="btn-danger btn-sm"
                            [disabled]="busy()"
                            (click)="deleteDatacenter(dc.id, dc.name)"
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
              <form novalidate class="sub-form form-wide" (submit)="addDatacenter($event)">
                <h3>Datacenter toevoegen</h3>
                <div class="form-grid">
                  <div class="field-group">
                    <label>
                      Naam
                      <input type="text" [formField]="datacenterForm.name" />
                    </label>
                    @if (datacenterForm.name().touched() && datacenterForm.name().invalid()) {
                      @for (err of datacenterForm.name().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>

                  <div class="field-group">
                    <label>
                      Adres
                      <input type="text" [formField]="datacenterForm.address" />
                    </label>
                    @if (datacenterForm.address().touched() && datacenterForm.address().invalid()) {
                      @for (err of datacenterForm.address().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>
                </div>

                <div class="actions">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="datacenterForm().invalid() || busy()"
                  >
                    Datacenter opslaan
                  </button>
                </div>
              </form>
            }
          </div>
        }

        @if (activeTab() === 'all' || activeTab() === 'halls') {
          <div class="card">
            <div class="card-head">
              <h2>Zalen</h2>
              <span class="count-pill">{{ locationStore.halls().length }}</span>
            </div>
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
                      <td data-label="Zaal"><strong>{{ hall.name }}</strong></td>
                      <td data-label="Datacenter">{{ hall.datacenter_name ?? '-' }}</td>
                      @if (auth.canManageLocations()) {
                        <td data-label="Actie">
                          <button
                            type="button"
                            class="btn-danger btn-sm"
                            [disabled]="busy()"
                            (click)="deleteHall(hall.id, hall.name)"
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
              <form novalidate class="sub-form form-wide" (submit)="addHall($event)">
                <h3>Zaal toevoegen</h3>
                <div class="form-grid">
                  <div class="field-group">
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
                  </div>

                  <div class="field-group">
                    <label>
                      Zaalnaam
                      <input type="text" [formField]="hallForm.name" />
                    </label>
                    @if (hallForm.name().touched() && hallForm.name().invalid()) {
                      @for (err of hallForm.name().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>
                </div>

                <div class="actions">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="hallForm().invalid() || busy()"
                  >
                    Zaal opslaan
                  </button>
                </div>
              </form>
            }
          </div>
        }

        @if (activeTab() === 'all' || activeTab() === 'rooms') {
          <div class="card">
            <div class="card-head">
              <h2>Serverruimtes</h2>
              <span class="count-pill">{{ locationStore.serverRooms().length }}</span>
            </div>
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
                      <td data-label="Serverruimte"><strong>{{ room.name }}</strong></td>
                      <td data-label="Datacenter">{{ room.datacenter_name ?? '-' }}</td>
                      <td data-label="Zaal">{{ room.hall_name ?? '-' }}</td>
                      <td data-label="Company">{{ room.company_name ?? '-' }}</td>
                      @if (auth.canManageLocations()) {
                        <td data-label="Actie">
                          <button
                            type="button"
                            class="btn-danger btn-sm"
                            [disabled]="busy()"
                            (click)="deleteServerRoom(room.id, room.name)"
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
              <form novalidate class="sub-form form-wide" (submit)="addServerRoom($event)">
                <h3>Serverruimte toevoegen</h3>
                <div class="form-grid">
                  <div class="field-group">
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
                  </div>

                  <div class="field-group">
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
                  </div>

                  <div class="field-group span-full">
                    <label>
                      Naam serverruimte
                      <input type="text" [formField]="serverRoomForm.name" />
                    </label>
                    @if (serverRoomForm.name().touched() && serverRoomForm.name().invalid()) {
                      @for (err of serverRoomForm.name().errors(); track $index) {
                        <p class="error">{{ err.message }}</p>
                      }
                    }
                  </div>
                </div>

                <div class="actions">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="serverRoomForm().invalid() || busy()"
                  >
                    Serverruimte opslaan
                  </button>
                </div>
              </form>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .tabs-row {
      margin-bottom: 1.25rem;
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
      margin-top: 1.25rem;
      padding-top: 1.15rem;
      border-top: 1px solid var(--border);
    }

    .sub-form h3 {
      font-size: 0.95rem;
      margin-bottom: 0.25rem;
    }

    .empty-cell {
      text-align: center;
      color: var(--brand-muted);
      padding: 1.25rem;
    }
  `,
})
export class Locations implements OnInit {
  readonly auth = inject(Auth);
  readonly locationStore = inject(LocationStore);
  private readonly confirmService = inject(ConfirmService);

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

  activeTab = signal<LocationTab>('all');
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

  // ---------- Companies ----------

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

  async deleteCompany(id: number, name: string): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Company verwijderen',
      message: `Wil je ${name} verwijderen uit Sentrion?`,
      confirmLabel: 'Verwijderen',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    await this.runDelete(() => this.locationStore.removeCompany(id), 'Company verwijderd');
  }

  // ---------- Datacenters ----------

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

  async deleteDatacenter(id: number, name: string): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Datacenter verwijderen',
      message: `Wil je datacenter ${name} verwijderen?`,
      confirmLabel: 'Verwijderen',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    await this.runDelete(() => this.locationStore.removeDatacenter(id), 'Datacenter verwijderd');
  }

  // ---------- Halls ----------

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

  async deleteHall(id: number, name: string): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Zaal verwijderen',
      message: `Wil je zaal ${name} verwijderen?`,
      confirmLabel: 'Verwijderen',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    await this.runDelete(() => this.locationStore.removeHall(id), 'Zaal verwijderd');
  }

  // ---------- Server rooms ----------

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

  async deleteServerRoom(id: number, name: string): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Serverruimte verwijderen',
      message: `Serverruimte ${name} en alle gekoppelde toegangsrechten op dit lokaal worden verwijderd.`,
      confirmLabel: 'Verwijderen',
      tone: 'danger',
    });
    if (!confirmed) {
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

  // Maps HTTP 409 during deletes to an "in use" message when foreign keys block removal.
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

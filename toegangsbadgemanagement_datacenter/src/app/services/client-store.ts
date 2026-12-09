import { Service, inject, signal } from '@angular/core';
import { Client } from '../models/client';
import { api, sendJson } from './api';
import { LocationStore } from './location-store';

@Service()
export class ClientStore {
  private readonly locationStore = inject(LocationStore);

  clients = signal<Client[]>([]);

  async load(): Promise<void> {
    const list = await api<Client[]>('/clients');
    this.clients.set(list);
  }

  // POST /clients omits company_name, so enrich it locally from LocationStore.
  async create(data: { email: string; password: string; companyId: number }): Promise<Client> {
    const created = await sendJson<Client>('POST', '/clients', data);
    const companyName = this.locationStore
      .companies()
      .find((company) => company.id === created.company_id)?.name;
    const enriched: Client = { ...created, company_name: companyName };

    this.clients.update((list) => [...list, enriched]);
    return enriched;
  }

  async update(
    id: number,
    data: { email?: string; companyId?: number; is_active?: number },
  ): Promise<Client> {
    const updated = await sendJson<Client>('PUT', `/clients/${id}`, data);
    this.clients.update((list) => list.map((c) => (c.id === id ? updated : c)));
    return updated;
  }

  // Soft delete: API sets is_active to 0 so created_by references remain valid.
  async deactivate(id: number): Promise<void> {
    await api<void>(`/clients/${id}`, { method: 'DELETE' });
    this.clients.update((list) =>
      list.map((c) => (c.id === id ? { ...c, is_active: 0 } : c)),
    );
  }

  clear(): void {
    this.clients.set([]);
  }
}

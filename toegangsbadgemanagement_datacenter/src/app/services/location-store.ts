import { Service, computed, signal } from '@angular/core';
import { Company } from '../models/company';
import { Datacenter, Hall, ServerRoom } from '../models/location';
import { api, buildQuery, sendJson } from './api';

export interface HallGroup {
  hallName: string;
  rooms: ServerRoom[];
}

export interface DatacenterGroup {
  datacenterName: string;
  halls: HallGroup[];
}

@Service()
export class LocationStore {
  companies = signal<Company[]>([]);
  datacenters = signal<Datacenter[]>([]);
  halls = signal<Hall[]>([]);
  serverRooms = signal<ServerRoom[]>([]);

  // Groepeert serverruimtes per datacenter en zaal met nieuwe arrays zodat signals immutabel blijven.
  roomsGrouped = computed<DatacenterGroup[]>(() => {
    const byDatacenter = new Map<string, Map<string, ServerRoom[]>>();

    for (const room of this.serverRooms()) {
      const dcName = room.datacenter_name ?? 'Onbekend datacenter';
      const hallName = room.hall_name ?? 'Onbekende zaal';

      let hallMap = byDatacenter.get(dcName);
      if (!hallMap) {
        hallMap = new Map<string, ServerRoom[]>();
        byDatacenter.set(dcName, hallMap);
      }

      const existing = hallMap.get(hallName) ?? [];
      hallMap.set(hallName, [...existing, room]);
    }

    return Array.from(byDatacenter.entries()).map(([datacenterName, hallMap]) => ({
      datacenterName,
      halls: Array.from(hallMap.entries()).map(([hallName, rooms]) => ({
        hallName,
        rooms,
      })),
    }));
  });

  async loadCompanies(): Promise<void> {
    const list = await api<Company[]>('/companies');
    this.companies.set(list);
  }

  async loadServerRooms(companyId?: number): Promise<void> {
    const query = buildQuery({ companyId });
    const list = await api<ServerRoom[]>('/server-rooms' + query);
    this.serverRooms.set(list);
  }

  async loadAll(): Promise<void> {
    const [companies, datacenters, halls, serverRooms] = await Promise.all([
      api<Company[]>('/companies'),
      api<Datacenter[]>('/datacenters'),
      api<Hall[]>('/halls'),
      api<ServerRoom[]>('/server-rooms'),
    ]);
    this.companies.set(companies);
    this.datacenters.set(datacenters);
    this.halls.set(halls);
    this.serverRooms.set(serverRooms);
  }

  // ---------- Superadmin beheer ----------

  async createCompany(data: { name: string; vat_number: string | null }): Promise<Company> {
    const created = await sendJson<Company>('POST', '/companies', data);
    this.companies.update((list) => [...list, created]);
    return created;
  }

  async removeCompany(id: number): Promise<void> {
    await api<void>(`/companies/${id}`, { method: 'DELETE' });
    this.companies.update((list) => list.filter((c) => c.id !== id));
  }

  async createDatacenter(data: { name: string; address: string }): Promise<Datacenter> {
    const created = await sendJson<Datacenter>('POST', '/datacenters', data);
    this.datacenters.update((list) => [...list, created]);
    return created;
  }

  async removeDatacenter(id: number): Promise<void> {
    await api<void>(`/datacenters/${id}`, { method: 'DELETE' });
    this.datacenters.update((list) => list.filter((d) => d.id !== id));
  }

  async createHall(data: { datacenterId: number; name: string }): Promise<Hall> {
    const created = await sendJson<Hall>('POST', '/halls', data);
    this.halls.update((list) => [...list, created]);
    return created;
  }

  async removeHall(id: number): Promise<void> {
    await api<void>(`/halls/${id}`, { method: 'DELETE' });
    this.halls.update((list) => list.filter((h) => h.id !== id));
  }

  async createServerRoom(data: {
    hallId: number;
    companyId: number;
    name: string;
  }): Promise<ServerRoom> {
    const created = await sendJson<ServerRoom>('POST', '/server-rooms', data);
    this.serverRooms.update((list) => [...list, created]);
    return created;
  }

  async removeServerRoom(id: number): Promise<void> {
    await api<void>(`/server-rooms/${id}`, { method: 'DELETE' });
    this.serverRooms.update((list) => list.filter((r) => r.id !== id));
  }

  clear(): void {
    this.companies.set([]);
    this.datacenters.set([]);
    this.halls.set([]);
    this.serverRooms.set([]);
  }
}

import { Service, computed, signal } from '@angular/core';
import { Company } from '../models/company';
import { Datacenter, Hall, ServerRoom } from '../models/location';
import { api, buildQuery } from './api';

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

  clear(): void {
    this.companies.set([]);
    this.datacenters.set([]);
    this.halls.set([]);
    this.serverRooms.set([]);
  }
}

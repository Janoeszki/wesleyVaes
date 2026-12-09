import { Service, computed, signal } from '@angular/core';
import {
  BadgeStatus,
  Badgeowner,
  BadgeownerFilters,
  CreateBadgeownerPayload,
  UpdateBadgeownerPayload,
} from '../models/badgeowner';
import { ServerRoom } from '../models/location';
import { api, buildQuery, sendJson } from './api';

@Service()
export class BadgeownerStore {
  badgeowners = signal<Badgeowner[]>([]);
  selected = signal<Badgeowner | null>(null);
  access = signal<ServerRoom[]>([]);

  validCount = computed(() => this.badgeowners().filter((b) => b.is_valid).length);
  temporaryCount = computed(() => this.badgeowners().filter((b) => b.badge_type === 'tijdelijk').length);

  async load(filters: BadgeownerFilters = {}): Promise<void> {
    const query = buildQuery({
      companyId: filters.companyId,
      status: filters.status,
      type: filters.type,
      search: filters.search?.trim() || undefined,
    });
    const list = await api<Badgeowner[]>('/badgeowners' + query);
    this.badgeowners.set(list);
  }

  async loadOne(id: number): Promise<void> {
    const item = await api<Badgeowner>(`/badgeowners/${id}`);
    this.selected.set(item);
  }

  async create(data: CreateBadgeownerPayload): Promise<Badgeowner> {
    const created = await sendJson<Badgeowner>('POST', '/badgeowners', data);
    this.badgeowners.update((list) => [...list, created]);
    this.selected.set(created);
    return created;
  }

  async update(id: number, data: UpdateBadgeownerPayload): Promise<Badgeowner> {
    const updated = await sendJson<Badgeowner>('PUT', `/badgeowners/${id}`, data);
    this.badgeowners.update((list) => list.map((b) => (b.id === id ? updated : b)));
    this.selected.set(updated);
    return updated;
  }

  async setStatus(id: number, status: BadgeStatus): Promise<Badgeowner> {
    const updated = await sendJson<Badgeowner>('PATCH', `/badgeowners/${id}/status`, { status });
    this.badgeowners.update((list) => list.map((b) => (b.id === id ? updated : b)));
    this.selected.set(updated);
    return updated;
  }

  async remove(id: number): Promise<void> {
    await api<void>(`/badgeowners/${id}`, { method: 'DELETE' });
    this.badgeowners.update((list) => list.filter((b) => b.id !== id));
    if (this.selected()?.id === id) {
      this.selected.set(null);
      this.access.set([]);
    }
  }

  async loadAccess(id: number): Promise<void> {
    const rooms = await api<ServerRoom[]>(`/badgeowners/${id}/access`);
    this.access.set(rooms);
  }

  async saveAccess(id: number, serverRoomIds: number[]): Promise<ServerRoom[]> {
    const updated = await sendJson<ServerRoom[]>('PUT', `/badgeowners/${id}/access`, {
      serverRoomIds,
    });
    this.access.set(updated);
    return updated;
  }

  clear(): void {
    this.badgeowners.set([]);
    this.selected.set(null);
    this.access.set([]);
  }
}

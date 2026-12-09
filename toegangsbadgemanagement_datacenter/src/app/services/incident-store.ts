import { Service, computed, signal } from '@angular/core';
import { Incident, IncidentStatus } from '../models/incident';
import { api, buildQuery, sendJson } from './api';

@Service()
export class IncidentStore {
  incidents = signal<Incident[]>([]);

  openCount = computed(() => this.incidents().filter((i) => i.status === 'open').length);

  async load(status?: IncidentStatus): Promise<void> {
    const query = buildQuery({ status });
    const list = await api<Incident[]>('/incidents' + query);
    this.incidents.set(list);
  }

  async report(badgeownerId: number, reason: string): Promise<Incident> {
    const created = await sendJson<Incident>('POST', '/incidents', { badgeownerId, reason });
    // Nieuwste melding eerst plaatsen zodat de volgorde overeenkomt met ORDER BY created_at DESC
    this.incidents.update((list) => [created, ...list]);
    return created;
  }

  async setStatus(id: number, status: IncidentStatus): Promise<Incident> {
    const updated = await sendJson<Incident>('PATCH', `/incidents/${id}`, { status });
    this.incidents.update((list) => list.map((i) => (i.id === id ? updated : i)));
    return updated;
  }

  clear(): void {
    this.incidents.set([]);
  }
}

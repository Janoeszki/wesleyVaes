import { Service, computed, signal } from '@angular/core';
import { Badgeowner } from '../models/badgeowner';
import { ROLE_LABELS, Role } from '../models/role';
import { ProfileUpdatePayload, User } from '../models/user';
import { api, sendJson } from './api';

@Service()
export class Auth {
  user = signal<User | null>(null);
  isLoggedIn = computed(() => this.user() !== null);
  role = computed<Role | null>(() => this.user()?.role ?? null);
  roleLabel = computed(() => {
    const current = this.role();
    return current ? ROLE_LABELS[current] : '';
  });

  canManageClients = computed(() => this.hasRole('noc_admin'));
  canViewBadgeowners = computed(() => this.hasRole('noc_admin', 'security', 'client'));
  canCreateBadgeowners = computed(() => this.hasRole('noc_admin', 'client'));
  canEditBadgeowners = computed(() => this.hasRole('noc_admin'));
  canChangeStatus = computed(() => this.hasRole('noc_admin'));
  canEditAccess = computed(() => this.hasRole('noc_admin', 'client'));
  canCheckAccess = computed(() => this.hasRole('noc_admin', 'security'));
  canViewLocations = computed(() => this.hasRole('noc_admin', 'security'));
  canManageLocations = computed(() => this.role() === 'superadmin');
  canViewIncidents = computed(() => this.hasRole('noc_admin', 'security'));
  canReportIncidents = computed(() => this.hasRole('noc_admin', 'security'));
  canResolveIncidents = computed(() => this.hasRole('noc_admin'));
  isBadgeowner = computed(() => this.role() === 'badgeowner');   // PATCH /me is exclusive to badgeowner

  // Returns true when the current role matches; superadmin always has access.
  hasRole(...roles: Role[]): boolean {
    const current = this.role();
    if (!current) {
      return false;
    }
    if (current === 'superadmin') {
      return true;
    }
    return roles.includes(current);
  }

  async login(email: string, password: string): Promise<void> {
    await sendJson<{ message: string }>('POST', '/login-cookie', { email, password });
    await this.loadMe();
  }

  // Clears the server session cookie and always resets local user state in finally.
  async logout(): Promise<void> {
    try {
      await api<void>('/logout', { method: 'POST' });
    } finally {
      this.user.set(null);
    }
  }

  // Verifies the active httpOnly cookie via GET /me.
  // Returns null and clears the local session on failure (e.g., 401).
  async loadMe(): Promise<User | null> {
    try {
      const me = await api<User>('/me');
      this.user.set(me);
      return me;
    } catch {
      this.user.set(null);
      return null;
    }
  }

  // Sends only the 4 whitelisted profile fields because the API rejects extra keys with 400.
  async updateProfile(data: ProfileUpdatePayload): Promise<Badgeowner> {
    const payload: ProfileUpdatePayload = {};
    if (data.first_name !== undefined) {
      payload.first_name = data.first_name;
    }
    if (data.last_name !== undefined) {
      payload.last_name = data.last_name;
    }
    if (data.phone !== undefined) {
      payload.phone = data.phone;
    }
    if (data.email !== undefined) {
      payload.email = data.email;
    }

    const updated = await sendJson<Badgeowner>('PATCH', '/me', payload);
    this.user.update((current) =>
      current ? { ...current, email: updated.email, badgeowner: updated } : null,
    );
    return updated;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await sendJson<void>('PATCH', '/me/password', { currentPassword, newPassword });
  }
}

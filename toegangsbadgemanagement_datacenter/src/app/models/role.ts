export type Role = 'superadmin' | 'noc_admin' | 'security' | 'client' | 'badgeowner';

export const ROLE_LABELS: Record<Role, string> = {
  superadmin: 'Superadmin',
  noc_admin: 'NOC-admin',
  security: 'Security',
  client: 'Client',
  badgeowner: 'Badgeowner',
};

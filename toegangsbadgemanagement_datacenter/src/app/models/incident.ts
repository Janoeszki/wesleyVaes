import { BadgeStatus } from './badgeowner';
import { Role } from './role';

export type IncidentStatus = 'open' | 'afgehandeld';

export interface Incident {
  id: number;
  badgeowner_id: number;
  reported_by: number;
  reason: string;
  status: IncidentStatus;
  created_at: string;
  badge_number: string;
  first_name: string;
  last_name: string;
  badge_status: BadgeStatus;
  reported_by_email: string;
  reported_by_role: Role;
}

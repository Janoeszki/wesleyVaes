import { Badgeowner } from './badgeowner';
import { Role } from './role';

export interface User {
  id: number;
  email: string;
  role: Role;
  company_id: number | null;
  badgeowner?: Badgeowner | null;
}

export interface ProfileUpdatePayload {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  email?: string;
}

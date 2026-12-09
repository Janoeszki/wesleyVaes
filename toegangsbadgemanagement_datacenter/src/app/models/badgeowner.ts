export type BadgeType = 'langdurig' | 'tijdelijk';
export type BadgeStatus = 'actief' | 'geblokkeerd' | 'ingetrokken';

export interface Badgeowner {
  id: number;
  user_id: number | null;
  company_id: number;
  company_name?: string;
  created_by?: number | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  badge_number: string;
  badge_type: BadgeType;
  valid_from: string;
  valid_until: string | null;
  status: BadgeStatus;
  is_valid: boolean;   // de API zet MySQL TINYINT(1) om naar boolean
  created_at?: string;
  updated_at?: string;
}

export interface BadgeownerFilters {
  companyId?: number;
  status?: BadgeStatus;
  type?: BadgeType;
  search?: string;
}

export interface CreateBadgeownerPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  badge_number: string;
  badge_type: BadgeType;
  valid_from?: string;
  valid_until?: string | null;
  initialPassword: string;
  companyId?: number;   // verplicht voor superadmin en noc_admin, genegeerd voor client
}

export interface UpdateBadgeownerPayload {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  badge_number?: string;
  badge_type?: BadgeType;
  valid_from?: string;
  valid_until?: string | null;
  status?: BadgeStatus;
  companyId?: number;
}

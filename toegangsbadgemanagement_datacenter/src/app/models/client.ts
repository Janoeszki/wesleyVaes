export interface Client {
  id: number;
  email: string;
  role?: 'client';
  company_id: number;
  company_name?: string;
  is_active: number;   // MySQL TINYINT(1): 0 of 1
  created_at?: string;
}

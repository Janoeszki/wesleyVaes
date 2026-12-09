export interface Datacenter {
  id: number;
  name: string;
  address: string;
  created_at?: string;
}

export interface Hall {
  id: number;
  datacenter_id: number;
  name: string;
  datacenter_name?: string;
}

export interface ServerRoom {
  id: number;
  hall_id: number;
  company_id: number;
  name: string;
  hall_name?: string;
  datacenter_id?: number;
  datacenter_name?: string;
  company_name?: string;
  granted_by?: number;
  granted_at?: string;
}

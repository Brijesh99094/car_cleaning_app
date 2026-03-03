import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'customer' | 'cleaner' | 'admin';

export interface User {
  id: string;
  name: string;
  mobile: string | null;
  role: UserRole;
  fcm_token?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  building: string;
  flat_number: string;
  car_number: string;
  parking_number: string;
  package_id: string;
  assigned_cleaner_id?: string | null;
  is_active: boolean;
  join_date: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceRecord {
  id: string;
  customer_id: string;
  cleaner_id?: string;
  date: string;
  status: 'cleaned' | 'skipped' | 'inside_clean' | 'deep_clean' | 'pending';
  skip_reason?: string;
  photo_before_url?: string;
  photo_after_url?: string;
  created_at: string;
  synced_at?: string;
}

export interface PauseRequest {
  id: string;
  customer_id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approved_by_admin?: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  customer_id: string;
  month: number;
  year: number;
  amount: number;
  status: 'paid' | 'pending';
  invoice_url?: string;
  paid_at?: string;
  created_at: string;
}

export interface Package {
  id: string;
  name: string;
  description: string;
  price_monthly: number;
  is_active: boolean;
  created_at: string;
}

export interface Staff {
  id: string;
  user_id: string;
  assigned_buildings: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Attendance {
  id: string;
  staff_id: string;
  date: string;
  check_in_time: string;
  check_out_time?: string;
  auto_marked: boolean;
  created_at: string;
}

export interface AppSettings {
  id: string;
  upi_qr_code_url?: string;
  owner_name: string;
  business_name: string;
  monthly_rate: number;
  owner_mobile: string;
  updated_at: string;
}

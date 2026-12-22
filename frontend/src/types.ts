export type ReportType = 'lost' | 'found';
export type PetStatus = 'active' | 'found';
export type ModerationStatus = 'approved' | 'pending' | 'rejected';
export type TimeFilterValue = 'hour' | 'day' | 'week' | 'month';

export interface User {
  id: number;
  email: string;
}

export interface UserLocation {
  latitude: number;
  longitude: number;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Pet {
  id: number;
  user_id: number | null;
  name: string | null;
  species: string;
  breed: string | null;
  street: string;
  latitude: number | null;
  longitude: number | null;
  report_type: ReportType;
  comment: string;
  contact_email: string | null;
  contact_phone: string | null;
  photo_url: string | null;
  status: PetStatus;
  moderation_status: ModerationStatus;
  published_at: string | null;
  created_at: string;
  found_at: string | null;
}

export interface PetFilters {
  species?: string;
  time_filter?: TimeFilterValue;
  status?: PetStatus;
  moderation_status?: ModerationStatus;
  report_type?: ReportType;
}

export interface NewPetPayload {
  name?: string;
  species: string;
  breed?: string;
  street?: string;
  latitude?: number;
  longitude?: number;
  report_type?: ReportType;
  comment: string;
  contact_email?: string;
  contact_phone?: string;
  photo?: File | null;
}

export interface PetUpdatePayload {
  name?: string;
  species?: string;
  breed?: string | null;
  street?: string;
  latitude?: number;
  longitude?: number;
  comment?: string;
  contact_email?: string | null;
  contact_phone?: string | null;
}

export interface MutationResponse {
  message: string;
  data?: Pet;
}

export interface Stats {
  found_count: number;
  active_count: number;
  active_radars: number;
}

export interface PetMatch {
  id: number;
  name: string | null;
  species: string;
  breed: string | null;
  street: string | null;
  comment: string | null;
  photo_url: string | null;
  report_type: ReportType;
  published_at: string | null;
  distance_km: number | null;
  similarity?: number;
}

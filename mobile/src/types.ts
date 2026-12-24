export type ReportType = 'lost' | 'found';
export type PetStatus = 'active' | 'found';

export interface User {
  id: number;
  email: string;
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
  moderation_status: string;
  published_at: string | null;
  created_at: string;
  found_at: string | null;
  /** Возвращается только в /api/my-pets */
  possible_matches?: PetMatch[];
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
  photo?: { uri: string; name: string; mimeType: string } | null;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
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
}

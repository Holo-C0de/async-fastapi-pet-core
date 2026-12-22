import type {
  AuthResponse,
  MutationResponse,
  NewPetPayload,
  Pet,
  PetFilters,
  PetMatch,
  PetUpdatePayload,
  Stats,
  User,
  UserLocation,
} from './types';

export const API_BASE = 'https://fur-project-s56k.onrender.com';

const TOKEN_KEY = 'fur_access_token';
const USER_KEY = 'fur_user';

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ProblemDetail {
  detail?: unknown;
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as ProblemDetail;
    const detail = data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (item && typeof item === 'object' && 'msg' in item) {
            const msg = (item as { msg: unknown }).msg;
            const loc = (item as { loc?: unknown[] }).loc;
            const field = Array.isArray(loc) ? String(loc[loc.length - 1]) : '';
            return field ? `${field}: ${String(msg)}` : String(msg);
          }
          return JSON.stringify(item);
        })
        .join('; ');
    }
    if (detail != null) return JSON.stringify(detail);
    return `HTTP ${res.status}`;
  } catch {
    if (res.status === 401) return 'Требуется авторизация. Войдите в аккаунт.';
    if (res.status === 422) return 'Проверьте правильность заполнения полей.';
    if (res.status >= 500) return 'Ошибка сервера. Попробуйте позже.';
    return `Ошибка запроса (HTTP ${res.status})`;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'Нет соединения с сервером. Проверьте подключение к интернету.');
  }

  if (res.status === 401) {
    throw new ApiError(401, await parseError(res));
  }
  if (!res.ok) throw new ApiError(res.status, await parseError(res));
  if (res.status === 204) return undefined as T;
  try {
    return (await res.json()) as T;
  } catch {
    return undefined as T;
  }
}

function jsonRequest<T>(path: string, method: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function normalizeLocationItems(list: unknown[]): UserLocation[] {
  return list
    .map((raw) => {
      const p = raw as { latitude?: unknown; longitude?: unknown; lat?: unknown; lng?: unknown };
      return { latitude: Number(p.latitude ?? p.lat), longitude: Number(p.longitude ?? p.lng) };
    })
    .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
}

function parseLocationsPayload(payload: unknown): UserLocation[] {
  let data: unknown = payload;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return [];
    }
  }
  if (Array.isArray(data)) return normalizeLocationItems(data);
  if (data !== null && typeof data === 'object' && 'locations' in data) {
    return parseLocationsPayload((data as { locations?: unknown }).locations);
  }
  return [];
}

export const api = {
  getToken(): string | null {
    return getToken();
  },

  setToken(token: string): void {
    setToken(token);
  },

  register(email: string, password: string): Promise<AuthResponse> {
    return jsonRequest<AuthResponse>('/api/auth/register', 'POST', { email, password });
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return jsonRequest<AuthResponse>('/api/auth/login', 'POST', { email, password });
  },

  getMe(): Promise<User> {
    return request<User>('/api/auth/me');
  },

  async getUserLocations(): Promise<UserLocation[]> {
    const data = await request<unknown>('/api/auth/locations', {
      headers: { 'Cache-Control': 'no-cache' },
    });
    return parseLocationsPayload(data);
  },

  updateUserLocations(locations: UserLocation[]): Promise<{ message: string; locations: UserLocation[] }> {
    return jsonRequest<{ message: string; locations: UserLocation[] }>('/api/auth/locations', 'PUT', { locations });
  },

  async logout(): Promise<void> {
    try {
      await request<unknown>('/api/auth/logout', { method: 'POST' });
    } finally {
      clearToken();
    }
  },

  getSpecies(): Promise<string[]> {
    return request<string[]>('/api/species');
  },

  getBreeds(species?: string): Promise<string[]> {
    return request<string[]>(`/api/breeds${buildQuery({ species })}`);
  },

  getPets(filters: PetFilters = {}): Promise<Pet[]> {
    return request<Pet[]>(
      `/api/pets${buildQuery({
        species: filters.species,
        time_filter: filters.time_filter,
        status: filters.status ?? 'active',
        moderation_status: filters.moderation_status ?? 'approved',
        report_type: filters.report_type,
      })}`,
    );
  },

  getMyPets(): Promise<Pet[]> {
    return request<Pet[]>('/api/my-pets');
  },

  getPet(id: number): Promise<Pet> {
    return request<Pet>(`/api/pets/${id}`);
  },

  getStats(): Promise<Stats> {
    return request<Stats>('/api/stats');
  },

  getPetMatches(id: number): Promise<PetMatch[]> {
    return request<PetMatch[]>(`/api/pets/${id}/matches`);
  },

  async analyzePhoto(file: File): Promise<{ animal: boolean; species?: string; species_label?: string; breed?: string; breed_raw?: string; confidence?: number }> {
    const form = new FormData();
    form.append('photo', file, file.name);
    return request('/api/ai/analyze-photo', { method: 'POST', body: form });
  },

  async createPet(payload: NewPetPayload): Promise<Pet> {
    const form = new FormData();
    if (payload.name) form.append('name', payload.name);
    form.append('species', payload.species);
    if (payload.breed) form.append('breed', payload.breed);
    if (payload.street) form.append('street', payload.street);
    if (payload.latitude !== undefined) form.append('latitude', String(payload.latitude));
    if (payload.longitude !== undefined) form.append('longitude', String(payload.longitude));
    form.append('report_type', payload.report_type ?? 'lost');
    form.append('comment', payload.comment);
    if (payload.contact_email) form.append('contact_email', payload.contact_email);
    if (payload.contact_phone) form.append('contact_phone', payload.contact_phone);
    if (payload.photo) form.append('photo', payload.photo, payload.photo.name);

    return request<Pet>('/api/pets', { method: 'POST', body: form });
  },

  updatePet(id: number, payload: PetUpdatePayload): Promise<MutationResponse> {
    return jsonRequest<MutationResponse>(`/api/pets/${id}`, 'PATCH', payload);
  },

  deletePet(id: number): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/pets/${id}`, { method: 'DELETE' });
  },

  markPetFound(id: number): Promise<MutationResponse> {
    return request<MutationResponse>(`/api/pets/${id}/found`, { method: 'PATCH' });
  },

  reportPet(id: number, reason: string): Promise<unknown> {
    return jsonRequest<unknown>(`/api/pets/${id}/report`, 'POST', { reason });
  },

  getVapidPublicKey(): Promise<{ publicKey: string }> {
    return request<{ publicKey: string }>('/api/push/vapid-public-key');
  },

  pushSubscribe(subscription: unknown): Promise<unknown> {
    return jsonRequest<unknown>('/api/push/subscriptions', 'POST', subscription);
  },

  pushUnsubscribe(endpoint: string): Promise<{ message: string; disabled: boolean }> {
    return jsonRequest<{ message: string; disabled: boolean }>('/api/push/subscriptions', 'DELETE', { endpoint });
  },

  pushUpdateLocation(endpoint: string, latitude: number, longitude: number): Promise<unknown> {
    return jsonRequest<unknown>('/api/push/subscriptions/location', 'PATCH', { endpoint, latitude, longitude });
  },

  pushClearLocations(endpoint: string): Promise<{ message: string; removed: number }> {
    return jsonRequest<{ message: string; removed: number }>('/api/push/subscriptions/locations', 'DELETE', { endpoint });
  },
};

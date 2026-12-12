import type { AuthResponse, NewPetPayload, Pet, PetFilters } from './types';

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
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data: unknown = await res.json();
    if (data && typeof data === 'object' && 'detail' in data) {
      const detail = (data as { detail: unknown }).detail;
      if (typeof detail === 'string') return detail;
      if (Array.isArray(detail)) {
        return detail
          .map((d) => (typeof d === 'object' && d && 'msg' in d ? String((d as { msg: unknown }).msg) : JSON.stringify(d)))
          .join('; ');
      }
    }
    return JSON.stringify(data);
  } catch {
    return `Ошибка сервера (HTTP ${res.status})`;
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
    throw new ApiError(0, 'Нет соединения с сервером. Проверьте интернет.');
  }

  if (!res.ok) throw new ApiError(res.status, await parseError(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) sp.set(key, value);
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  register(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  },

  // 1. Получаем виды для фильтров (только те, что есть в базе)
  getSpecies(): Promise<string[]> {
    return request<string[]>('/api/species');
  },

  // 2. Получаем породы для автодополнения (только те, что есть в базе)
  getBreeds(species?: string): Promise<string[]> {
    return request<string[]>(`/api/breeds${buildQuery({ species })}`);
  },

  getPets(filters: PetFilters = {}): Promise<Pet[]> {
    return request<Pet[]>(
      `/api/pets${buildQuery({
        species: filters.species,
        time_filter: filters.time_filter,
        status: filters.status ?? 'active',
        moderation_status: 'approved',
      })}`
    );
  },

  async createPet(payload: NewPetPayload): Promise<Pet> {
    const fd = new FormData();
    fd.append('name', payload.name || '');
    fd.append('species', payload.species);
    fd.append('breed', payload.breed || ''); // <-- Отправляем породу
    fd.append('street', payload.street);
    fd.append('comment', payload.comment ?? '');
    fd.append('latitude', String(payload.latitude));
    fd.append('longitude', String(payload.longitude));
    
    if (payload.contact_email) fd.append('contact_email', payload.contact_email);
    if (payload.contact_phone) fd.append('contact_phone', payload.contact_phone);
    if (payload.photo) fd.append('photo', payload.photo);
    
    fd.append('report_type', payload.report_type || 'lost'); // <-- Отправляем статус (lost/found)

    return request<Pet>('/api/pets', { method: 'POST', body: fd });
  },

  reportPet(id: number, reason: string): Promise<unknown> {
    return request<unknown>(`/api/pets/${id}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
  },

  getVapidPublicKey(): Promise<{ publicKey: string }> {
    return request<{ publicKey: string }>('/api/push/vapid-public-key');
  },

  pushSubscribe(subscription: unknown): Promise<unknown> {
    return request<unknown>('/api/push/subscriptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription),
    });
  },
};
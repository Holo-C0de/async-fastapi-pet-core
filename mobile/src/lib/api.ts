import AsyncStorage from '@react-native-async-storage/async-storage';

import { ApiError, AuthResponse, NewPetPayload, Pet, PetMatch } from '../types';

export const API_BASE = 'https://fur-project-s56k.onrender.com';

const TOKEN_KEY = 'fur_access_token';
const USER_KEY = 'fur_user';

export async function getToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

export async function getStoredUser(): Promise<{ id: number; email: string } | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as { id: number; email: string }) : null;
  } catch {
    return null;
  }
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { detail?: unknown };
    const detail = data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (item && typeof item === 'object' && 'msg' in item) {
            return String((item as { msg: unknown }).msg);
          }
          return JSON.stringify(item);
        })
        .join('; ');
    }
  } catch {
    // ignore
  }
  if (response.status === 401) return 'Требуется авторизация. Войдите в аккаунт.';
  if (response.status === 422) return 'Проверьте правильность заполнения полей.';
  if (response.status >= 500) return 'Ошибка сервера. Попробуйте позже.';
  return `Ошибка запроса (HTTP ${response.status})`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = await getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'Нет соединения с сервером. Проверьте интернет.');
  }
  if (!response.ok) throw new ApiError(response.status, await parseError(response));
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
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

export interface PetFilters {
  species?: string;
  time_filter?: 'hour' | 'day' | 'week' | 'month';
  report_type?: 'lost' | 'found';
}

export const api = {
  register(email: string, password: string): Promise<AuthResponse> {
    return jsonRequest<AuthResponse>('/api/auth/register', 'POST', { email, password });
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return jsonRequest<AuthResponse>('/api/auth/login', 'POST', { email, password });
  },

  async logout(): Promise<void> {
    try {
      await request<unknown>('/api/auth/logout', { method: 'POST' });
    } finally {
      await clearToken();
    }
  },

  async getPets(filters: PetFilters = {}): Promise<Pet[]> {
    const params = new URLSearchParams({ status: 'active', moderation_status: 'approved' });
    if (filters.species) params.set('species', filters.species);
    if (filters.time_filter) params.set('time_filter', filters.time_filter);
    if (filters.report_type) params.set('report_type', filters.report_type);
    return request<Pet[]>(`/api/pets?${params.toString()}`);
  },

  async getSpecies(): Promise<string[]> {
    try {
      return await request<string[]>('/api/species');
    } catch {
      return [];
    }
  },

  getPet(id: number): Promise<Pet> {
    return request<Pet>(`/api/pets/${id}`);
  },

  getPetMatches(id: number): Promise<PetMatch[]> {
    return request<PetMatch[]>(`/api/pets/${id}/matches`);
  },

  async analyzePhoto(photo: { uri: string; name: string; mimeType: string }): Promise<{
    animal: boolean;
    species?: string;
    species_label?: string;
    breed?: string;
    breed_raw?: string;
    confidence?: number;
  }> {
    const form = new FormData();
    // React Native FormData: не задаём Content-Type вручную — boundary ставит RN.
    form.append('photo', { uri: photo.uri, name: photo.name, type: photo.mimeType } as unknown as Blob);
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
    if (payload.photo) {
      // React Native FormData: не задаём Content-Type вручную — boundary ставит RN.
      form.append('photo', {
        uri: payload.photo.uri,
        name: payload.photo.name,
        type: payload.photo.mimeType,
      } as unknown as Blob);
    }
    return request<Pet>('/api/pets', { method: 'POST', body: form });
  },

  markPetFound(id: number): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/pets/${id}/found`, { method: 'PATCH' });
  },

  reportPet(id: number, reason: string): Promise<unknown> {
    return jsonRequest<unknown>(`/api/pets/${id}/report`, 'POST', { reason });
  },

  registerExpoToken(
    token: string,
    latitude?: number,
    longitude?: number,
    locations?: { latitude: number; longitude: number }[],
  ): Promise<{ message: string }> {
    return jsonRequest<{ message: string }>('/api/push/expo-tokens', 'POST', {
      token,
      latitude,
      longitude,
      // undefined — не трогаем сохранённые точки; [] — стереть их.
      ...(locations !== undefined ? { locations } : {}),
    });
  },

  removeExpoToken(token: string): Promise<{ message: string }> {
    return jsonRequest<{ message: string }>('/api/push/expo-tokens/remove', 'POST', { token });
  },

  getStats(): Promise<{ found_count: number; active_count: number; active_radars: number }> {
    return request<{ found_count: number; active_count: number; active_radars: number }>('/api/stats');
  },
};

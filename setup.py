import os

files = {
    "tailwind.config.js": r"""/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        graphite: '#12151C',
        surface: '#1C212B',
        fox: {
          DEFAULT: '#f97316',
          amber: '#f59e0b',
          dark: '#ea580c',
          deep: '#c2410c',
        },
      },
      boxShadow: {
        fox: '0 10px 40px -10px rgba(249, 115, 22, 0.35)',
        'fox-soft': '0 8px 28px -12px rgba(245, 158, 11, 0.3)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float3d: {
          '0%, 100%': {
            transform: 'perspective(700px) rotateY(-10deg) rotateX(6deg) translateY(0)',
          },
          '50%': {
            transform: 'perspective(700px) rotateY(10deg) rotateX(-4deg) translateY(-12px)',
          },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        'float-3d': 'float3d 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};""",
    "src/index.css": r"""@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-[#12151C] text-zinc-100 antialiased;
  }
  ::selection {
    @apply bg-amber-500 text-zinc-950;
  }
}

@layer components {
  .btn-primary {
    @apply inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-500 to-orange-600
      px-5 py-2.5 font-semibold text-white shadow-fox-soft transition-all duration-300
      hover:-translate-y-0.5 hover:shadow-fox hover:brightness-110 active:translate-y-0 active:scale-95
      disabled:pointer-events-none disabled:opacity-50;
  }
  .btn-ghost {
    @apply inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700
      px-5 py-2.5 font-semibold text-zinc-200 transition-all duration-300
      hover:-translate-y-0.5 hover:border-amber-500 hover:text-amber-400
      active:translate-y-0 active:scale-95 disabled:pointer-events-none disabled:opacity-50;
  }
  .pill {
    @apply rounded-full border px-4 py-1.5 text-sm font-semibold whitespace-nowrap
      transition-all duration-300;
  }
  .pill-active {
    @apply border-amber-500 bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-fox-soft;
  }
  .pill-idle {
    @apply border-zinc-700 bg-[#161A23] text-zinc-300 hover:border-amber-500
      hover:text-amber-400;
  }
  .input {
    @apply w-full rounded-xl border border-zinc-700 bg-[#161A23] px-4 py-2.5 text-zinc-100
      placeholder-zinc-500 outline-none transition-all duration-300
      focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20;
  }
  .label {
    @apply mb-1.5 block text-sm font-semibold text-zinc-300;
  }
  .alert-error {
    @apply rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300;
  }
  .alert-success {
    @apply rounded-xl border border-green-500/40 bg-green-500/10 px-4 py-3 text-sm text-green-300;
  }
}

/* Glassmorphism-панель фильтров */
.glass {
  @apply border border-white/10 bg-white/5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur;
}

/* Пульс радара */
.radar-ring {
  animation: radar-ping 2.2s cubic-bezier(0, 0, 0.2, 1) infinite;
}
@keyframes radar-ping {
  0% {
    transform: scale(1);
    opacity: 0.7;
  }
  80%,
  100% {
    transform: scale(1.9);
    opacity: 0;
  }
}

/* Лёгкий 3D-наклон карточек при наведении */
.tilt-card {
  transform-style: preserve-3d;
  will-change: transform;
}
.tilt-card:hover {
  transform: perspective(900px) rotateX(2deg) rotateY(-2.5deg) translateY(-4px);
}

/* Уважаем настройку «уменьшить движение» */
@media (prefers-reduced-motion: reduce) {
  .animate-fade-up,
  .animate-float-3d,
  .radar-ring {
    animation: none;
  }
  .tilt-card:hover {
    transform: none;
  }
}

/* ЛИСИЙ КУРСОР НАД КАРТОЙ: хвост лисы + fallback crosshair */
.fox-map-cursor {
  cursor: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><path d='M8 29 C3 21 6 13 13 11 C19 9 24 7 25 3 C27 11 23 16 16 19 C12 21 12 25 14 29 Z' fill='%23f97316' stroke='%2318181b' stroke-width='1.2'/><path d='M8 29 C10 27 11 25 11.5 23 L14 26 Z' fill='%23fafafa'/></svg>")
    12 28, crosshair;
}
.fox-map-cursor .leaflet-container,
.leaflet-container.fox-map-cursor {
  cursor: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><path d='M8 29 C3 21 6 13 13 11 C19 9 24 7 25 3 C27 11 23 16 16 19 C12 21 12 25 14 29 Z' fill='%23f97316' stroke='%2318181b' stroke-width='1.2'/><path d='M8 29 C10 27 11 25 11.5 23 L14 26 Z' fill='%23fafafa'/></svg>")
    12 28, crosshair;
}

/* Тёмная тема Leaflet */
.leaflet-container {
  background: #18181b;
  font-family: inherit;
}
.leaflet-control-zoom a {
  background: #27272a !important;
  color: #f4f4f5 !important;
  border-color: #3f3f46 !important;
}
.leaflet-control-zoom a:hover {
  background: #3f3f46 !important;
}
.leaflet-control-attribution {
  background: rgba(24, 24, 27, 0.8) !important;
  color: #71717a !important;
}
.leaflet-control-attribution a {
  color: #a1a1aa !important;
}""",
    "src/types.ts": r"""export interface User { id: number; email: string; }
export interface AuthResponse { access_token: string; token_type: string; user: User; }
export type PetStatus = 'lost' | 'found' | (string & {});
export interface Pet { id: number; name: string; species: string; street: string; photo_url: string | null; status: PetStatus; comment: string | null; contact_phone: string | null; latitude: number | null; longitude: number | null; created_at: string; }
export interface PetFilters { species?: string; time_filter?: 'hour' | 'day' | 'week' | 'month'; status?: 'lost' | 'found' | 'active'; }
export interface NewPetPayload { name: string; species: string; street: string; comment?: string; latitude: number; longitude: number; contact_email?: string; contact_phone?: string; photo?: File | null; }""",
    "src/api.ts": r"""import type { AuthResponse, NewPetPayload, Pet, PetFilters } from './types';
export const API_BASE = 'https://fur-project-s56k.onrender.com';
const TOKEN_KEY = 'fur_access_token';
const USER_KEY = 'fur_user';
export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = (): void => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); };
export class ApiError extends Error { constructor(public readonly status: number, message: string) { super(message); this.name = 'ApiError'; } }
async function parseError(res: Response): Promise<string> {
  try {
    const data: unknown = await res.json();
    if (data && typeof data === 'object' && 'detail' in data) {
      const detail = (data as { detail: unknown }).detail;
      if (typeof detail === 'string') return detail;
      if (Array.isArray(detail)) return detail.map((d) => (typeof d === 'object' && d && 'msg' in d ? String((d as { msg: unknown }).msg) : JSON.stringify(d))).join('; ');
    }
    return JSON.stringify(data);
  } catch { return `Ошибка сервера (HTTP ${res.status})`; }
}
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let res: Response;
  try { res = await fetch(`${API_BASE}${path}`, { ...init, headers }); }
  catch { throw new ApiError(0, 'Нет соединения с сервером.'); }
  if (!res.ok) throw new ApiError(res.status, await parseError(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value) sp.set(key, value); });
  const qs = sp.toString(); return qs ? `?${qs}` : '';
}
export const api = {
  register(email: string, password: string): Promise<AuthResponse> { return request<AuthResponse>('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); },
  login(email: string, password: string): Promise<AuthResponse> { return request<AuthResponse>('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); },
  getSpecies(): Promise<string[]> { return request<string[]>('/api/species'); },
  getPets(filters: PetFilters = {}): Promise<Pet[]> { return request<Pet[]>(`/api/pets${buildQuery({ species: filters.species, time_filter: filters.time_filter, status: filters.status ?? 'active', moderation_status: 'approved' })}`); },
  async createPet(payload: NewPetPayload): Promise<Pet> {
    const fd = new FormData();
    fd.append('name', payload.name); fd.append('species', payload.species); fd.append('street', payload.street); fd.append('comment', payload.comment ?? '');
    fd.append('latitude', String(payload.latitude)); fd.append('longitude', String(payload.longitude));
    if (payload.contact_email) fd.append('contact_email', payload.contact_email);
    if (payload.contact_phone) fd.append('contact_phone', payload.contact_phone);
    if (payload.photo) fd.append('photo', payload.photo);
    return request<Pet>('/api/pets', { method: 'POST', body: fd });
  },
  reportPet(id: number, reason: string): Promise<unknown> { return request<unknown>(`/api/pets/${id}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) }); },
  getVapidPublicKey(): Promise<{ publicKey: string }> { return request<{ publicKey: string }>('/api/push/vapid-public-key'); },
  pushSubscribe(subscription: unknown): Promise<unknown> { return request<unknown>('/api/push/subscriptions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subscription) }); },
};""",
    "src/lib/species.ts": r"""const SPECIES_RU: Record<string, string> = { dog: 'Собака', cat: 'Кошка', fox: 'Лиса', bird: 'Птица', parrot: 'Попугай', rabbit: 'Кролик', hare: 'Заяц', hamster: 'Хомяк', guinea_pig: 'Морская свинка', ferret: 'Хорёк', turtle: 'Черепаха', snake: 'Змея', reptile: 'Рептилия', other: 'Другое' };
export function speciesLabel(raw: string): string { const key = raw.trim().toLowerCase(); return SPECIES_RU[key] ?? raw.charAt(0).toUpperCase() + raw.slice(1); }
export interface TimeFilter { value: 'all' | 'hour' | 'day' | 'week' | 'month'; label: string; }
export const TIME_FILTERS: TimeFilter[] = [{ value: 'all', label: 'За все время' }, { value: 'hour', label: 'За час' }, { value: 'day', label: 'За сегодня' }, { value: 'week', label: 'За неделю' }, { value: 'month', label: 'За месяц' }];
export function formatDateTime(iso: string): string { const d = new Date(iso); if (Number.isNaN(d.getTime())) return iso; return d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); }""",
    "src/auth/AuthContext.tsx": r"""import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { api, clearToken, getToken, setToken } from '../api';
import type { AuthResponse, User } from '../types';
interface AuthContextValue { token: string | null; user: User | null; login: (email: string, password: string) => Promise<void>; register: (email: string, password: string) => Promise<void>; logout: () => void; }
const AuthContext = createContext<AuthContextValue | null>(null);
function readStoredUser(): User | null { try { const raw = localStorage.getItem('fur_user'); return raw ? (JSON.parse(raw) as User) : null; } catch { return null; } }
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(getToken);
  const [user, setUser] = useState<User | null>(readStoredUser);
  const persist = useCallback((res: AuthResponse) => { setToken(res.access_token); localStorage.setItem('fur_user', JSON.stringify(res.user)); setTokenState(res.access_token); setUser(res.user); }, []);
  const login = useCallback(async (email: string, password: string) => { persist(await api.login(email, password)); }, [persist]);
  const register = useCallback(async (email: string, password: string) => { persist(await api.register(email, password)); }, [persist]);
  const logout = useCallback(() => { clearToken(); setTokenState(null); setUser(null); }, []);
  const value = useMemo(() => ({ token, user, login, register, logout }), [token, user, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(): AuthContextValue { const ctx = useContext(AuthContext); if (!ctx) throw new Error('useAuth внутри AuthProvider'); return ctx; }""",
    "src/push.ts": r"""import { api } from './api';
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64); const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}
export async function enablePushNotifications(): Promise<string> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('Push не поддерживается');
  const { publicKey } = await api.getVapidPublicKey();
  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Нет разрешения');
  const existing = await registration.pushManager.getSubscription();
  const subscription = existing ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey).buffer as ArrayBuffer }));
  await api.pushSubscribe(subscription.toJSON());
  return 'Уведомления включены';
}""",
    "public/sw.js": r"""self.addEventListener('push', (event) => {
  let data = {}; try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Питомец рядом';
  event.waitUntil(self.registration.showNotification(title, { body: data.body || 'Новое объявление', icon: '/vite.svg', badge: '/vite.svg' }));
});
self.addEventListener('notificationclick', (event) => { event.notification.close(); event.waitUntil(clients.openWindow('/')); });""",
    "src/components/FoxLogo.tsx": r"""interface FoxLogoProps { className?: string; }
export default function FoxLogo({ className = 'h-8 w-8' }: FoxLogoProps) {
  return (
    <svg viewBox="0 0 420 360" className={className} aria-hidden="true">
      <path d="M60 20 L160 105 L48 155 Z" fill="#f97316" /><path d="M85 55 L140 102 L70 128 Z" fill="#7c2d12" /><path d="M360 20 L260 105 L372 155 Z" fill="#f97316" /><path d="M335 55 L280 102 L350 128 Z" fill="#7c2d12" /><path d="M52 158 C120 92 300 92 368 158 L210 345 Z" fill="#f97316" /><path d="M210 345 L150 250 Q210 218 270 250 Z" fill="#fafafa" /><circle cx="150" cy="200" r="13" fill="#18181b" /><circle cx="270" cy="200" r="13" fill="#18181b" /><circle cx="210" cy="300" r="12" fill="#18181b" />
    </svg>
  );
}""",
    "src/components/HeroFox.tsx": r"""interface HeroFoxProps { className?: string; }
export default function HeroFox({ className = '' }: HeroFoxProps) {
  return (
    <svg viewBox="0 0 440 380" className={className} aria-hidden="true">
      <defs><linearGradient id="foxBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fb923c" /><stop offset="100%" stopColor="#ea580c" /></linearGradient></defs>
      <ellipse cx="220" cy="200" rx="200" ry="170" fill="#f97316" opacity="0.08" /><path d="M62 22 L164 108 L50 158 Z" fill="url(#foxBody)" /><path d="M88 58 L144 106 L74 132 Z" fill="#7c2d12" /><path d="M378 22 L276 108 L390 158 Z" fill="url(#foxBody)" /><path d="M352 58 L296 106 L366 132 Z" fill="#7c2d12" /><path d="M52 160 C122 92 318 92 388 160 L220 352 Z" fill="url(#foxBody)" /><path d="M62 170 L140 182 L112 242 Z" fill="#fafafa" opacity="0.9" /><path d="M378 170 L300 182 L328 242 Z" fill="#fafafa" opacity="0.9" /><path d="M220 352 L152 252 Q220 216 288 252 Z" fill="#fafafa" /><circle cx="152" cy="204" r="14" fill="#18181b" /><circle cx="288" cy="204" r="14" fill="#18181b" /><circle cx="156" cy="199" r="4" fill="#fafafa" /><circle cx="292" cy="199" r="4" fill="#fafafa" /><path d="M220 322 L196 292 Q220 280 244 292 Z" fill="#18181b" />
    </svg>
  );
}""",
    "src/components/Spinner.tsx": r"""interface SpinnerProps { className?: string; label?: string; }
export default function Spinner({ className = '', label }: SpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-4 py-16 ${className}`}>
      <div className="relative h-14 w-14" role="status" aria-label="Загрузка">
        <span className="absolute inset-0 animate-ping rounded-full border-2 border-amber-500/40" />
        <span className="absolute inset-2 animate-ping rounded-full border-2 border-amber-500/60 [animation-delay:150ms]" />
        <span className="absolute inset-4 animate-ping rounded-full border-2 border-amber-500/80 [animation-delay:300ms]" />
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500" />
      </div>
      {label && <p className="text-sm text-zinc-400">{label}</p>}
    </div>
  );
}""",
    "src/components/ReportModal.tsx": r"""import { useState, type FormEvent } from 'react';
import { ApiError, api } from '../api';
interface ReportModalProps { petId: number; petName: string; onClose: () => void; }
export default function ReportModal({ petId, petName, onClose }: ReportModalProps) {
  const [reason, setReason] = useState(''); const [error, setError] = useState<string | null>(null); const [sending, setSending] = useState(false); const [done, setDone] = useState(false);
  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); if (!reason.trim()) { setError('Укажите причину'); return; }
    setSending(true); setError(null);
    try { await api.reportPet(petId, reason.trim()); setDone(true); setTimeout(onClose, 1200); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Ошибка'); }
    finally { setSending(false); }
  }
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#1C212B] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-xl font-bold text-white">Пожаловаться на «{petName}»</h3>
        <p className="mt-1 text-sm text-zinc-400">Расскажите, что не так с объявлением. Модераторы проверят его.</p>
        {done ? <div className="alert-success mt-4">Жалоба отправлена. Спасибо!</div> : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && <div className="alert-error">{error}</div>}
            <textarea className="input min-h-[96px] resize-y" placeholder="Например: это не мой питомец..." value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
            <div className="flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={onClose}>Отмена</button><button type="submit" className="btn-primary" disabled={sending}>{sending ? 'Отправка...' : 'Отправить'}</button></div>
          </form>
        )}
      </div>
    </div>
  );
}""",
    "src/components/PetCard.tsx": r"""import { useState } from 'react';
import { formatDateTime, speciesLabel } from '../lib/species';
import type { Pet } from '../types';
import ReportModal from './ReportModal';
interface PetCardProps { pet: Pet; }
function statusBadge(status: Pet['status']) {
  if (status === 'found') return <span className="rounded-full border border-green-500/40 bg-green-500/15 px-3 py-1 text-xs font-bold text-green-400">Найден</span>;
  return <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-400">Ищут</span>;
}
export default function PetCard({ pet }: PetCardProps) {
  const [showContact, setShowContact] = useState(false); const [reportOpen, setReportOpen] = useState(false);
  return (
    <article className="group tilt-card flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#1C212B] transition-all duration-300 hover:border-amber-500/60 hover:shadow-fox">
      <div className="relative aspect-video overflow-hidden bg-zinc-800">
        {pet.photo_url ? <img src={pet.photo_url} alt={pet.name} loading="lazy" className="h-full w-full object-cover transition-all duration-300 group-hover:scale-105" /> : <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C212B] to-[#12151C]"><svg viewBox="0 0 24 24" className="h-14 w-14 text-zinc-700" fill="currentColor"><path d="M12 21c-1.5 0-2.7-.9-3.4-2.1-.4.1-.9.1-1.3.1-2.2 0-4-1.6-4-3.7 0-1.1.5-2.1 1.3-2.8C4.2 11.6 4 10.8 4 10c0-2.2 1.6-4 3.9-4 .5-1.2 1.7-2 3.1-2s2.6.8 3.1 2c2.3 0 3.9 1.8 3.9 4 0 .8-.2 1.6-.6 2.5.8.7 1.3 1.7 1.3 2.8 0 2.1-1.8 3.7-4 3.7-.4 0-.9 0-1.3-.1C14.7 20.1 13.5 21 12 21z" /></svg></div>}
        <div className="absolute left-3 top-3">{statusBadge(pet.status)}</div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2"><h3 className="text-lg font-bold text-white transition-colors duration-300 group-hover:text-amber-400">{pet.name}</h3><span className="rounded-full bg-zinc-700/40 px-3 py-1 text-xs font-semibold text-zinc-200">{speciesLabel(pet.species)}</span></div>
        <p className="flex items-center gap-1.5 text-sm text-zinc-300"><svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-amber-500" fill="currentColor"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>{pet.street}</p>
        {pet.comment && <p className="line-clamp-2 text-sm text-zinc-300">{pet.comment}</p>}
        <p className="mt-auto pt-2 text-xs text-zinc-400">{formatDateTime(pet.created_at)}</p>
        <div className="mt-3 flex gap-2"><button type="button" onClick={() => setShowContact((v) => !v)} className="btn-primary flex-1 px-3 py-2 text-sm">{showContact ? 'Скрыть' : 'Связаться'}</button><button type="button" onClick={() => setReportOpen(true)} className="btn-ghost px-3 py-2 text-sm" title="Пожаловаться">Пожаловаться</button></div>
        {showContact && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm"><p className="font-semibold text-amber-400">Контакты:</p><p className="text-zinc-200">{pet.contact_phone ? `Тел: ${pet.contact_phone}` : 'Телефон не указан'}</p></div>}
      </div>
      {reportOpen && <ReportModal petId={pet.id} petName={pet.name} onClose={() => setReportOpen(false)} />}
    </article>
  );
}""",
    "src/components/FirstAidModal.tsx": r"""import { type ReactNode } from 'react';
interface FirstAidModalProps { onClose: () => void; }
interface Scenario { title: string; icon: ReactNode; tips: string[]; }
const SCENARIOS: Scenario[] = [
  { title: 'Питомец напуган', icon: (<svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.2-2.6 5.6-.9.9-1.4 1.9-1.4 3.1V19a3 3 0 0 1-6 0v-1.3c0-1.2-.5-2.2-1.4-3.1C6.2 13.2 5 11.4 5 9a7 7 0 0 1 7-7zm-2 8.5A1.5 1.5 0 1 0 8.5 9 1.5 1.5 0 0 0 10 10.5zm5.5 0A1.5 1.5 0 1 0 14 9a1.5 1.5 0 0 0 1.5 1.5z" /></svg>), tips: ['Двигайтесь медленно и спокойно, не делайте резких движений', 'Присядьте на корточки боком, не смотрите животному прямо в глаза', 'Поговорите тихим мягким голосом, предложите лакомство', 'Не хватайте питомца руками резко: дайте ему подойти самому'] },
  { title: 'Травма / кровотечение', icon: (<svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.4 9.4 8 10 4.6-.6 8-5 8-10V6l-8-4zm-1 7h2v3h3v2h-3v3h-2v-3H8v-2h3V9z" /></svg>), tips: ['Остановите кровь давящей повязкой из чистой ткани', 'Не вынимайте застрявшие предметы: зафиксируйте их вокруг', 'Ограничьте подвижность животного, заверните в плед', 'Как можно скорее доставьте к ветеринару'] },
  { title: 'Переохлаждение', icon: (<svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M22 11h-4.2l3-3-1.4-1.4-4.4 4.4h-2.6V8.4l4.4-4.4L15.4 2.6l-3 3V1h-2v4.6l-3-3L6 4l4.4 4.4v2.6H7.8L3.4 6.6 2 8l3 3H1v2h4l-3 3 1.4 1.4 4.4-4.4h2.6v2.6L8 20l1.4 1.4 3-3V23h2v-4.6l3 3L18.6 20l-4.4-4.4v-2.6h2.6l4.4 4.4L22.6 16l-3-3H22v-2z" /></svg>), tips: ['Заверните питомца в тёплый плед или одежду', 'Согревайте постепенно: тепло тела и грелки, но не горячая вода', 'Предложите тёплое (не горячее) питьё, если питомец в сознании', 'Не растирайте конечности: это ухудшает состояние'] },
  { title: 'Отравление', icon: (<svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-3 7a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 9 9zm6 0a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 15 9zm-5.3 8.5L8.5 15.8A5.5 5.5 0 0 1 12 14.5a5.5 5.5 0 0 1 3.5 1.3l-1.2 1.7A3.5 3.5 0 0 0 12 16.5a3.5 3.5 0 0 0-2.3 1z" /></svg>), tips: ['Не вызывайте рвоту без указания ветеринарного врача', 'Сохраните упаковку или образец вещества: это поможет врачу', 'Дайте выпить немного воды, если питомец может глотать', 'Немедленно езжайте в ближайшую ветклинику'] },
];
export default function FirstAidModal({ onClose }: FirstAidModalProps) {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#1C212B] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div><h3 className="text-xl font-bold text-white">Первая помощь питомцу</h3><p className="mt-1 text-sm text-zinc-400">Краткая памятка для самых частых ситуаций. Она не заменяет ветеринара.</p></div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 transition-colors duration-300 hover:bg-white/5 hover:text-white" aria-label="Закрыть"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z" /></svg></button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {SCENARIOS.map((s) => (
            <div key={s.title} className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-rose-500/40">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">{s.icon}</span><h4 className="font-bold text-white">{s.title}</h4></div>
              <ul className="mt-3 space-y-1.5">{s.tips.map((tip) => <li key={tip} className="flex gap-2 text-sm text-zinc-300"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />{tip}</li>)}</ul>
            </div>
          ))}
        </div>
        <a href="https://www.google.com/maps/search/?api=1&query=ветклиника" target="_blank" rel="noreferrer" className="btn-primary mt-6 w-full">Найти ближайшую ветклинику</a>
      </div>
    </div>
  );
}""",
    "src/components/Navbar.tsx": r"""import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { enablePushNotifications } from '../push';
import FirstAidModal from './FirstAidModal';
import FoxLogo from './FoxLogo';
export default function Navbar() {
  const { token, user, logout } = useAuth(); const navigate = useNavigate();
  const [pushState, setPushState] = useState<string | null>(null); const [firstAidOpen, setFirstAidOpen] = useState(false);
  useEffect(() => {
    const openFirstAid = () => setFirstAidOpen(true);
    window.addEventListener('open-first-aid', openFirstAid);
    return () => window.removeEventListener('open-first-aid', openFirstAid);
  }, []);
  async function handleEnablePush() { setPushState(null); try { setPushState(await enablePushNotifications()); } catch (err) { setPushState(err instanceof Error ? err.message : 'Ошибка'); } }
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-[#12151C]/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 transition-opacity duration-300 hover:opacity-80"><FoxLogo className="h-9 w-9" /><span className="text-lg font-extrabold tracking-tight text-white">Питомец <span className="text-amber-500">рядом</span></span></Link>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link to="/" className="hidden text-sm font-semibold text-zinc-300 transition-colors duration-300 hover:text-amber-400 sm:block">Объявления</Link>
          <button type="button" onClick={() => setFirstAidOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-300 transition-all duration-300 hover:-translate-y-0.5 hover:border-rose-400/50 hover:bg-rose-500/20" title="Памятка первой помощи">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M9 3h6a1 1 0 0 1 1 1v2h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3V4a1 1 0 0 1 1-1zm1 3h4V5h-4v1zm1 5v2H9v2h2v2h2v-2h2v-2h-2v-2h-2z" /></svg>
            <span className="hidden sm:inline">Первая помощь</span>
          </button>
          {token && <Link to="/create" className="rounded-xl px-3 py-2 text-sm font-semibold text-zinc-300 transition-colors duration-300 hover:text-amber-400">Создать</Link>}
          {token && <button type="button" onClick={handleEnablePush} className="hidden rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition-all duration-300 hover:border-amber-500 hover:text-amber-400 sm:block" title="Включить push">🔔 Уведомления</button>}
          {token ? (
            <div className="flex items-center gap-2"><span className="hidden max-w-[160px] truncate text-sm text-zinc-400 md:block">{user?.email}</span><button type="button" onClick={() => { logout(); navigate('/'); }} className="btn-ghost px-4 py-2 text-sm">Выйти</button></div>
          ) : <Link to="/login" className="btn-primary px-4 py-2 text-sm">Войти</Link>}
        </nav>
      </div>
      {pushState && <div className="mx-auto max-w-7xl px-4 pb-2 sm:px-6"><p className={`text-xs ${pushState.includes('включены') ? 'text-green-400' : 'text-red-400'}`}>{pushState}</p></div>}
      {firstAidOpen && <FirstAidModal onClose={() => setFirstAidOpen(false)} />}
    </header>
  );
}""",
    "src/pages/Home.tsx": r"""import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, api } from '../api';
import HeroFox from '../components/HeroFox';
import PetCard from '../components/PetCard';
import { enablePushNotifications } from '../push';
import { speciesLabel, TIME_FILTERS } from '../lib/species';
import type { Pet } from '../types';
type TimeFilterValue = (typeof TIME_FILTERS)[number]['value'];
type StatusFilter = 'all' | 'lost' | 'found';
type FeedMode = 'list' | 'map';
const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [{ value: 'all', label: 'Все' }, { value: 'lost', label: 'Пропал' }, { value: 'found', label: 'Найден' }];
const FALLBACK_SPECIES = ['dog', 'cat', 'fox'];
function PetCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#1C212B]">
      <div className="aspect-video animate-pulse bg-[#232936]" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-[#232936]" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-[#232936]" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-[#232936]" />
        <div className="flex gap-2 pt-2"><div className="h-9 flex-1 animate-pulse rounded-xl bg-[#232936]" /><div className="h-9 w-24 animate-pulse rounded-xl bg-[#232936]" /></div>
      </div>
    </div>
  );
}
export default function Home() {
  const [speciesList, setSpeciesList] = useState<string[]>([]); const [activeSpecies, setActiveSpecies] = useState<string | null>(null); const [timeFilter, setTimeFilter] = useState<TimeFilterValue>('all'); const [statusFilter, setStatusFilter] = useState<StatusFilter>('all'); const [search, setSearch] = useState(''); const [feedMode, setFeedMode] = useState<FeedMode>('list'); const [pets, setPets] = useState<Pet[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null); const [radarLoading, setRadarLoading] = useState(false); const [radarMessage, setRadarMessage] = useState<string | null>(null); const [radarOk, setRadarOk] = useState(false);
  useEffect(() => { let cancelled = false; api.getSpecies().then((list) => { if (!cancelled && list.length > 0) setSpeciesList(list); }).catch(() => { if (!cancelled) setSpeciesList(FALLBACK_SPECIES); }); return () => { cancelled = true; }; }, []);
  const loadPets = useCallback(async () => {
    setLoading(true); setError(null);
    try { const data = await api.getPets({ species: activeSpecies ?? undefined, time_filter: timeFilter === 'all' ? undefined : timeFilter, status: statusFilter === 'all' ? undefined : statusFilter }); setPets(data); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось загрузить'); }
    finally { setLoading(false); }
  }, [activeSpecies, timeFilter, statusFilter]);
  useEffect(() => { void loadPets(); }, [loadPets]);
  const visiblePets = useMemo(() => { const q = search.trim().toLowerCase(); if (!q) return pets; return pets.filter((p) => [p.name, p.street, p.comment ?? ''].some((field) => field.toLowerCase().includes(q))); }, [pets, search]);
  async function handleRadar() { setRadarLoading(true); setRadarMessage(null); try { setRadarMessage(await enablePushNotifications()); setRadarOk(true); } catch (err) { setRadarMessage(err instanceof Error ? err.message : 'Ошибка'); setRadarOk(false); } finally { setRadarLoading(false); } }
  return (
    <main>
      <section className="relative overflow-hidden border-b border-zinc-800/60">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 md:py-10">
          <div className="animate-fade-up min-w-0 flex-1">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">Потерялся питомец?<br /><span className="bg-gradient-to-r from-amber-400 to-orange-600 bg-clip-text text-transparent">Мы поможем найти.</span></h1>
            <p className="mt-2 max-w-xl text-base text-zinc-300">Народные объявления о пропавших и найденных животных. Лисичка уже бежит по карте на поиски вашего друга.</p>
            <div className="mt-5 flex flex-wrap gap-3"><Link to="/create" className="btn-primary">Создать объявление</Link><Link to="/create" className="btn-ghost">Я нашёл питомца</Link></div>
          </div>
          <div className="relative hidden shrink-0 self-center md:block"><div className="absolute inset-0 scale-125 rounded-full bg-amber-500/10 blur-3xl" /><HeroFox className="relative w-48 animate-float-3d lg:w-56" /></div>
        </div>
      </section>
      <section id="pets" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="glass animate-fade-up mt-6 rounded-2xl p-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-4">
              <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Вид животного</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setActiveSpecies(null)} className={`pill ${activeSpecies === null ? 'pill-active' : 'pill-idle'}`}>Все</button>{speciesList.map((sp) => <button key={sp} type="button" onClick={() => setActiveSpecies(sp)} className={`pill ${activeSpecies === sp ? 'pill-active' : 'pill-idle'}`}>{speciesLabel(sp)}</button>)}</div></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Статус</p><div className="flex flex-wrap gap-2">{STATUS_FILTERS.map((sf) => <button key={sf.value} type="button" onClick={() => setStatusFilter(sf.value)} className={`pill ${statusFilter === sf.value ? 'pill-active' : 'pill-idle'}`}>{sf.label}</button>)}</div></div>
                <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Время публикации</p><div className="flex flex-wrap gap-2">{TIME_FILTERS.map((tf) => <button key={tf.value} type="button" onClick={() => setTimeFilter(tf.value)} className={`pill ${timeFilter === tf.value ? 'pill-active' : 'pill-idle'}`}>{tf.label}</button>)}</div></div>
              </div>
              <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Специальные приметы</p><div className="relative max-w-md"><svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" fill="currentColor"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z" /></svg><input type="search" className="input pl-10" placeholder="рыжий, ошейник..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
            </div>
            <div className="shrink-0 lg:pl-6"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">Отображение</p><div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">{(['list', 'map'] as FeedMode[]).map((mode) => <button key={mode} type="button" onClick={() => setFeedMode(mode)} aria-pressed={feedMode === mode} className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all duration-300 ${feedMode === mode ? 'bg-gradient-to-b from-amber-500 to-orange-600 text-white shadow-fox-soft' : 'text-zinc-300 hover:text-white'}`}>{mode === 'list' ? 'Лента' : 'На карте'}</button>)}</div></div>
          </div>
        </div>
        <div className="animate-fade-up mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#1C212B] p-5 sm:flex-row sm:items-center [animation-delay:80ms]">
          <div className="flex items-center gap-4"><span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-400"><span className="radar-ring absolute inset-0 rounded-full border border-amber-500/50" /><svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm7-5v-5a7 7 0 0 0-5.5-6.8V4a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 12v5l-2 2v1h18v-1l-2-2z" /></svg></span><p className="text-sm text-zinc-200">Гуляете с собакой в этом районе? <span className="text-zinc-400">Подключите уведомления.</span></p></div>
          <button type="button" onClick={handleRadar} disabled={radarLoading} className="btn-primary shrink-0 px-4 py-2 text-sm">{radarLoading ? 'Подключаем...' : 'Включить радар'}</button>
        </div>
        {radarMessage && <p className={`mt-2 text-xs ${radarOk ? 'text-green-400' : 'text-red-400'}`}>{radarMessage}</p>}
        <div className="animate-fade-up mt-8 [animation-delay:150ms]">
          {feedMode === 'map' ? (<div className="fox-map-cursor flex min-h-[320px] items-center justify-center rounded-2xl border border-zinc-800 bg-[#1C212B] p-8 text-center"><div><p className="text-lg font-semibold text-zinc-200">Карта района</p><p className="mt-1 max-w-md text-sm text-zinc-400">Здесь объявления лягут на карту. Пока переключитесь обратно на «Ленту».</p></div></div>) : loading ? (<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <PetCardSkeleton key={i} />)}</div>) : error ? (<div className="alert-error">{error}</div>) : visiblePets.length === 0 ? (<div className="rounded-2xl border border-dashed border-zinc-800 p-16 text-center"><p className="text-lg font-semibold text-zinc-300">Объявлений не нашлось</p><p className="mt-1 text-sm text-zinc-500">Попробуйте изменить фильтры.</p></div>) : (<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{visiblePets.map((pet) => <PetCard key={pet.id} pet={pet} />)}</div>)}
        </div>
      </section>
    </main>
  );
}""",
    "src/pages/CreatePet.tsx": r"""import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate } from 'react-router-dom';
import { ApiError, api } from '../api';
import Spinner from '../components/Spinner';
import { useAuth } from '../auth/AuthContext';
import { speciesLabel } from '../lib/species';
const DEFAULT_CENTER: [number, number] = [55.751244, 37.618423];
const foxTailIcon = L.divIcon({ className: 'fox-marker', html: `<svg width="44" height="56" viewBox="0 0 44 56" xmlns="http://www.w3.org/2000/svg"><path d="M22 54 C10 47 7 34 11 22 C13 15 19 9 27 7 C33 5 38 8 38 14 C38 26 34 40 26 51 Z" fill="#f97316" stroke="#18181b" stroke-width="1.5"/><path d="M22 54 C19 51 17 47 16 43 L23 49 Z" fill="#fafafa"/><circle cx="22" cy="53" r="2.5" fill="#fafafa"/></svg>`, iconSize: [44, 56], iconAnchor: [22, 54] });
function MapClickCatcher({ onPick }: { onPick: (lat: number, lng: number) => void }) { useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) }); return null; }
export default function CreatePet() {
  const navigate = useNavigate(); const { user } = useAuth();
  const [name, setName] = useState(''); const [speciesList, setSpeciesList] = useState<string[]>([]); const [species, setSpecies] = useState(''); const [street, setStreet] = useState(''); const [comment, setComment] = useState(''); const [latitude, setLatitude] = useState(''); const [longitude, setLongitude] = useState(''); const [contactEmail, setContactEmail] = useState(user?.email ?? ''); const [contactPhone, setContactPhone] = useState(''); const [photo, setPhoto] = useState<File | null>(null); const [photoPreview, setPhotoPreview] = useState<string | null>(null); const [sending, setSending] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => { let cancelled = false; api.getSpecies().then((list) => { if (!cancelled) setSpeciesList(list); }).catch(() => undefined); return () => { cancelled = true; }; }, []);
  function handlePick(lat: number, lng: number) { setLatitude(lat.toFixed(6)); setLongitude(lng.toFixed(6)); }
  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) { const file = e.target.files?.[0] ?? null; setPhoto(file); if (photoPreview) URL.revokeObjectURL(photoPreview); setPhotoPreview(file ? URL.createObjectURL(file) : null); }
  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); setError(null); const lat = Number.parseFloat(latitude); const lng = Number.parseFloat(longitude);
    if (!name.trim() || !species || !street.trim()) { setError('Заполните кличку, вид и улицу'); return; }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) { setError('Кликните по карте'); return; }
    setSending(true);
    try { await api.createPet({ name: name.trim(), species, street: street.trim(), comment: comment.trim() || undefined, latitude: lat, longitude: lng, contact_email: contactEmail.trim() || undefined, contact_phone: contactPhone.trim() || undefined, photo }); navigate('/', { state: { created: true } }); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Ошибка'); setSending(false); }
  }
  if (sending) return <Spinner label="Хвост лисы уже указывает на карту..." />;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-white">Новое <span className="text-amber-500">объявление</span></h1>
      <p className="mt-2 text-zinc-400">Заполните форму и кликните по карте: хвост лисы укажет место.</p>
      {error && <div className="alert-error mt-6">{error}</div>}
      <form onSubmit={handleSubmit} className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-[#1C212B]/80 p-6">
          <div><label className="label" htmlFor="pet-name">Кличка *</label><input id="pet-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Рыжик" /></div>
          <div><label className="label" htmlFor="pet-species">Вид *</label><select id="pet-species" className="input" value={species} onChange={(e) => setSpecies(e.target.value)}><option value="">Выберите вид</option>{speciesList.map((sp) => <option key={sp} value={sp}>{speciesLabel(sp)}</option>)}</select></div>
          <div><label className="label" htmlFor="pet-street">Улица / район *</label><input id="pet-street" className="input" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="ул. Лесная" /></div>
          <div className="grid grid-cols-2 gap-4"><div><label className="label" htmlFor="pet-lat">Широта</label><input id="pet-lat" className="input" type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="55.75" /></div><div><label className="label" htmlFor="pet-lng">Долгота</label><input id="pet-lng" className="input" type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="37.62" /></div></div>
          <div><label className="label" htmlFor="pet-comment">Комментарий</label><textarea id="pet-comment" className="input min-h-[80px] resize-y" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Приметы..." /></div>
          <div className="grid grid-cols-2 gap-4"><div><label className="label" htmlFor="pet-phone">Телефон</label><input id="pet-phone" className="input" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+7..." /></div><div><label className="label" htmlFor="pet-email">Email</label><input id="pet-email" className="input" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="you@mail.com" /></div></div>
          <div><label className="label" htmlFor="pet-photo">Фото питомца</label><input id="pet-photo" type="file" accept="image/*" onChange={handlePhotoChange} className="block w-full cursor-pointer rounded-xl border border-dashed border-zinc-700 bg-[#161A23] px-4 py-3 text-sm text-zinc-400 transition-all duration-300 file:mr-4 file:rounded-lg file:border-0 file:bg-orange-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:border-amber-500 file:hover:bg-amber-500" />{photoPreview && <img src={photoPreview} alt="Предпросмотр" className="mt-3 h-40 w-full rounded-xl border border-zinc-800 object-cover" />}</div>
          <button type="submit" className="btn-primary w-full">Опубликовать</button>
        </div>
        <div className="fox-map-cursor overflow-hidden rounded-2xl border border-zinc-800"><MapContainer center={DEFAULT_CENTER} zoom={10} className="h-full min-h-[480px] w-full" scrollWheelZoom><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><MapClickCatcher onPick={handlePick} />{latitude && longitude && <Marker position={[Number.parseFloat(latitude), Number.parseFloat(longitude)]} icon={foxTailIcon} />}</MapContainer></div>
      </form>
    </main>
  );
}""",
    "src/pages/Login.tsx": r"""import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api';
import { useAuth } from '../auth/AuthContext';
import FoxLogo from '../components/FoxLogo';
type Mode = 'login' | 'register';
export default function Login() {
  const navigate = useNavigate(); const { login, register } = useAuth(); const [mode, setMode] = useState<Mode>('login'); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState<string | null>(null); const [loading, setLoading] = useState(false);
  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); setError(null); if (!email.trim() || !password) { setError('Введите email и пароль'); return; }
    setLoading(true);
    try { if (mode === 'login') await login(email.trim(), password); else await register(email.trim(), password); navigate('/'); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Ошибка'); }
    finally { setLoading(false); }
  }
  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-4 py-16">
      <FoxLogo className="h-20 w-20 drop-shadow-[0_10px_30px_rgba(249,115,22,0.4)]" />
      <h1 className="mt-4 text-3xl font-extrabold text-white">{mode === 'login' ? 'С возвращением' : 'Присоединяйтесь'}</h1>
      <div className="mt-6 flex w-full rounded-xl border border-zinc-800 bg-[#1C212B] p-1">{(['login', 'register'] as const).map((m) => <button key={m} type="button" onClick={() => { setMode(m); setError(null); }} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-300 ${mode === m ? 'bg-gradient-to-b from-amber-500 to-orange-600 text-white shadow-fox-soft' : 'text-zinc-400 hover:text-amber-400'}`}>{m === 'login' ? 'Вход' : 'Регистрация'}</button>)}</div>
      <form onSubmit={handleSubmit} className="mt-6 w-full space-y-4">
        {error && <div className="alert-error">{error}</div>}
        <div><label className="label" htmlFor="auth-email">Email</label><input id="auth-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@mail.com" /></div>
        <div><label className="label" htmlFor="auth-password">Пароль</label><input id="auth-password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
        <button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? 'Подождите...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}</button>
      </form>
    </main>
  );
}""",
    "src/App.tsx": r"""import { BrowserRouter, Navigate, Route, Routes, type ReactNode } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import Navbar from './components/Navbar';
import CreatePet from './pages/CreatePet';
import Home from './pages/Home';
import Login from './pages/Login';
function RequireAuth({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
function Footer() {
  return (
    <footer className="border-t border-zinc-800/60">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-zinc-400 sm:flex-row sm:px-6">
        <p>Питомец рядом — учебный проект</p>
        <button type="button" onClick={() => window.dispatchEvent(new Event('open-first-aid'))} className="font-semibold text-zinc-300 transition-colors duration-300 hover:text-rose-300">Памятка первой помощи</button>
      </div>
    </footer>
  );
}
export default function App() {
  return (
    <AuthProvider><BrowserRouter><div className="min-h-screen bg-[#12151C] font-sans text-zinc-100"><Navbar /><Routes><Route path="/" element={<Home />} /><Route path="/login" element={<Login />} /><Route path="/create" element={<RequireAuth><CreatePet /></RequireAuth>} /><Route path="*" element={<Navigate to="/" replace />} /></Routes><Footer /></div></BrowserRouter></AuthProvider>
  );
}""",
    "src/main.tsx": r"""import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<React.StrictMode><App /></React.StrictMode>);""",
}

for filepath, content in files.items():
    dirname = os.path.dirname(filepath)
    if dirname:
        os.makedirs(dirname, exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content.strip())

print("🎉 Все файлы обновлены до финальной версии с Первой Помощью и Скелетонами!")

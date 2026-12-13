import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, api } from '../api';
import { useAuth } from '../auth/AuthContext';
import LocationPointsEditor from '../components/LocationPointsEditor';
import { useI18n } from '../lib/I18nProvider';
import { LOCALES, LOCALE_NAMES, type Locale } from '../lib/i18n';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import type { UserLocation } from '../types';

const SAVED_LOCATIONS_KEY = 'user_saved_locations';

function normalizeLocationList(list: unknown): UserLocation[] {
  if (!Array.isArray(list)) return [];
  return list.map((p) => ({
    latitude: Number(p.latitude ?? p.lat),
    longitude: Number(p.longitude ?? p.lng),
  }));
}

function readSavedLocations(): UserLocation[] {
  try {
    const raw = localStorage.getItem(SAVED_LOCATIONS_KEY);
    return raw ? normalizeLocationList(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export default function Settings() {
  const { token, user, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const navigate = useNavigate();

  const [theme, setThemeState] = useState<Theme>(() => getTheme());
  const [points, setPoints] = useState<UserLocation[]>(readSavedLocations);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api.getUserLocations()
      .then((res) => {
        if (cancelled) return;
        const list = normalizeLocationList(res);
        setPoints(list);
        try {
          localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(list));
        } catch {
          /* storage unavailable */
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(timer);
  }, [saved]);

  function switchTheme(next: Theme) {
    setTheme(next);
    setThemeState(next);
  }

  async function saveLocations() {
    setSaving(true);
    setError(null);
    try {
      await api.updateUserLocations(points);
      try {
        localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(points));
      } catch {
        /* storage unavailable */
      }
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-white">{t('settings.title')}</h1>

      {token && user && (
        <section className="mt-8 rounded-2xl border border-zinc-800 bg-[#1C212B] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('settings.account')}</p>
          <p className="mt-2 break-all text-zinc-200">{user.email}</p>
        </section>
      )}

      <section className="mt-6 rounded-2xl border border-zinc-800 bg-[#1C212B] p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('settings.theme')}</p>
        <div className="mt-3 flex gap-2">
          {(['dark', 'light'] as const).map((th) => (
            <button
              key={th}
              type="button"
              onClick={() => switchTheme(th)}
              className={`pill ${theme === th ? 'pill-active' : 'pill-idle'}`}
            >
              {th === 'dark' ? t('settings.themeDark') : t('settings.themeLight')}
            </button>
          ))}
        </div>
      </section>

      {token && (
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-[#1C212B] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('settings.places')}</p>
          <p className="mt-1 text-sm text-zinc-400">{t('settings.placesHint')}</p>
          <div className="mt-4">
            <LocationPointsEditor key="settings-map" points={points} onChange={setPoints} />
          </div>
          {error && <div className="alert-error mt-4">{error}</div>}
          <div className="mt-4 flex items-center gap-3">
            <button type="button" className="btn-primary" disabled={saving} onClick={() => void saveLocations()}>
              {saving ? t('auth.waiting') : t('settings.save')}
            </button>
            {saved && <span className="text-sm font-semibold text-green-400">{t('settings.saved')}</span>}
          </div>
        </section>
      )}

      <div className="mt-10 space-y-3">
        <div className="rounded-2xl border border-zinc-800 bg-[#1C212B] p-5">
          <label className="label" htmlFor="settings-locale">{t('settings.locale')}</label>
          <select
            id="settings-locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            className="input"
          >
            {LOCALES.map((l) => <option key={l} value={l}>{LOCALE_NAMES[l]}</option>)}
          </select>
        </div>
        {token && (
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-3 font-semibold text-red-300 transition-colors duration-300 hover:bg-red-500/20"
          >
            {t('settings.logout')}
          </button>
        )}
      </div>
    </main>
  );
}

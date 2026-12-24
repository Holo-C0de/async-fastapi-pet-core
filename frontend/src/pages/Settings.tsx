import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ApiError, api } from '../api';
import { useAuth } from '../auth/AuthContext';
import LocationPointsEditor from '../components/LocationPointsEditor';
import { useI18n } from '../lib/I18nProvider';
import { useTheme } from '../lib/ThemeContext';
import { THEMES, type Theme } from '../lib/theme';
import { LOCALES, LOCALE_NAMES, type Locale, type TranslationKey } from '../lib/i18n';
import {
  disablePushNotifications,
  enableDynamicPushNotifications,
  enablePushNotifications,
  startDynamicPushTracking,
  stopDynamicPushTracking,
} from '../push';
import type { UserLocation } from '../types';

const SAVED_LOCATIONS_KEY = 'user_saved_locations';
const PUSH_ENABLED_KEY = 'push_alerts_enabled';
const PUSH_SOURCE_KEY = 'push_alert_source';
const PUSH_POINTS_KEY = 'push_alert_points';

function readPushFlag(): boolean {
  try {
    return localStorage.getItem(PUSH_ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

function readPushPoints(): UserLocation[] {
  try {
    const raw = localStorage.getItem(PUSH_POINTS_KEY);
    if (!raw) return [];
    return normalizeLocationList(JSON.parse(raw));
  } catch {
    return [];
  }
}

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
  const { theme, setTheme } = useTheme();

  const THEME_LABELS: Record<Theme, Parameters<typeof t>[0]> = {
    winter: 'settings.themeWinter',
    dark: 'settings.themeDark',
    light: 'settings.themeLight',
    'dark-ny': 'settings.themeDarkNy',
    'light-ny': 'settings.themeLightNy',
  };
  const navigate = useNavigate();
  const location = useLocation();

  const [points, setPoints] = useState<UserLocation[]>(readSavedLocations);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pushEnabled, setPushEnabled] = useState(readPushFlag);
  const [pushSource, setPushSource] = useState<'auto' | 'point' | 'dynamic'>(() => {
    const stored = localStorage.getItem(PUSH_SOURCE_KEY);
    return stored === 'point' || stored === 'dynamic' ? stored : 'auto';
  });
  const [pushPoints, setPushPoints] = useState<UserLocation[]>(readPushPoints);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [pushOk, setPushOk] = useState(false);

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
    if (location.hash !== '#notifications') return;
    document.getElementById('notifications')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(timer);
  }, [saved]);

  // Динамический режим продолжается после перезагрузки страницы,
  // пока включён радар и выбран этот источник.
  useEffect(() => {
    if (pushEnabled && pushSource === 'dynamic') {
      startDynamicPushTracking().catch(() => undefined);
    }
  }, [pushEnabled, pushSource]);

  async function activatePush(source: 'auto' | 'point' | 'dynamic', selected: UserLocation[]) {
    setPushBusy(true);
    setPushMessage(null);
    try {
      if (source === 'point') {
        if (selected.length === 0) throw new Error('notifications.noPoints');
        await enablePushNotifications(
          undefined,
          selected.map((point) => ({ latitude: point.latitude, longitude: point.longitude })),
        );
      } else if (source === 'dynamic') {
        await enableDynamicPushNotifications();
      } else {
        await enablePushNotifications();
      }
      setPushMessage(t('push.enabled' as TranslationKey));
      setPushOk(true);
    } catch (err) {
      setPushEnabled(false);
      try {
        localStorage.setItem(PUSH_ENABLED_KEY, '0');
      } catch {
        /* storage unavailable */
      }
      setPushMessage(t((err instanceof Error ? err.message : 'radar.error') as TranslationKey));
      setPushOk(false);
    } finally {
      setPushBusy(false);
    }
  }

  async function handlePushToggle(next: boolean) {
    setPushEnabled(next);
    try {
      localStorage.setItem(PUSH_ENABLED_KEY, next ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
    if (!next) {
      setPushBusy(true);
      setPushMessage(null);
      try {
        await disablePushNotifications();
        setPushMessage(t('push.disabled' as TranslationKey));
        setPushOk(true);
      } catch (err) {
        setPushEnabled(true);
        try {
          localStorage.setItem(PUSH_ENABLED_KEY, '1');
        } catch {
          /* storage unavailable */
        }
        setPushMessage(t((err instanceof Error ? err.message : 'radar.error') as TranslationKey));
        setPushOk(false);
      } finally {
        setPushBusy(false);
      }
      return;
    }
    await activatePush(pushSource, pushPoints);
  }

  function handlePushSource(next: 'auto' | 'point' | 'dynamic') {
    if (next !== 'dynamic') stopDynamicPushTracking();
    setPushSource(next);
    try {
      localStorage.setItem(PUSH_SOURCE_KEY, next);
    } catch {
      /* storage unavailable */
    }
    if (pushEnabled) {
      if (next === 'point' && pushPoints.length === 0) return;
      void activatePush(next, pushPoints);
    }
  }

  async function handlePushPointToggle(p: UserLocation) {
    const exists = pushPoints.some((point) => point.latitude === p.latitude && point.longitude === p.longitude);
    const next = exists
      ? pushPoints.filter((point) => !(point.latitude === p.latitude && point.longitude === p.longitude))
      : [...pushPoints, { latitude: p.latitude, longitude: p.longitude }];
    setPushPoints(next);
    try {
      localStorage.setItem(PUSH_POINTS_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
    if (!pushEnabled) return;
    if (next.length === 0) {
      setPushBusy(true);
      setPushMessage(null);
      try {
        await disablePushNotifications();
        setPushEnabled(false);
        try {
          localStorage.setItem(PUSH_ENABLED_KEY, '0');
        } catch {
          /* storage unavailable */
        }
        setPushMessage(t('push.disabled' as TranslationKey));
        setPushOk(true);
      } catch (err) {
        setPushMessage(t((err instanceof Error ? err.message : 'radar.error') as TranslationKey));
        setPushOk(false);
      } finally {
        setPushBusy(false);
      }
      return;
    }
    await activatePush('point', next);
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

      <section id="notifications" className="mt-6 scroll-mt-6 rounded-2xl border border-zinc-800 bg-[#1C212B] p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('notifications.title')}</p>
        <button
          type="button"
          role="switch"
          aria-checked={pushEnabled}
          disabled={pushBusy}
          onClick={() => void handlePushToggle(!pushEnabled)}
          className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#161A23] px-4 py-3 text-left transition-colors hover:border-zinc-700"
        >
          <span className="text-sm text-zinc-200">{t('notifications.toggle')}</span>
          <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${pushEnabled ? 'bg-amber-500' : 'bg-zinc-700'}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${pushEnabled ? 'left-[22px]' : 'left-0.5'}`} />
          </span>
        </button>

        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#8E96A4]">{t('notifications.sourceTitle')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => handlePushSource('auto')} className={`pill ${pushSource === 'auto' ? 'pill-active' : 'pill-idle'}`}>
            {t('notifications.sourceAuto')}
          </button>
          <button type="button" onClick={() => handlePushSource('point')} className={`pill ${pushSource === 'point' ? 'pill-active' : 'pill-idle'}`}>
            {t('notifications.sourcePoints')}
          </button>
          <button type="button" onClick={() => handlePushSource('dynamic')} className={`pill ${pushSource === 'dynamic' ? 'pill-active' : 'pill-idle'}`}>
            {t('notifications.sourceDynamic')}
          </button>
        </div>

        {pushSource === 'dynamic' && (
          <>
            <p className="mt-2 text-xs text-zinc-500">{t('notifications.dynamicHint')}</p>
            <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              {t('notifications.platformNotice')}
            </p>
          </>
        )}

        {pushSource === 'point' && (
          points.length > 0 ? (
            <div className="mt-3 space-y-2">
              {points.map((p) => {
                const active = pushPoints.some((point) => point.latitude === p.latitude && point.longitude === p.longitude);
                return (
                  <button
                    key={`${p.latitude},${p.longitude}`}
                    type="button"
                    aria-pressed={active}
                    disabled={pushBusy}
                    onClick={() => void handlePushPointToggle(p)}
                    className={`flex w-full items-center gap-2 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${active ? 'border-amber-500/60 bg-amber-500/10 text-amber-300' : 'border-zinc-800 bg-[#161A23] text-zinc-200 hover:border-zinc-700'}`}
                  >
                    <span>{active ? '☑' : '☐'}</span>
                    <span className="truncate">{p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}</span>
                  </button>
                );
              })}
              <p className="text-xs text-zinc-500">{t('notifications.choosePoint')}</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">{t('notifications.noPoints')}</p>
          )
        )}

        {pushMessage && <p className={`mt-3 text-xs ${pushOk ? 'text-green-400' : 'text-red-400'}`}>{pushMessage}</p>}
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
        <div className="rounded-2xl border border-zinc-800 bg-[#1C212B] p-5">
          <label className="label">{t('settings.theme')}</label>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => setTheme(th)}
                className={`pill ${theme === th ? 'pill-active' : 'pill-idle'}`}
              >
                {t(THEME_LABELS[th])}
              </button>
            ))}
          </div>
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

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import LocationPointsEditor from '../components/LocationPointsEditor';
import SantaHatLogo from '../components/SantaHatLogo';
import HeroFox from '../components/HeroFox';
import { useTheme } from '../lib/ThemeContext';
import { useI18n } from '../lib/I18nProvider';
import type { UserLocation } from '../types';

export default function LocationSetup() {
  const { t } = useI18n();
  const { theme } = useTheme();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [points, setPoints] = useState<UserLocation[]>([]);
  const [saving, setSaving] = useState(false);

  async function finish() {
    if (points.length && token) {
      setSaving(true);
      try {
        await api.updateUserLocations(points);
      } catch {
        /* не блокируем вход из-за ошибки сохранения */
      } finally {
        setSaving(false);
      }
    }
    navigate('/');
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="flex flex-col items-center text-center">
        {theme === 'winter'
          ? <SantaHatLogo className="h-16 w-16 drop-shadow-[0_10px_30px_rgba(225,29,72,0.3)]" />
          : <HeroFox santa={theme === 'dark-ny' || theme === 'light-ny'} className="h-16 w-16 drop-shadow-[0_10px_30px_rgba(249,115,22,0.3)]" />}
        <h1 className="mt-4 text-3xl font-extrabold text-white">{t('setup.title')}</h1>
        <p className="mt-2 max-w-md text-sm text-zinc-300">{t('setup.subtitle')}</p>
      </div>

      <section className="mt-8 rounded-2xl border border-zinc-800 bg-[#1C212B] p-6">
        <LocationPointsEditor key="setup-map" points={points} onChange={setPoints} />
      </section>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={() => navigate('/')} className="btn-ghost flex-1">
          {t('setup.skip')}
        </button>
        <button type="button" onClick={() => void finish()} disabled={saving} className="btn-primary flex-1">
          {saving ? t('auth.waiting') : t('setup.done')}
        </button>
      </div>
    </main>
  );
}

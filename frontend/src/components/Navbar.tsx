import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../lib/I18nProvider';
import { type TranslationKey } from '../lib/i18n';
import { enablePushNotifications } from '../push';
import FirstAidModal from './FirstAidModal';
import SantaHatLogo from './SantaHatLogo';
import HeroFox from './HeroFox';
import { useTheme } from '../lib/ThemeContext';

interface PushState { ok: boolean; text: string }

export default function Navbar() {
  const { token } = useAuth();
  const { t } = useI18n();
  const { theme } = useTheme();

  const [pushState, setPushState] = useState<PushState | null>(null);
  const [firstAidOpen, setFirstAidOpen] = useState(false);
  const [firstAidMode, setFirstAidMode] = useState<'emergency' | 'stray'>('emergency');

  useEffect(() => {
    const openFirstAid = (e: Event) => {
      const customEvent = e as CustomEvent;
      setFirstAidMode(customEvent.detail?.mode || 'emergency');
      setFirstAidOpen(true);
    };
    window.addEventListener('open-first-aid', openFirstAid);
    return () => window.removeEventListener('open-first-aid', openFirstAid);
  }, []);

  async function handleEnablePush() {
    setPushState(null);
    try {
      const key = (await enablePushNotifications()) as TranslationKey;
      setPushState({ ok: true, text: t(key) });
    } catch (err) {
      const key = (err instanceof Error ? err.message : 'common.error') as TranslationKey;
      setPushState({ ok: key === 'push.enabled', text: t(key) });
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-[#12151C]/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 transition-opacity duration-300 hover:opacity-80">
          {theme === 'winter' ? <SantaHatLogo className="h-9 w-9" /> : <HeroFox santa={theme === 'dark-ny' || theme === 'light-ny'} className="h-9 w-9" />}
          <span className="text-lg font-extrabold tracking-tight text-white">Питомец <span className="text-[#E11D48]">рядом</span></span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link to="/" className="hidden text-sm font-semibold text-zinc-300 transition-colors duration-300 hover:text-amber-400 sm:block">{t('nav.ads')}</Link>

          <button type="button" onClick={() => { setFirstAidMode('emergency'); setFirstAidOpen(true); }} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-300 transition-all duration-300 hover:-translate-y-0.5 hover:border-rose-400/50 hover:bg-rose-500/20" title={t('footer.firstAidGuide')}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M9 3h6a1 1 0 0 1 1 1v2h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3V4a1 1 0 0 1 1-1zm1 3h4V5h-4v1zm1 5v2H9v2h2v2h2v-2h2v-2h-2v-2h-2z" /></svg>
            <span className="hidden sm:inline">{t('nav.firstAid')}</span>
          </button>

          {token && <Link to="/my-pets" className="rounded-xl px-3 py-2 text-sm font-semibold text-zinc-300 transition-colors duration-300 hover:text-amber-400">{t('myPets.title')}</Link>}

          {token && <Link to="/create" className="rounded-xl px-3 py-2 text-sm font-semibold text-zinc-300 transition-colors duration-300 hover:text-amber-400">{t('nav.create')}</Link>}

          {token && <button type="button" onClick={handleEnablePush} className="hidden rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition-all duration-300 hover:border-amber-500 hover:text-amber-400 sm:block">{t('nav.notifications')}</button>}

          <Link
            to="/settings"
            aria-label={t('nav.settings')}
            title={t('nav.settings')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 text-zinc-300 transition-all duration-300 hover:border-amber-500 hover:text-amber-400"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M19.4 13a7.6 7.6 0 0 0 .1-1 7.6 7.6 0 0 0-.1-1l2.1-1.6a.5.5 0 0 0 .1-.7l-2-3.4a.5.5 0 0 0-.6-.2l-2.5 1a7.7 7.7 0 0 0-1.7-1l-.4-2.6a.5.5 0 0 0-.5-.5h-4a.5.5 0 0 0-.5.5l-.4 2.6a7.7 7.7 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.4a.5.5 0 0 0 .1.7L4.5 11a7.6 7.6 0 0 0-.1 1 7.6 7.6 0 0 0 .1 1l-2.1 1.6a.5.5 0 0 0-.1.7l2 3.4c.1.2.4.3.6.2l2.5-1a7.7 7.7 0 0 0 1.7 1l.4 2.6c0 .3.2.5.5.5h4c.3 0 .5-.2.5-.5l.4-2.6a7.7 7.7 0 0 0 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.4a.5.5 0 0 0-.1-.7L19.4 13zm-7.4 2.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" /></svg>
          </Link>

          {!token && <Link to="/login" className="btn-primary px-4 py-2 text-sm">{t('nav.login')}</Link>}
        </nav>
      </div>

      {pushState && (
        <div className="mx-auto max-w-7xl px-4 pb-2 sm:px-6">
          <p className={`text-xs ${pushState.ok ? 'text-green-400' : 'text-red-400'}`}>{pushState.text}</p>
        </div>
      )}

      {firstAidOpen && <FirstAidModal initialMode={firstAidMode} onClose={() => setFirstAidOpen(false)} />}
    </header>
  );
}

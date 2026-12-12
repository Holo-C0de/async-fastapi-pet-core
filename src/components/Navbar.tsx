import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { enablePushNotifications } from '../push';
import FirstAidModal from './FirstAidModal';
import FoxLogo from './FoxLogo';

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [pushState, setPushState] = useState<string | null>(null);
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
      setPushState(await enablePushNotifications());
    } catch (err) {
      setPushState(err instanceof Error ? err.message : 'Ошибка');
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-[#12151C]/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 transition-opacity duration-300 hover:opacity-80">
          <FoxLogo className="h-9 w-9" />
          <span className="text-lg font-extrabold tracking-tight text-white">Питомец <span className="text-amber-500">рядом</span></span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link to="/" className="hidden text-sm font-semibold text-zinc-300 transition-colors duration-300 hover:text-amber-400 sm:block">Объявления</Link>

          <button type="button" onClick={() => { setFirstAidMode('emergency'); setFirstAidOpen(true); }} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-300 transition-all duration-300 hover:-translate-y-0.5 hover:border-rose-400/50 hover:bg-rose-500/20" title="Памятка первой помощи">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M9 3h6a1 1 0 0 1 1 1v2h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3V4a1 1 0 0 1 1-1zm1 3h4V5h-4v1zm1 5v2H9v2h2v2h2v-2h2v-2h-2v-2h-2z" /></svg>
            <span className="hidden sm:inline">Первая помощь</span>
          </button>

          {token && <Link to="/create" className="rounded-xl px-3 py-2 text-sm font-semibold text-zinc-300 transition-colors duration-300 hover:text-amber-400">Создать</Link>}

          {token && <button type="button" onClick={handleEnablePush} className="hidden rounded-xl border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 transition-all duration-300 hover:border-amber-500 hover:text-amber-400 sm:block" title="Включить push">🔔 Уведомления</button>}

          {token ? (
            <div className="flex items-center gap-2">
              <span className="hidden max-w-[160px] truncate text-sm text-zinc-400 md:block">{user?.email}</span>
              <button type="button" onClick={() => { logout(); navigate('/'); }} className="btn-ghost px-4 py-2 text-sm">Выйти</button>
            </div>
          ) : <Link to="/login" className="btn-primary px-4 py-2 text-sm">Войти</Link>}
        </nav>
      </div>

      {pushState && (
        <div className="mx-auto max-w-7xl px-4 pb-2 sm:px-6">
          <p className={`text-xs ${pushState.includes('включены') ? 'text-green-400' : 'text-red-400'}`}>{pushState}</p>
        </div>
      )}

      {firstAidOpen && <FirstAidModal initialMode={firstAidMode} onClose={() => setFirstAidOpen(false)} />}
    </header>
  );
}
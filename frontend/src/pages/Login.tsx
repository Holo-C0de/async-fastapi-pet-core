import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api';
import { useAuth } from '../auth/AuthContext';
import SantaHatLogo from '../components/SantaHatLogo';
import HeroFox from '../components/HeroFox';
import { useTheme } from '../lib/ThemeContext';
import { useI18n } from '../lib/I18nProvider';
type Mode = 'login' | 'register';
export default function Login() {
  const navigate = useNavigate(); const { login, register } = useAuth(); const { t } = useI18n();
  const { theme } = useTheme(); const [mode, setMode] = useState<Mode>('login'); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState<string | null>(null); const [loading, setLoading] = useState(false);
  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); setError(null); if (!email.trim() || !password) { setError(t('auth.credsRequired')); return; }
    setLoading(true);
    try { if (mode === 'login') await login(email.trim(), password); else await register(email.trim(), password); navigate(mode === 'register' ? '/setup' : '/'); }
    catch (err) { setError(err instanceof ApiError ? err.message : t('common.error')); }
    finally { setLoading(false); }
  }
  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-4 py-16">
      {theme === 'winter'
        ? <SantaHatLogo className="h-20 w-20 drop-shadow-[0_10px_30px_rgba(225,29,72,0.3)]" />
        : <HeroFox santa={theme === 'dark-ny' || theme === 'light-ny'} className="h-20 w-20 drop-shadow-[0_10px_30px_rgba(249,115,22,0.3)]" />}
      <h1 className="mt-4 text-3xl font-extrabold text-white">{mode === 'login' ? t('auth.welcome') : t('auth.join')}</h1>
      <div className="mt-6 flex w-full rounded-xl border border-zinc-800 bg-[#1C212B] p-1">{(['login', 'register'] as const).map((m) => <button key={m} type="button" onClick={() => { setMode(m); setError(null); }} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-300 ${mode === m ? 'bg-gradient-to-b from-amber-500 to-orange-600 text-white shadow-fox-soft' : 'text-zinc-400 hover:text-amber-400'}`}>{m === 'login' ? t('auth.login') : t('auth.register')}</button>)}</div>
      <form onSubmit={handleSubmit} className="mt-6 w-full space-y-4">
        {error && <div className="alert-error">{error}</div>}
        <div><label className="label" htmlFor="auth-email">Email</label><input id="auth-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@mail.com" /></div>
        <div><label className="label" htmlFor="auth-password">{t('auth.password')}</label><input id="auth-password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
        <button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? t('auth.waiting') : mode === 'login' ? t('auth.loginBtn') : t('auth.registerBtn')}</button>
      </form>
    </main>
  );
}

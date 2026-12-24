import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import AnimalControlPage from './pages/AnimalControlPage';
import Navbar from './components/Navbar';
import CreatePet from './pages/CreatePet';
import Home from './pages/Home';
import LocationSetup from './pages/LocationSetup';
import Login from './pages/Login';
import MyPets from './pages/MyPets';
import PetDetailsPage from './pages/PetDetailsPage';
import Settings from './pages/Settings';
import { I18nProvider, useI18n } from './lib/I18nProvider';
import { applyTheme, getTheme } from './lib/theme';

function RequireAuth({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-zinc-800/60">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-zinc-400 sm:flex-row sm:px-6">
        <p>{t('footer.project')}</p>
        <button type="button" onClick={() => window.dispatchEvent(new Event('open-first-aid'))} className="font-semibold text-zinc-300 transition-colors duration-300 hover:text-rose-300">{t('footer.firstAidGuide')}</button>
      </div>
    </footer>
  );
}

export default function App() {
  useEffect(() => {
    applyTheme(getTheme());
  }, []);

  return (
    <I18nProvider><AuthProvider><BrowserRouter><div className="min-h-screen bg-[#12151C] font-sans text-zinc-100"><Navbar /><Routes><Route path="/" element={<Home />} /><Route path="/login" element={<Login />} /><Route path="/create" element={<RequireAuth><CreatePet /></RequireAuth>} /><Route path="/animal-control" element={<AnimalControlPage />} /><Route path="/pets/:id" element={<PetDetailsPage />} /><Route path="/my-pets" element={<RequireAuth><MyPets /></RequireAuth>} /><Route path="/setup" element={<RequireAuth><LocationSetup /></RequireAuth>} /><Route path="/settings" element={<Settings />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes><Footer /></div></BrowserRouter></AuthProvider></I18nProvider>
  );
}

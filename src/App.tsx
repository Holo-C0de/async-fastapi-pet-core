import { BrowserRouter, Navigate, Route, Routes, type ReactNode } from 'react-router-dom';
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
}
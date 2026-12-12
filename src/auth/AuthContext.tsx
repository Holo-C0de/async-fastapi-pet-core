import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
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
export function useAuth(): AuthContextValue { const ctx = useContext(AuthContext); if (!ctx) throw new Error('useAuth внутри AuthProvider'); return ctx; }
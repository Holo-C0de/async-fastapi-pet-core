import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppTheme = 'winter' | 'dark' | 'light';

export const APP_THEMES: AppTheme[] = ['winter', 'dark', 'light'];

const THEME_KEY = 'fur_theme_v2';

export interface Palette {
  bg: string;
  heroBg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  subtext: string;
  accent: string;
  onAccent: string;
  softBg: string;
  softText: string;
  badgeBg: string;
  badgeText: string;
  inputBg: string;
  okBg: string;
  okText: string;
  okBorder: string;
}

const WINTER: Palette = {
  bg: '#F8FAFC',
  heroBg: '#F0F9FF',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  subtext: '#64748B',
  accent: '#E11D48',
  onAccent: '#FFFFFF',
  softBg: '#F1F5F9',
  softText: '#1E293B',
  badgeBg: '#FEF3C7',
  badgeText: '#B45309',
  inputBg: '#FFFFFF',
  okBg: 'rgba(22,163,74,0.12)',
  okText: '#16A34A',
  okBorder: 'rgba(22,163,74,0.4)',
};

// Классическая тёмная тема сайта (FoxTrail, без новогоднего стиля)
const DARK: Palette = {
  bg: '#12151C',
  heroBg: '#12151C',
  surface: '#1C212B',
  surfaceAlt: '#161A23',
  border: '#3F3F46',
  text: '#F4F4F5',
  subtext: '#A1A1AA',
  accent: '#F59E0B',
  onAccent: '#FFFFFF',
  softBg: '#1C212B',
  softText: '#E4E4E7',
  badgeBg: 'rgba(245,158,11,0.12)',
  badgeText: '#FBBF24',
  inputBg: '#161A23',
  okBg: 'rgba(74,222,128,0.12)',
  okText: '#4ADE80',
  okBorder: 'rgba(74,222,128,0.4)',
};

// Классическая светлая тема сайта
const LIGHT: Palette = {
  bg: '#F5F6F8',
  heroBg: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E4E4E7',
  text: '#27272A',
  subtext: '#71717A',
  accent: '#EA580C',
  onAccent: '#FFFFFF',
  softBg: '#F1F5F9',
  softText: '#1E293B',
  badgeBg: 'rgba(245,158,11,0.14)',
  badgeText: '#B45309',
  inputBg: '#FFFFFF',
  okBg: 'rgba(22,163,74,0.12)',
  okText: '#16A34A',
  okBorder: 'rgba(22,163,74,0.4)',
};

export const PALETTES: Record<AppTheme, Palette> = {
  winter: WINTER,
  dark: DARK,
  light: LIGHT,
};

export const THEME_LABELS: Record<AppTheme, string> = {
  winter: 'Зимняя (щенок)',
  dark: 'Тёмная (лиса)',
  light: 'Светлая (лиса)',
};

interface ThemeContextValue {
  theme: AppTheme;
  setTheme: (t: AppTheme) => void;
  c: Palette;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'winter',
  setTheme: () => undefined,
  c: WINTER,
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>('winter');

  useEffect(() => {
    void (async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_KEY);
        if (stored === 'winter' || stored === 'dark' || stored === 'light') {
          setThemeState(stored);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: (t: AppTheme) => {
        setThemeState(t);
        void AsyncStorage.setItem(THEME_KEY, t).catch(() => undefined);
      },
      c: PALETTES[theme],
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

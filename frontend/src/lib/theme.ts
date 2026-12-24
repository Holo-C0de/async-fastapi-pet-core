export type Theme = 'winter' | 'dark' | 'light';

export const THEMES: Theme[] = ['winter', 'dark', 'light'];

const THEME_KEY = 'fur_theme';

export function getTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light' || stored === 'winter') return stored;
  } catch {
    /* localStorage недоступен */
  }
  return 'winter';
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle('theme-dark', theme === 'dark');
  root.classList.toggle('theme-light', theme === 'light');
}

export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* localStorage недоступен */
  }
  applyTheme(theme);
}

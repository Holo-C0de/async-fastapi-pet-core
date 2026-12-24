export type Theme = 'winter' | 'dark' | 'light' | 'dark-ny' | 'light-ny';

export const THEMES: Theme[] = ['winter', 'dark', 'light', 'dark-ny', 'light-ny'];

const THEME_KEY = 'fur_theme';

export function isNyTheme(theme: Theme): boolean {
  return theme === 'dark-ny' || theme === 'light-ny';
}

export function getTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (
      stored === 'dark' ||
      stored === 'light' ||
      stored === 'winter' ||
      stored === 'dark-ny' ||
      stored === 'light-ny'
    ) {
      return stored;
    }
  } catch {
    /* localStorage недоступен */
  }
  return 'winter';
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle('theme-dark', theme === 'dark');
  root.classList.toggle('theme-light', theme === 'light');
  root.classList.toggle('theme-dark-ny', theme === 'dark-ny');
  root.classList.toggle('theme-light-ny', theme === 'light-ny');
}

export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* localStorage недоступен */
  }
  applyTheme(theme);
}

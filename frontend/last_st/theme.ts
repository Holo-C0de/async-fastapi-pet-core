export type Theme = 'dark' | 'light';

const THEME_KEY = 'fur_theme';

export function getTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('theme-light', theme === 'light');
}

export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* localStorage недоступен */
  }
  applyTheme(theme);
}

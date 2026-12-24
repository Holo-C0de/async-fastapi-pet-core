export type Theme = 'winter' | 'dark' | 'light' | 'dark-ny' | 'light-ny';

export const THEMES: Theme[] = ['winter', 'dark', 'light', 'dark-ny', 'light-ny'];

// Ключ v2: старый 'fur_theme' (от прошлой версии сайта с двумя темами)
// игнорируется, чтобы при первом запуске новой версии все видели зимнюю тему со щенком
const THEME_KEY = 'fur_theme_v2';
const LEGACY_THEME_KEY = 'fur_theme';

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
    // Убираем сохранённую тему из старой версии сайта — первый запуск новой версии показывает зимнюю тему
    if (localStorage.getItem(LEGACY_THEME_KEY) !== null) {
      localStorage.removeItem(LEGACY_THEME_KEY);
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

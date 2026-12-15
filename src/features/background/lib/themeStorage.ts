import { DEFAULT_THEME, normalizeThemeId, type ThemeId } from './themes';

export const THEME_STORAGE_KEY = 'pomodoro:theme';

/** Читает тему из localStorage, попутно мигрируя значения 'light'/'dark' первых версий */
export function loadThemeId(): ThemeId {
  try {
    return normalizeThemeId(window.localStorage.getItem(THEME_STORAGE_KEY), DEFAULT_THEME);
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveThemeId(themeId: ThemeId): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // Хранилище недоступно — тема останется выбранной только до перезагрузки
  }
}

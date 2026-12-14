import { create } from 'zustand';

export const VIEW_IDS = ['timer', 'tasks', 'notes', 'settings'] as const;

export type ViewId = (typeof VIEW_IDS)[number];
export type ThemeId = 'light' | 'dark';

export const VIEW_LABELS: Record<ViewId, string> = {
  timer: 'Таймер',
  tasks: 'Задачи',
  notes: 'Заметки',
  settings: 'Настройки',
};

export const THEME_STORAGE_KEY = 'pomodoro:theme';

function readStoredTheme(): ThemeId | null {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null;
  }
}

function readSystemTheme(): ThemeId {
  const media = typeof window === 'undefined' ? undefined : window.matchMedia;
  return media?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveInitialTheme(): ThemeId {
  return readStoredTheme() ?? readSystemTheme();
}

interface UiState {
  view: ViewId;
  theme: ThemeId;
  setView: (view: ViewId) => void;
  toggleTheme: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  view: 'timer',
  theme: resolveInitialTheme(),
  setView: (view) => set({ view }),
  toggleTheme: () =>
    set((state) => {
      const theme: ThemeId = state.theme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // Хранилище может быть недоступно (приватный режим) — тема останется только в памяти
      }
      return { theme };
    }),
}));

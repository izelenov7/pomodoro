import { create } from 'zustand';

export const VIEW_IDS = ['timer', 'tasks', 'notes', 'settings'] as const;

export type ViewId = (typeof VIEW_IDS)[number];

export const VIEW_LABELS: Record<ViewId, string> = {
  timer: 'Таймер',
  tasks: 'Задачи',
  notes: 'Заметки',
  settings: 'Настройки',
};

interface UiState {
  view: ViewId;
  setView: (view: ViewId) => void;
}

export const useUiStore = create<UiState>((set) => ({
  view: 'timer',
  setView: (view) => set({ view }),
}));

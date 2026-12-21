import { create } from 'zustand';
import type { TaskRecord } from '@/shared/db/database';
import { loadActiveTaskId, saveActiveTaskId } from '../lib/activeTaskStorage';
import { toDayKey } from '@/shared/lib/day';
import {
  addTasks,
  deleteTask,
  getTask,
  incrementTaskFocus,
  listDaySummaries,
  listTasksForDay,
  moveTaskToDay,
  normalizeTitle,
  persistOrder,
  renameTask,
  restoreTasks,
  setTaskDone,
  splitTitles,
  type DaySummary,
} from '../lib/taskStorage';

export type TasksStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Сколько времени доступна кнопка «Отменить» после удаления задачи */
export const UNDO_TIMEOUT_MS = 6000;

export interface TasksStore {
  today: string;
  /** День, который сейчас показан; по умолчанию сегодня */
  day: string;
  items: TaskRecord[];
  summaries: DaySummary[];
  status: TasksStatus;
  error: string | null;
  showHistory: boolean;
  /** Последняя удалённая задача — буфер для кнопки «Отменить» */
  removed: TaskRecord[];
  activeTaskId: number | null;
  activeTask: TaskRecord | null;

  refreshToday: () => void;
  load: () => Promise<void>;
  selectDay: (day: string) => Promise<void>;
  setShowHistory: (value: boolean) => Promise<void>;
  addFromText: (raw: string) => Promise<number>;
  toggle: (id: number) => Promise<void>;
  remove: (id: number) => Promise<void>;
  undoRemove: () => Promise<void>;
  discardRemoved: () => void;
  rename: (id: number, title: string) => Promise<void>;
  reorder: (orderedItems: TaskRecord[]) => Promise<void>;
  moveByOffset: (id: number, offset: number) => Promise<void>;
  setActive: (id: number | null) => Promise<void>;
  registerCompletedFocus: () => Promise<void>;
  moveToToday: (id: number) => Promise<void>;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Хранилище браузера недоступно';
}

const initialToday = toDayKey();

export const useTasksStore = create<TasksStore>((set, get) => {
  const fail = (error: unknown): void => {
    set({ status: 'error', error: describeError(error) });
  };

  const patchItem = (id: number, patch: Partial<TaskRecord>): void => {
    set({ items: get().items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });

    const active = get().activeTask;

    if (active?.id === id) {
      set({ activeTask: { ...active, ...patch } });
    }
  };

  const resolveActiveTask = async (): Promise<void> => {
    const id = get().activeTaskId;

    if (id === null) {
      set({ activeTask: null });

      return;
    }

    try {
      const record = await getTask(id);

      if (!record || record.done) {
        saveActiveTaskId(null);
        set({ activeTaskId: null, activeTask: null });

        return;
      }

      set({ activeTask: record });
    } catch {
      // без активной задачи всё остальное работает — молча сбрасываем указатель
      saveActiveTaskId(null);
      set({ activeTaskId: null, activeTask: null });
    }
  };

  return {
    today: initialToday,
    day: initialToday,
    items: [],
    summaries: [],
    status: 'idle',
    error: null,
    showHistory: false,
    removed: [],
    activeTaskId: loadActiveTaskId(),
    activeTask: null,

    refreshToday: () => {
      const today = toDayKey();

      if (today === get().today) {
        return;
      }

      const wasShowingToday = get().day === get().today;

      set({ today, day: wasShowingToday ? today : get().day });

      if (wasShowingToday) {
        void get().load();
      }
    },

    load: async () => {
      set({ status: 'loading', error: null });

      try {
        const items = await listTasksForDay(get().day);

        set({ items });
        await resolveActiveTask();
        set({ status: 'ready' });
      } catch (error) {
        fail(error);
      }
    },

    selectDay: async (day) => {
      set({ day });

      await get().load();
    },

    setShowHistory: async (showHistory) => {
      set({ showHistory });

      if (!showHistory) {
        return;
      }

      try {
        set({ summaries: await listDaySummaries() });
      } catch (error) {
        fail(error);
      }
    },

    addFromText: async (raw) => {
      const titles = splitTitles(raw);

      if (titles.length === 0) {
        return 0;
      }

      try {
        const created = await addTasks(get().day, titles);

        set({ items: [...get().items, ...created] });

        return created.length;
      } catch (error) {
        fail(error);

        return 0;
      }
    },

    toggle: async (id) => {
      const item = get().items.find((task) => task.id === id);

      if (!item) {
        return;
      }

      const done = !item.done;

      try {
        await setTaskDone(id, done);

        patchItem(id, { done, completedAt: done ? Date.now() : null });

        if (done && get().activeTaskId === id) {
          await get().setActive(null);
        }
      } catch (error) {
        fail(error);
      }
    },

    remove: async (id) => {
      try {
        const record = await deleteTask(id);

        if (!record) {
          return;
        }

        set({
          items: get().items.filter((task) => task.id !== id),
          removed: [record],
        });

        if (get().activeTaskId === id) {
          await get().setActive(null);
        }
      } catch (error) {
        fail(error);
      }
    },

    undoRemove: async () => {
      const removed = get().removed;

      if (removed.length === 0) {
        return;
      }

      try {
        await restoreTasks(removed);
        set({ removed: [] });
        await get().load();
      } catch (error) {
        fail(error);
      }
    },

    discardRemoved: () => set({ removed: [] }),

    rename: async (id, title) => {
      const normalized = normalizeTitle(title);

      if (!normalized) {
        return;
      }

      try {
        await renameTask(id, normalized);
        patchItem(id, { title: normalized });
      } catch (error) {
        fail(error);
      }
    },

    reorder: async (orderedItems) => {
      const ids = orderedItems.flatMap((item) => (item.id === undefined ? [] : [item.id]));

      // Порядок меняем сразу, чтобы перетаскивание ощущалось мгновенно
      set({ items: orderedItems });

      try {
        await persistOrder(ids);
      } catch (error) {
        fail(error);
        await get().load();
      }
    },

    moveByOffset: async (id, offset) => {
      const items = get().items;
      const index = items.findIndex((task) => task.id === id);
      const target = index + offset;

      if (index < 0 || target < 0 || target >= items.length) {
        return;
      }

      const next = [...items];
      const [moved] = next.splice(index, 1);

      next.splice(target, 0, moved);

      await get().reorder(next);
    },

    setActive: async (id) => {
      if (id === null) {
        saveActiveTaskId(null);
        set({ activeTaskId: null, activeTask: null });

        return;
      }

      try {
        const record = await getTask(id);

        if (!record || record.done) {
          saveActiveTaskId(null);
          set({ activeTaskId: null, activeTask: null });

          return;
        }

        saveActiveTaskId(id);
        set({ activeTaskId: id, activeTask: record });
      } catch (error) {
        fail(error);
      }
    },

    registerCompletedFocus: async () => {
      const id = get().activeTaskId;

      if (id === null) {
        return;
      }

      try {
        const focusCount = await incrementTaskFocus(id);

        if (focusCount > 0) {
          patchItem(id, { focusCount });
        }
      } catch (error) {
        fail(error);
      }
    },

    moveToToday: async (id) => {
      try {
        await moveTaskToDay(id, get().today);
        set({ showHistory: false });
        await get().selectDay(get().today);
      } catch (error) {
        fail(error);
      }
    },
  };
});

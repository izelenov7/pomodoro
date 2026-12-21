import { create } from 'zustand';
import type { NoteRecord } from '@/shared/db/database';
import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  restoreNotes,
  updateNote,
} from '../lib/noteStorage';

/** Задержка автосохранения после последнего нажатия клавиши */
export const AUTOSAVE_DELAY_MS = 600;

/** Сколько времени доступна кнопка «Отменить» после удаления заметки */
export const UNDO_TIMEOUT_MS = 6000;

export type NotesStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface NotesStore {
  items: NoteRecord[];
  selectedId: number | null;
  status: NotesStatus;
  error: string | null;
  removed: NoteRecord[];
  draftTitle: string;
  draftBody: string;
  dirty: boolean;
  saving: boolean;

  load: () => Promise<void>;
  select: (id: number | null) => Promise<void>;
  create: () => Promise<void>;
  setDraftTitle: (value: string) => void;
  setDraftBody: (value: string) => void;
  flush: () => Promise<void>;
  remove: (id: number) => Promise<void>;
  undoRemove: () => Promise<void>;
  discardRemoved: () => void;
}

let autosaveTimer: number | undefined;

function cancelScheduledFlush(): void {
  if (autosaveTimer !== undefined) {
    window.clearTimeout(autosaveTimer);
    autosaveTimer = undefined;
  }
}

function scheduleFlush(): void {
  cancelScheduledFlush();

  autosaveTimer = window.setTimeout(() => {
    autosaveTimer = undefined;
    void useNotesStore.getState().flush();
  }, AUTOSAVE_DELAY_MS);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Хранилище браузера недоступно';
}

function sortedWithPatch(
  items: NoteRecord[],
  id: number,
  patch: Partial<NoteRecord>,
): NoteRecord[] {
  const updated = items.map((item) => (item.id === id ? { ...item, ...patch } : item));

  return [...updated].sort((a, b) => b.updatedAt - a.updatedAt);
}

export const useNotesStore = create<NotesStore>((set, get) => {
  const fail = (error: unknown): void => {
    set({ status: 'error', error: describeError(error) });
  };

  const clearDraft = (): void => {
    cancelScheduledFlush();
    set({ selectedId: null, draftTitle: '', draftBody: '', dirty: false, saving: false });
  };

  return {
    items: [],
    selectedId: null,
    status: 'idle',
    error: null,
    removed: [],
    draftTitle: '',
    draftBody: '',
    dirty: false,
    saving: false,

    load: async () => {
      set({ status: 'loading', error: null });

      try {
        const items = await listNotes();
        const selectedId = get().selectedId;

        set({ items, status: 'ready' });

        if (selectedId !== null && !items.some((note) => note.id === selectedId)) {
          clearDraft();
        }
      } catch (error) {
        fail(error);
      }
    },

    select: async (id) => {
      // Сначала сохраняем текущую заметку, иначе правки потеряются при переключении
      await get().flush();

      if (id === null) {
        clearDraft();

        return;
      }

      try {
        const note = await getNote(id);

        if (!note) {
          clearDraft();

          return;
        }

        cancelScheduledFlush();
        set({
          selectedId: id,
          draftTitle: note.title,
          draftBody: note.body,
          dirty: false,
          saving: false,
        });
      } catch (error) {
        fail(error);
      }
    },

    create: async () => {
      try {
        await get().flush();

        const note = await createNote();

        cancelScheduledFlush();
        set({
          items: [note, ...get().items],
          selectedId: note.id ?? null,
          draftTitle: '',
          draftBody: '',
          dirty: false,
          saving: false,
        });
      } catch (error) {
        fail(error);
      }
    },

    setDraftTitle: (draftTitle) => {
      set({ draftTitle, dirty: true });
      scheduleFlush();
    },

    setDraftBody: (draftBody) => {
      set({ draftBody, dirty: true });
      scheduleFlush();
    },

    flush: async () => {
      cancelScheduledFlush();

      const { selectedId, dirty, draftTitle, draftBody } = get();

      if (selectedId === null || !dirty) {
        return;
      }

      set({ saving: true });

      try {
        const updatedAt = await updateNote(selectedId, {
          title: draftTitle,
          body: draftBody,
        });

        set({
          dirty: false,
          saving: false,
          items: sortedWithPatch(get().items, selectedId, {
            title: draftTitle,
            body: draftBody,
            updatedAt,
          }),
        });
      } catch (error) {
        set({ saving: false });
        fail(error);
      }
    },

    remove: async (id) => {
      try {
        const record = await deleteNote(id);

        if (!record) {
          return;
        }

        set({
          items: get().items.filter((note) => note.id !== id),
          removed: [record],
        });

        if (get().selectedId === id) {
          clearDraft();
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
        await restoreNotes(removed);
        set({ removed: [] });
        await get().load();
      } catch (error) {
        fail(error);
      }
    },

    discardRemoved: () => set({ removed: [] }),
  };
});

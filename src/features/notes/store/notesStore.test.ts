import 'fake-indexeddb/auto';
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/shared/db/database';
import { getNote } from '../lib/noteStorage';
import { AUTOSAVE_DELAY_MS, useNotesStore } from './notesStore';

function resetStore(): void {
  useNotesStore.setState({
    items: [],
    selectedId: null,
    status: 'idle',
    error: null,
    removed: [],
    draftTitle: '',
    draftBody: '',
    dirty: false,
    saving: false,
  });
}

async function run(fn: () => Promise<void> | void): Promise<void> {
  await act(async () => {
    await fn();
  });
}

describe('notesStore', () => {
  beforeEach(async () => {
    await db.notes.clear();
    resetStore();
  });

  it('загружает список заметок', async () => {
    await db.notes.add({
      title: 'Первая',
      body: 'Текст',
      createdAt: 1,
      updatedAt: 2,
    });

    await run(() => useNotesStore.getState().load());

    expect(useNotesStore.getState().status).toBe('ready');
    expect(useNotesStore.getState().items.map((note) => note.title)).toEqual(['Первая']);
  });

  it('create добавляет заметку и сразу её выбирает', async () => {
    await run(() => useNotesStore.getState().create());

    const state = useNotesStore.getState();
    expect(state.items).toHaveLength(1);
    expect(state.selectedId).toBe(state.items[0].id);
    expect(state.dirty).toBe(false);
  });

  it('правка помечает черновик, flush сохраняет его в базу', async () => {
    await run(() => useNotesStore.getState().create());
    const id = useNotesStore.getState().selectedId as number;

    act(() => {
      useNotesStore.getState().setDraftTitle('Заголовок');
      useNotesStore.getState().setDraftBody('Тело заметки');
    });

    expect(useNotesStore.getState().dirty).toBe(true);

    await run(() => useNotesStore.getState().flush());

    const stored = await getNote(id);
    expect(useNotesStore.getState().dirty).toBe(false);
    expect(stored?.title).toBe('Заголовок');
    expect(stored?.body).toBe('Тело заметки');
    expect(useNotesStore.getState().items[0].title).toBe('Заголовок');
  });

  it('flush без изменений ничего не пишет', async () => {
    await run(() => useNotesStore.getState().create());
    const id = useNotesStore.getState().selectedId as number;
    const before = (await getNote(id))?.updatedAt;

    await run(() => useNotesStore.getState().flush());

    expect((await getNote(id))?.updatedAt).toBe(before);
  });

  it('переключение заметки сохраняет предыдущую', async () => {
    await run(() => useNotesStore.getState().create());
    const firstId = useNotesStore.getState().selectedId as number;

    act(() => {
      useNotesStore.getState().setDraftBody('первый текст');
    });

    await run(() => useNotesStore.getState().create());
    const secondId = useNotesStore.getState().selectedId as number;

    expect(secondId).not.toBe(firstId);
    expect((await getNote(firstId))?.body).toBe('первый текст');
    expect(useNotesStore.getState().draftBody).toBe('');
  });

  it('select подставляет заголовок и текст выбранной заметки', async () => {
    await run(() => useNotesStore.getState().create());
    const id = useNotesStore.getState().selectedId as number;

    act(() => {
      useNotesStore.getState().setDraftTitle('Заголовок');
      useNotesStore.getState().setDraftBody('Текст');
    });
    await run(() => useNotesStore.getState().flush());

    await run(() => useNotesStore.getState().select(null));
    expect(useNotesStore.getState().selectedId).toBeNull();

    await run(() => useNotesStore.getState().select(id));
    expect(useNotesStore.getState().draftTitle).toBe('Заголовок');
    expect(useNotesStore.getState().draftBody).toBe('Текст');
  });

  it('select несуществующей заметки очищает редактор', async () => {
    await run(() => useNotesStore.getState().select(404));

    expect(useNotesStore.getState().selectedId).toBeNull();
    expect(useNotesStore.getState().draftBody).toBe('');
  });

  it('remove удаляет заметку и кладёт её в буфер отмены', async () => {
    await run(() => useNotesStore.getState().create());
    const id = useNotesStore.getState().selectedId as number;

    await run(() => useNotesStore.getState().remove(id));

    const state = useNotesStore.getState();
    expect(state.items).toHaveLength(0);
    expect(state.removed).toHaveLength(1);
    expect(state.selectedId).toBeNull();
    expect(await getNote(id)).toBeUndefined();
  });

  it('undoRemove возвращает заметку с прежним id', async () => {
    await run(() => useNotesStore.getState().create());
    const id = useNotesStore.getState().selectedId as number;

    await run(() => useNotesStore.getState().remove(id));
    await run(() => useNotesStore.getState().undoRemove());

    expect(useNotesStore.getState().removed).toHaveLength(0);
    expect(useNotesStore.getState().items.map((note) => note.id)).toEqual([id]);
  });

  it('discardRemoved убирает плашку отмены', async () => {
    await run(() => useNotesStore.getState().create());
    const id = useNotesStore.getState().selectedId as number;

    await run(() => useNotesStore.getState().remove(id));

    act(() => {
      useNotesStore.getState().discardRemoved();
    });

    expect(useNotesStore.getState().removed).toHaveLength(0);
  });

  it('автосохранение срабатывает через задержку после ввода', async () => {
    await run(() => useNotesStore.getState().create());
    const id = useNotesStore.getState().selectedId as number;

    vi.useFakeTimers();

    try {
      act(() => {
        useNotesStore.getState().setDraftBody('текст с отложенным сохранением');
      });

      expect(useNotesStore.getState().dirty).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS + 100);
      });

      expect(useNotesStore.getState().dirty).toBe(false);
    } finally {
      vi.useRealTimers();
    }

    expect((await getNote(id))?.body).toBe('текст с отложенным сохранением');
  });
});

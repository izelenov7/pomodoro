import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  restoreNotes,
  updateNote,
} from './noteStorage';

async function tick(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 2));
}

describe('noteStorage', () => {
  beforeEach(async () => {
    await db.notes.clear();
  });

  it('создаёт заметку с пустым заголовком и текстом', async () => {
    const note = await createNote();

    expect(note.id).toBeGreaterThan(0);
    expect(note.title).toBe('');
    expect(note.body).toBe('');
    expect(note.updatedAt).toBe(note.createdAt);
  });

  it('список отсортирован от свежих к старым', async () => {
    const first = await createNote('Первая');
    await tick();
    const second = await createNote('Вторая');
    await tick();
    await updateNote(first.id as number, { body: 'обновление' });

    const items = await listNotes();

    expect(items.map((note) => note.title)).toEqual(['Первая', 'Вторая']);
    expect(items[0].body).toBe('обновление');
    expect(items[1].id).toBe(second.id);
  });

  it('updateNote меняет поля и возвращает новую дату изменения', async () => {
    const note = await createNote('Заголовок', 'Текст');

    await tick();
    const updatedAt = await updateNote(note.id as number, { title: 'Новый', body: 'Новый текст' });

    const stored = await getNote(note.id as number);

    expect(updatedAt).toBeGreaterThan(note.updatedAt);
    expect(stored?.title).toBe('Новый');
    expect(stored?.body).toBe('Новый текст');
    expect(stored?.updatedAt).toBe(updatedAt);
    expect(stored?.createdAt).toBe(note.createdAt);
  });

  it('updateNote может менять только одно поле', async () => {
    const note = await createNote('Заголовок', 'Текст');

    await updateNote(note.id as number, { body: 'Только текст' });

    const stored = await getNote(note.id as number);
    expect(stored?.title).toBe('Заголовок');
    expect(stored?.body).toBe('Только текст');
  });

  it('чтение несуществующей заметки возвращает undefined', async () => {
    expect(await getNote(9999)).toBeUndefined();
  });

  it('удаление возвращает запись, восстановление сохраняет id', async () => {
    const note = await createNote('Важная', 'Содержимое');
    const id = note.id as number;

    const removed = await deleteNote(id);

    expect(removed?.title).toBe('Важная');
    expect(await getNote(id)).toBeUndefined();

    await restoreNotes([removed as NonNullable<typeof removed>]);

    const restored = await getNote(id);
    expect(restored?.id).toBe(id);
    expect(restored?.body).toBe('Содержимое');
  });

  it('восстановление пустого списка ничего не делает', async () => {
    await restoreNotes([]);

    expect(await listNotes()).toEqual([]);
  });
});

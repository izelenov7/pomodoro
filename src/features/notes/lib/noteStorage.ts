import type { NoteRecord } from '@/shared/db/database';

async function notes() {
  const { db } = await import('@/shared/db/database');

  return db.notes;
}

/** Заметки отдаём свежими вверх: список сортируется по дате изменения */
export async function listNotes(): Promise<NoteRecord[]> {
  const table = await notes();

  return table.orderBy('updatedAt').reverse().toArray();
}

export async function getNote(id: number): Promise<NoteRecord | undefined> {
  const table = await notes();

  return table.get(id);
}

export async function createNote(title = '', body = ''): Promise<NoteRecord> {
  const table = await notes();
  const now = Date.now();
  const record: NoteRecord = { title: title.trim(), body, createdAt: now, updatedAt: now };
  const id = await table.add(record);

  return { ...record, id };
}

/** Возвращает новую дату изменения, чтобы список можно было обновить без перечитывания */
export async function updateNote(
  id: number,
  patch: { title?: string; body?: string },
): Promise<number> {
  const table = await notes();
  const updatedAt = Date.now();

  await table.update(id, { ...patch, updatedAt });

  return updatedAt;
}

/** Возвращает удалённую запись для кнопки «Отменить» */
export async function deleteNote(id: number): Promise<NoteRecord | undefined> {
  const table = await notes();
  const record = await table.get(id);

  await table.delete(id);

  return record;
}

export async function restoreNotes(records: NoteRecord[]): Promise<void> {
  if (records.length === 0) {
    return;
  }

  const table = await notes();

  await table.bulkPut(records);
}

/** Полная замена таблицы (импорт резервной копии): атомарно, чтобы не потерять данные на середине */
export async function replaceAllNotes(records: NoteRecord[]): Promise<void> {
  const { db } = await import('@/shared/db/database');

  await db.transaction('rw', db.notes, async () => {
    await db.notes.clear();

    if (records.length > 0) {
      await db.notes.bulkPut(records);
    }
  });
}

import type { TaskRecord } from '@/shared/db/database';
import { isValidDayKey } from '@/shared/lib/day';

export const MAX_TITLE_LENGTH = 300;
export const MAX_TASKS_PER_INPUT = 50;

export interface DaySummary {
  day: string;
  total: number;
  done: number;
}

/**
 * Dexie импортируется динамически, как и в хранилище изображений: библиотека тяжёлая,
 * а нужна только когда пользователь открывает раздел с данными.
 */
async function tasks() {
  const { db } = await import('@/shared/db/database');

  return db.tasks;
}

export function normalizeTitle(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LENGTH);
}

/** Многострочный ввод превращается в несколько задач: по строке на задачу */
export function splitTitles(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => normalizeTitle(line))
    .filter((line) => line.length > 0)
    .slice(0, MAX_TASKS_PER_INPUT);
}

export async function listTasksForDay(day: string): Promise<TaskRecord[]> {
  const table = await tasks();

  return table.where('day').equals(day).sortBy('order');
}

/** Все задачи за все дни — для резервной копии */
export async function listAllTasks(): Promise<TaskRecord[]> {
  const table = await tasks();

  return table.toArray();
}

/** Полная замена таблицы (импорт резервной копии): атомарно, чтобы не потерять данные на середине */
export async function replaceAllTasks(records: TaskRecord[]): Promise<void> {
  const { db } = await import('@/shared/db/database');

  await db.transaction('rw', db.tasks, async () => {
    await db.tasks.clear();

    if (records.length > 0) {
      await db.tasks.bulkPut(records);
    }
  });
}

export async function listDaySummaries(): Promise<DaySummary[]> {
  const table = await tasks();
  const all = await table.toArray();
  const byDay = new Map<string, { total: number; done: number }>();

  for (const task of all) {
    const entry = byDay.get(task.day) ?? { total: 0, done: 0 };

    entry.total += 1;
    if (task.done) {
      entry.done += 1;
    }

    byDay.set(task.day, entry);
  }

  return [...byDay.entries()]
    .map(([day, counts]) => ({ day, total: counts.total, done: counts.done }))
    .sort((a, b) => (a.day < b.day ? 1 : -1));
}

async function nextOrder(table: Awaited<ReturnType<typeof tasks>>, day: string): Promise<number> {
  const items = await table.where('day').equals(day).sortBy('order');

  return items.reduce((max, item) => Math.max(max, item.order), 0) + 1;
}

export async function addTasks(day: string, titles: string[]): Promise<TaskRecord[]> {
  if (!isValidDayKey(day)) {
    throw new RangeError(`Недопустимый день: ${day}`);
  }

  const clean = titles.map(normalizeTitle).filter((title) => title.length > 0);

  if (clean.length === 0) {
    return [];
  }

  const table = await tasks();
  const createdAt = Date.now();
  let order = await nextOrder(table, day);

  const records: TaskRecord[] = clean.map((title) => ({
    title,
    done: false,
    day,
    order: order++,
    createdAt,
    completedAt: null,
    focusCount: 0,
  }));

  const ids = await table.bulkAdd(records, { allKeys: true });

  return records.map((record, index) => ({ ...record, id: ids[index] }));
}

export async function setTaskDone(id: number, done: boolean): Promise<void> {
  const table = await tasks();

  await table.update(id, { done, completedAt: done ? Date.now() : null });
}

export async function renameTask(id: number, title: string): Promise<void> {
  const normalized = normalizeTitle(title);

  if (!normalized) {
    return;
  }

  const table = await tasks();

  await table.update(id, { title: normalized });
}

/** Возвращает удалённую запись, чтобы её можно было восстановить по кнопке «Отменить» */
export async function deleteTask(id: number): Promise<TaskRecord | undefined> {
  const table = await tasks();
  const record = await table.get(id);

  await table.delete(id);

  return record;
}

export async function restoreTasks(records: TaskRecord[]): Promise<void> {
  if (records.length === 0) {
    return;
  }

  const table = await tasks();

  // bulkPut с явным id возвращает задачу на прежнее место, включая порядок и счётчик фокусов
  await table.bulkPut(records);
}

export async function persistOrder(orderedIds: number[]): Promise<void> {
  if (orderedIds.length === 0) {
    return;
  }

  const table = await tasks();

  await table.bulkUpdate(
    orderedIds.map((id, index) => ({ key: id, changes: { order: index + 1 } })),
  );
}

export async function getTask(id: number): Promise<TaskRecord | undefined> {
  const table = await tasks();

  return table.get(id);
}

export async function incrementTaskFocus(id: number): Promise<number> {
  const table = await tasks();
  const record = await table.get(id);

  if (!record) {
    return 0;
  }

  const focusCount = record.focusCount + 1;

  await table.update(id, { focusCount });

  return focusCount;
}

export async function moveTaskToDay(id: number, day: string): Promise<void> {
  if (!isValidDayKey(day)) {
    throw new RangeError(`Недопустимый день: ${day}`);
  }

  const table = await tasks();
  const order = await nextOrder(table, day);

  await table.update(id, { day, order });
}

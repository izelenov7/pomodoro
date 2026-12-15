import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import {
  MAX_TASKS_PER_INPUT,
  MAX_TITLE_LENGTH,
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
} from './taskStorage';

const DAY = '2026-12-14';
const OTHER_DAY = '2026-12-13';

describe('normalizeTitle', () => {
  it('схлопывает пробелы и переносы, обрезает длину', () => {
    expect(normalizeTitle('  Купить   молоко \n ')).toBe('Купить молоко');
    expect(normalizeTitle('а'.repeat(MAX_TITLE_LENGTH + 50))).toHaveLength(MAX_TITLE_LENGTH);
    expect(normalizeTitle('   ')).toBe('');
  });
});

describe('splitTitles', () => {
  it('каждая строка становится задачей, пустые отбрасываются', () => {
    expect(splitTitles('Первая\n\n  Вторая  \r\nТретья')).toEqual(['Первая', 'Вторая', 'Третья']);
  });

  it('ограничивает число задач за один ввод', () => {
    const raw = Array.from(
      { length: MAX_TASKS_PER_INPUT + 20 },
      (_, index) => `Задача ${index}`,
    ).join('\n');

    expect(splitTitles(raw)).toHaveLength(MAX_TASKS_PER_INPUT);
  });

  it('пустая строка не даёт задач', () => {
    expect(splitTitles('   \n \n')).toEqual([]);
  });
});

describe('taskStorage', () => {
  beforeEach(async () => {
    await db.tasks.clear();
  });

  it('создаёт задачи с последовательным порядком и возвращает их с id', async () => {
    const created = await addTasks(DAY, ['Первая', 'Вторая']);

    expect(created).toHaveLength(2);
    expect(created.map((task) => task.title)).toEqual(['Первая', 'Вторая']);
    expect(created.map((task) => task.order)).toEqual([1, 2]);
    expect(created.every((task) => typeof task.id === 'number')).toBe(true);
    expect(created.every((task) => task.done === false && task.focusCount === 0)).toBe(true);
  });

  it('новые задачи добавляются в конец дня', async () => {
    await addTasks(DAY, ['Первая']);
    const second = await addTasks(DAY, ['Вторая']);

    expect(second[0].order).toBe(2);
  });

  it('пустой список ничего не создаёт', async () => {
    expect(await addTasks(DAY, ['  ', ''])).toEqual([]);
    expect(await listTasksForDay(DAY)).toEqual([]);
  });

  it('отклоняет некорректный день', async () => {
    await expect(addTasks('не-день', ['Задача'])).rejects.toThrow(RangeError);
  });

  it('отдаёт задачи только своего дня, упорядоченными', async () => {
    await addTasks(DAY, ['Сегодняшняя 1', 'Сегодняшняя 2']);
    await addTasks(OTHER_DAY, ['Вчерашняя']);

    const today = await listTasksForDay(DAY);

    expect(today.map((task) => task.title)).toEqual(['Сегодняшняя 1', 'Сегодняшняя 2']);
    expect(await listTasksForDay(OTHER_DAY)).toHaveLength(1);
    expect(await listTasksForDay('2026-01-01')).toEqual([]);
  });

  it('отметка выполнения ставит и снимает completedAt', async () => {
    const [task] = await addTasks(DAY, ['Задача']);
    const id = task.id as number;

    await setTaskDone(id, true);
    let stored = await getTask(id);
    expect(stored?.done).toBe(true);
    expect(stored?.completedAt).toBeGreaterThan(0);

    await setTaskDone(id, false);
    stored = await getTask(id);
    expect(stored?.done).toBe(false);
    expect(stored?.completedAt).toBeNull();
  });

  it('переименовывает задачу и игнорирует пустое название', async () => {
    const [task] = await addTasks(DAY, ['Старое']);
    const id = task.id as number;

    await renameTask(id, '  Новое   название ');
    expect((await getTask(id))?.title).toBe('Новое название');

    await renameTask(id, '   ');
    expect((await getTask(id))?.title).toBe('Новое название');
  });

  it('удаление возвращает запись, а восстановление сохраняет её id', async () => {
    const [task] = await addTasks(DAY, ['Важная']);
    const id = task.id as number;

    const removed = await deleteTask(id);
    expect(removed?.title).toBe('Важная');
    expect(await getTask(id)).toBeUndefined();

    await restoreTasks([removed as NonNullable<typeof removed>]);

    const restored = await getTask(id);
    expect(restored?.id).toBe(id);
    expect(restored?.title).toBe('Важная');
  });

  it('восстановление пустого списка ничего не делает', async () => {
    await restoreTasks([]);

    expect(await listTasksForDay(DAY)).toEqual([]);
  });

  it('persistOrder перезаписывает порядок', async () => {
    const created = await addTasks(DAY, ['А', 'Б', 'В']);
    const ids = created.map((task) => task.id as number);

    await persistOrder([ids[2], ids[0], ids[1]]);

    const items = await listTasksForDay(DAY);
    expect(items.map((task) => task.title)).toEqual(['В', 'А', 'Б']);
    expect(items.map((task) => task.order)).toEqual([1, 2, 3]);
  });

  it('incrementTaskFocus увеличивает счётчик и возвращает ноль для чужой задачи', async () => {
    const [task] = await addTasks(DAY, ['Задача']);
    const id = task.id as number;

    expect(await incrementTaskFocus(id)).toBe(1);
    expect(await incrementTaskFocus(id)).toBe(2);
    expect((await getTask(id))?.focusCount).toBe(2);
    expect(await incrementTaskFocus(id + 9999)).toBe(0);
  });

  it('moveTaskToDay переносит задачу в конец другого дня', async () => {
    const [moved] = await addTasks(OTHER_DAY, ['Вчерашняя']);
    await addTasks(DAY, ['Сегодняшняя']);

    await moveTaskToDay(moved.id as number, DAY);

    const items = await listTasksForDay(DAY);
    expect(items.map((task) => task.title)).toEqual(['Сегодняшняя', 'Вчерашняя']);
    expect(items[1].day).toBe(DAY);
    expect(await listTasksForDay(OTHER_DAY)).toEqual([]);
  });

  it('listDaySummaries группирует по дням и сортирует от новых к старым', async () => {
    await addTasks(DAY, ['Раз', 'Два']);
    await addTasks(OTHER_DAY, ['Три']);
    const created = await listTasksForDay(OTHER_DAY);
    await setTaskDone(created[0].id as number, true);

    const summaries = await listDaySummaries();

    expect(summaries).toEqual([
      { day: DAY, total: 2, done: 0 },
      { day: OTHER_DAY, total: 1, done: 1 },
    ]);
  });
});

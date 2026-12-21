import 'fake-indexeddb/auto';
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import { ACTIVE_TASK_STORAGE_KEY } from '../lib/activeTaskStorage';
import { toDayKey } from '@/shared/lib/day';
import { addTasks, listTasksForDay } from '../lib/taskStorage';
import { useTasksStore } from './tasksStore';

const TODAY = toDayKey();

function resetStore(): void {
  useTasksStore.setState({
    today: TODAY,
    day: TODAY,
    items: [],
    summaries: [],
    status: 'idle',
    error: null,
    showHistory: false,
    removed: [],
    activeTaskId: null,
    activeTask: null,
  });
}

async function seed(titles: string[], day: string = TODAY): Promise<number[]> {
  const created = await addTasks(day, titles);

  return created.map((task) => task.id as number);
}

describe('tasksStore', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    window.localStorage.clear();
    resetStore();
  });

  it('загружает задачи текущего дня', async () => {
    await seed(['Первая', 'Вторая']);

    await act(async () => {
      await useTasksStore.getState().load();
    });

    const state = useTasksStore.getState();
    expect(state.status).toBe('ready');
    expect(state.items.map((task) => task.title)).toEqual(['Первая', 'Вторая']);
  });

  it('addFromText создаёт несколько задач и очищает поле', async () => {
    let added = 0;

    await act(async () => {
      added = await useTasksStore.getState().addFromText('Раз\nДва\n\nТри');
    });

    expect(added).toBe(3);
    expect(useTasksStore.getState().items).toHaveLength(3);
  });

  it('addFromText с пустым текстом ничего не создаёт', async () => {
    let added = -1;

    await act(async () => {
      added = await useTasksStore.getState().addFromText('  \n ');
    });

    expect(added).toBe(0);
    expect(useTasksStore.getState().items).toEqual([]);
  });

  it('toggle отмечает выполнение', async () => {
    const [id] = await seed(['Задача']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    await act(async () => {
      await useTasksStore.getState().toggle(id);
    });

    expect(useTasksStore.getState().items[0].done).toBe(true);
    expect((await db.tasks.get(id))?.done).toBe(true);
  });

  it('выполнение активной задачи снимает её с активной', async () => {
    const [id] = await seed(['Задача']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    await act(async () => {
      await useTasksStore.getState().setActive(id);
    });
    expect(useTasksStore.getState().activeTask?.id).toBe(id);

    await act(async () => {
      await useTasksStore.getState().toggle(id);
    });

    expect(useTasksStore.getState().activeTaskId).toBeNull();
    expect(window.localStorage.getItem(ACTIVE_TASK_STORAGE_KEY)).toBeNull();
  });

  it('remove прячет задачу и кладёт её в буфер отмены', async () => {
    const [id] = await seed(['Задача']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    await act(async () => {
      await useTasksStore.getState().remove(id);
    });

    const state = useTasksStore.getState();
    expect(state.items).toHaveLength(0);
    expect(state.removed).toHaveLength(1);
    expect(await db.tasks.get(id)).toBeUndefined();
  });

  it('undoRemove возвращает удалённую задачу на место', async () => {
    const [id] = await seed(['Задача']);
    await act(async () => {
      await useTasksStore.getState().load();
    });
    await act(async () => {
      await useTasksStore.getState().remove(id);
    });

    await act(async () => {
      await useTasksStore.getState().undoRemove();
    });

    const state = useTasksStore.getState();
    expect(state.removed).toHaveLength(0);
    expect(state.items.map((task) => task.id)).toEqual([id]);
    expect((await db.tasks.get(id))?.title).toBe('Задача');
  });

  it('discardRemoved убирает плашку отмены', async () => {
    const [id] = await seed(['Задача']);
    await act(async () => {
      await useTasksStore.getState().load();
    });
    await act(async () => {
      await useTasksStore.getState().remove(id);
    });

    act(() => {
      useTasksStore.getState().discardRemoved();
    });

    expect(useTasksStore.getState().removed).toHaveLength(0);
  });

  it('rename обновляет название в списке и в хранилище', async () => {
    const [id] = await seed(['Старое']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    await act(async () => {
      await useTasksStore.getState().rename(id, '  Новое  ');
    });

    expect(useTasksStore.getState().items[0].title).toBe('Новое');
    expect((await db.tasks.get(id))?.title).toBe('Новое');
  });

  it('moveByOffset меняет порядок и сохраняет его', async () => {
    const [first, second] = await seed(['Первая', 'Вторая']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    await act(async () => {
      await useTasksStore.getState().moveByOffset(first, 1);
    });

    expect(useTasksStore.getState().items.map((task) => task.title)).toEqual(['Вторая', 'Первая']);

    const stored = await listTasksForDay(TODAY);
    expect(stored.map((task) => task.id)).toEqual([second, first]);
    expect(stored.map((task) => task.order)).toEqual([1, 2]);
  });

  it('moveByOffset не выводит задачу за границы списка', async () => {
    const [first] = await seed(['Первая', 'Вторая']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    await act(async () => {
      await useTasksStore.getState().moveByOffset(first, -1);
    });

    expect(useTasksStore.getState().items[0].id).toBe(first);
  });

  it('reorder принимает новый порядок целиком', async () => {
    await seed(['А', 'Б', 'В']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    const items = useTasksStore.getState().items;

    await act(async () => {
      await useTasksStore.getState().reorder([items[2], items[1], items[0]]);
    });

    expect(useTasksStore.getState().items.map((task) => task.title)).toEqual(['В', 'Б', 'А']);
  });

  it('setActive запоминает указатель в localStorage', async () => {
    const [id] = await seed(['Задача']);

    await act(async () => {
      await useTasksStore.getState().setActive(id);
    });

    expect(useTasksStore.getState().activeTask?.id).toBe(id);
    expect(window.localStorage.getItem(ACTIVE_TASK_STORAGE_KEY)).toBe(String(id));
  });

  it('setActive игнорирует выполненную задачу', async () => {
    const [id] = await seed(['Задача']);

    await act(async () => {
      await useTasksStore.getState().load();
    });
    await act(async () => {
      await useTasksStore.getState().toggle(id);
    });

    await act(async () => {
      await useTasksStore.getState().setActive(id);
    });

    expect(useTasksStore.getState().activeTask).toBeNull();
    expect(useTasksStore.getState().activeTaskId).toBeNull();
    expect(window.localStorage.getItem(ACTIVE_TASK_STORAGE_KEY)).toBeNull();
  });

  it('registerCompletedFocus увеличивает счётчик активной задачи', async () => {
    const [id] = await seed(['Задача']);
    await act(async () => {
      await useTasksStore.getState().load();
    });
    await act(async () => {
      await useTasksStore.getState().setActive(id);
    });

    await act(async () => {
      await useTasksStore.getState().registerCompletedFocus();
      await useTasksStore.getState().registerCompletedFocus();
    });

    expect(useTasksStore.getState().items[0].focusCount).toBe(2);
    expect((await db.tasks.get(id))?.focusCount).toBe(2);
  });

  it('без активной задачи счётчик не меняется', async () => {
    await seed(['Задача']);
    await act(async () => {
      await useTasksStore.getState().load();
    });

    await act(async () => {
      await useTasksStore.getState().registerCompletedFocus();
    });

    expect(useTasksStore.getState().items[0].focusCount).toBe(0);
  });

  it('selectDay переключает просматриваемый день', async () => {
    await seed(['Сегодняшняя'], TODAY);
    await seed(['Вчерашняя'], '2020-01-02');

    await act(async () => {
      await useTasksStore.getState().selectDay('2020-01-02');
    });

    expect(useTasksStore.getState().day).toBe('2020-01-02');
    expect(useTasksStore.getState().items.map((task) => task.title)).toEqual(['Вчерашняя']);
  });

  it('moveToToday переносит задачу и возвращает к сегодняшнему дню', async () => {
    const [id] = await seed(['Вчерашняя'], '2020-01-02');

    await act(async () => {
      await useTasksStore.getState().selectDay('2020-01-02');
    });
    await act(async () => {
      await useTasksStore.getState().setShowHistory(true);
    });

    await act(async () => {
      await useTasksStore.getState().moveToToday(id);
    });

    const state = useTasksStore.getState();
    expect(state.day).toBe(TODAY);
    expect(state.showHistory).toBe(false);
    expect(state.items.map((task) => task.title)).toEqual(['Вчерашняя']);
  });

  it('setShowHistory подгружает сводки по дням', async () => {
    await seed(['Раз'], TODAY);
    await seed(['Два'], '2020-01-02');

    await act(async () => {
      await useTasksStore.getState().setShowHistory(true);
    });

    const summaries = useTasksStore.getState().summaries;
    expect(summaries).toHaveLength(2);
    expect(summaries[0].day).toBe(TODAY);
    expect(summaries[1].day).toBe('2020-01-02');
  });

  it('refreshToday переводит список на новый день, если открыт сегодняшний', async () => {
    useTasksStore.setState({ today: '2020-01-01', day: '2020-01-01' });

    await act(async () => {
      useTasksStore.getState().refreshToday();
      await Promise.resolve();
    });

    expect(useTasksStore.getState().today).toBe(TODAY);
    expect(useTasksStore.getState().day).toBe(TODAY);
  });

  it('refreshToday не уводит просмотр истории на новый день', async () => {
    useTasksStore.setState({ today: '2020-01-01', day: '2019-12-31' });

    act(() => {
      useTasksStore.getState().refreshToday();
    });

    expect(useTasksStore.getState().day).toBe('2019-12-31');
  });
});

import 'fake-indexeddb/auto';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { emitTimerEvents } from '@/features/timer/lib/timerEvents';
import { db } from '@/shared/db/database';
import { toDayKey } from '@/shared/lib/day';
import { useTasksStore } from '../store/tasksStore';
import { useFocusCounting } from './useFocusCounting';

const TODAY = toDayKey();

async function flush(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}

describe('useFocusCounting', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    window.localStorage.clear();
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
  });

  it('считает фокус по активной задаче', async () => {
    await act(async () => {
      await useTasksStore.getState().addFromText('Задача');
    });

    const id = useTasksStore.getState().items[0].id as number;

    await act(async () => {
      await useTasksStore.getState().setActive(id);
    });

    const { unmount } = renderHook(() => useFocusCounting());

    act(() => {
      emitTimerEvents([{ type: 'phaseCompleted', phase: 'focus', at: Date.now() }]);
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(useTasksStore.getState().items[0].focusCount).toBe(1);
    expect((await db.tasks.get(id))?.focusCount).toBe(1);

    unmount();
  });

  it('не считает завершение перерыва', async () => {
    await act(async () => {
      await useTasksStore.getState().addFromText('Задача');
    });

    const id = useTasksStore.getState().items[0].id as number;

    await act(async () => {
      await useTasksStore.getState().setActive(id);
    });

    const { unmount } = renderHook(() => useFocusCounting());

    act(() => {
      emitTimerEvents([{ type: 'phaseCompleted', phase: 'shortBreak', at: Date.now() }]);
    });
    await flush();

    expect(useTasksStore.getState().items[0].focusCount).toBe(0);

    unmount();
  });

  it('без активной задачи счётчик не меняется', async () => {
    await act(async () => {
      await useTasksStore.getState().addFromText('Задача');
    });

    const { unmount } = renderHook(() => useFocusCounting());

    act(() => {
      emitTimerEvents([{ type: 'phaseCompleted', phase: 'focus', at: Date.now() }]);
    });
    await flush();

    expect(useTasksStore.getState().items[0].focusCount).toBe(0);

    unmount();
  });

  it('после размонтирования события игнорируются', async () => {
    await act(async () => {
      await useTasksStore.getState().addFromText('Задача');
    });

    const id = useTasksStore.getState().items[0].id as number;

    await act(async () => {
      await useTasksStore.getState().setActive(id);
    });

    const { unmount } = renderHook(() => useFocusCounting());
    unmount();

    act(() => {
      emitTimerEvents([{ type: 'phaseCompleted', phase: 'focus', at: Date.now() }]);
    });
    await flush();

    expect(useTasksStore.getState().items[0].focusCount).toBe(0);
  });
});

import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TIMER_SETTINGS } from '../lib/timerEngine';
import { useTimerStore } from '../store/timerStore';
import { useTimerTicker } from './useTimerTicker';

const MIN = 60_000;
const t0 = new Date('2026-12-14T12:00:00Z').getTime();

describe('useTimerTicker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(t0);
    window.localStorage.clear();

    const store = useTimerStore.getState();
    store.updateSettings({ ...DEFAULT_TIMER_SETTINGS });
    store.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('тикает по интервалу и продвигает отсчёт', () => {
    renderHook(() => useTimerTicker(100));
    useTimerStore.getState().start();

    vi.advanceTimersByTime(1000);

    expect(useTimerStore.getState().remainingMs).toBe(25 * MIN - 1000);
  });

  it('завершает фазу, даже если тики приходили редко (фоновая вкладка)', () => {
    renderHook(() => useTimerTicker(100));
    useTimerStore.getState().start();

    vi.setSystemTime(t0 + 26 * MIN);
    vi.advanceTimersByTime(100);

    expect(useTimerStore.getState().phase).toBe('shortBreak');
    expect(useTimerStore.getState().completedFocusTotal).toBe(1);
  });

  it('пересчитывает состояние сразу при возврате во вкладку', () => {
    renderHook(() => useTimerTicker(100));
    useTimerStore.getState().start();

    vi.setSystemTime(t0 + 25 * MIN);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(useTimerStore.getState().phase).toBe('shortBreak');
  });

  it('после размонтирования перестаёт тикать', () => {
    const { unmount } = renderHook(() => useTimerTicker(100));
    useTimerStore.getState().start();

    vi.advanceTimersByTime(500);
    unmount();

    const remainingAfterUnmount = useTimerStore.getState().remainingMs;
    vi.advanceTimersByTime(2000);

    expect(useTimerStore.getState().remainingMs).toBe(remainingAfterUnmount);
  });
});

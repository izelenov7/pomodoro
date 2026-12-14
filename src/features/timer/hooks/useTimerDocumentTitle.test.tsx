import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TIMER_SETTINGS } from '../lib/timerEngine';
import { useTimerStore } from '../store/timerStore';
import { useTimerDocumentTitle } from './useTimerDocumentTitle';

const MIN = 60_000;
const t0 = new Date('2026-12-14T17:00:00Z').getTime();

describe('useTimerDocumentTitle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(t0);
    window.localStorage.clear();
    document.title = 'Помодоро';

    const store = useTimerStore.getState();
    store.updateSettings({ ...DEFAULT_TIMER_SETTINGS });
    store.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('в покое показывает только название приложения', () => {
    renderHook(() => useTimerDocumentTitle());

    expect(document.title).toBe('Помодоро');
  });

  it('во время работы показывает остаток и фазу', () => {
    renderHook(() => useTimerDocumentTitle());

    act(() => {
      useTimerStore.getState().start();
    });

    expect(document.title).toBe('25:00 · Фокус — Помодоро');
  });

  it('обновляет остаток по ходу отсчёта', () => {
    renderHook(() => useTimerDocumentTitle());

    act(() => {
      useTimerStore.getState().start();
      useTimerStore.getState().tick(t0 + MIN);
    });

    expect(document.title).toBe('24:00 · Фокус — Помодоро');
  });

  it('отмечает паузу', () => {
    renderHook(() => useTimerDocumentTitle());

    act(() => {
      useTimerStore.getState().start();
      useTimerStore.getState().pause();
    });

    expect(document.title).toBe('25:00 · Фокус (пауза) — Помодоро');
  });

  it('показывает фазу перерыва после завершения фокуса', () => {
    renderHook(() => useTimerDocumentTitle());

    act(() => {
      useTimerStore.getState().start();
      useTimerStore.getState().tick(t0 + 25 * MIN);
    });

    expect(document.title).toBe('05:00 · Короткий перерыв — Помодоро');
  });

  it('после сброса возвращает название приложения', () => {
    renderHook(() => useTimerDocumentTitle());

    act(() => {
      useTimerStore.getState().start();
      useTimerStore.getState().reset();
    });

    expect(document.title).toBe('Помодоро');
  });
});

import { act, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TIMER_SETTINGS } from '../lib/timerEngine';
import { useTimerStore } from '../store/timerStore';
import { useTimerHotkeys } from './useTimerHotkeys';

const t0 = new Date('2026-12-14T16:00:00Z').getTime();

function key(code: string, init: KeyboardEventInit = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...init });
}

describe('useTimerHotkeys', () => {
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

  it('пробел запускает, ставит на паузу и продолжает', () => {
    renderHook(() => useTimerHotkeys());

    act(() => {
      window.dispatchEvent(key('Space'));
    });
    expect(useTimerStore.getState().status).toBe('running');

    act(() => {
      window.dispatchEvent(key('Space'));
    });
    expect(useTimerStore.getState().status).toBe('paused');

    act(() => {
      window.dispatchEvent(key('Space'));
    });
    expect(useTimerStore.getState().status).toBe('running');
  });

  it('S пропускает фазу, R сбрасывает таймер', () => {
    renderHook(() => useTimerHotkeys());

    act(() => {
      window.dispatchEvent(key('Space'));
      window.dispatchEvent(key('KeyS'));
    });
    expect(useTimerStore.getState().phase).toBe('shortBreak');

    act(() => {
      window.dispatchEvent(key('KeyR'));
    });

    const state = useTimerStore.getState();
    expect(state.phase).toBe('focus');
    expect(state.status).toBe('idle');
  });

  it('не срабатывает, когда пользователь печатает в поле', () => {
    const { getByRole } = render(<input aria-label="Заметка" />);
    renderHook(() => useTimerHotkeys());

    const input = getByRole('textbox');
    input.focus();

    act(() => {
      input.dispatchEvent(key('Space'));
      input.dispatchEvent(key('KeyS'));
    });

    expect(useTimerStore.getState().status).toBe('idle');
  });

  it('оставляет пробел кнопкам, чтобы не было двойного срабатывания', () => {
    const { getByRole } = render(<button type="button">Кнопка</button>);
    renderHook(() => useTimerHotkeys());

    const button = getByRole('button');
    button.focus();

    act(() => {
      button.dispatchEvent(key('Space'));
    });

    expect(useTimerStore.getState().status).toBe('idle');
  });

  it('игнорирует сочетания с модификаторами', () => {
    renderHook(() => useTimerHotkeys());

    act(() => {
      window.dispatchEvent(key('Space'));
    });
    expect(useTimerStore.getState().status).toBe('running');

    act(() => {
      window.dispatchEvent(key('KeyR', { ctrlKey: true }));
    });
    expect(useTimerStore.getState().status).toBe('running');
  });

  it('после размонтирования перестаёт реагировать на клавиши', () => {
    const { unmount } = renderHook(() => useTimerHotkeys());
    unmount();

    act(() => {
      window.dispatchEvent(key('Space'));
    });

    expect(useTimerStore.getState().status).toBe('idle');
  });
});

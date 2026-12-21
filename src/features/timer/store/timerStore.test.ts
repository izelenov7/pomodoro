import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIMER_SETTINGS_STORAGE_KEY } from '../lib/settingsStorage';
import { TIMER_STATE_STORAGE_KEY } from '../lib/stateStorage';
import { DEFAULT_TIMER_SETTINGS, type TimerEvent } from '../lib/timerEngine';
import { onTimerEvent } from '../lib/timerEvents';
import { useTimerStore } from './timerStore';

const MIN = 60_000;
const t0 = new Date('2026-12-14T10:00:00Z').getTime();

describe('timerStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(t0);
    window.localStorage.clear();

    const store = useTimerStore.getState();
    store.updateSettings({ ...DEFAULT_TIMER_SETTINGS, cyclesUntilLongBreak: 2 });
    store.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('в покое показывает полную длительность фокуса', () => {
    const state = useTimerStore.getState();

    expect(state.status).toBe('idle');
    expect(state.phase).toBe('focus');
    expect(state.remainingMs).toBe(25 * MIN);
  });

  it('start задаёт endsAt от текущего момента', () => {
    useTimerStore.getState().start();

    const state = useTimerStore.getState();
    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(t0 + 25 * MIN);
  });

  it('тик уменьшает остаток, а по окончании фазы переводит дальше и шлёт события', () => {
    const received: TimerEvent[] = [];
    const unsubscribe = onTimerEvent((event) => received.push(event));

    useTimerStore.getState().start();
    useTimerStore.getState().tick(t0 + 10 * MIN);
    expect(useTimerStore.getState().remainingMs).toBe(15 * MIN);

    useTimerStore.getState().tick(t0 + 25 * MIN);

    const state = useTimerStore.getState();
    expect(state.phase).toBe('shortBreak');
    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(t0 + 25 * MIN + 5 * MIN);
    expect(state.completedFocusTotal).toBe(1);
    expect(received.map((event) => event.type)).toEqual([
      'phaseStarted',
      'phaseCompleted',
      'phaseStarted',
    ]);

    unsubscribe();
    useTimerStore.getState().tick(t0 + 26 * MIN);
    expect(received).toHaveLength(3);
  });

  it('пауза не тратит время, продолжение пересчитывает endsAt', () => {
    useTimerStore.getState().start();
    useTimerStore.getState().tick(t0 + 10 * MIN);

    vi.setSystemTime(t0 + 10 * MIN);
    useTimerStore.getState().pause();

    const paused = useTimerStore.getState();
    expect(paused.status).toBe('paused');
    expect(paused.endsAt).toBeNull();
    expect(paused.remainingMs).toBe(15 * MIN);

    vi.setSystemTime(t0 + 3 * 60 * MIN);
    useTimerStore.getState().resume();

    const resumed = useTimerStore.getState();
    expect(resumed.status).toBe('running');
    expect(resumed.endsAt).toBe(t0 + 3 * 60 * MIN + 15 * MIN);
  });

  it('reset возвращает в исходное состояние и обнуляет счётчики', () => {
    useTimerStore.getState().start();
    useTimerStore.getState().tick(t0 + 25 * MIN);
    expect(useTimerStore.getState().completedFocusTotal).toBe(1);

    useTimerStore.getState().reset();

    const state = useTimerStore.getState();
    expect(state.status).toBe('idle');
    expect(state.phase).toBe('focus');
    expect(state.remainingMs).toBe(25 * MIN);
    expect(state.completedFocusCycles).toBe(0);
    expect(state.completedFocusTotal).toBe(0);
  });

  it('skip переводит в короткий перерыв без засчёта цикла', () => {
    useTimerStore.getState().start();
    useTimerStore.getState().skip();

    const state = useTimerStore.getState();
    expect(state.phase).toBe('shortBreak');
    expect(state.completedFocusTotal).toBe(0);
    expect(state.completedFocusCycles).toBe(0);
  });

  it('updateSettings нормализует значения, пересчитывает остаток и пишет в localStorage', () => {
    useTimerStore.getState().updateSettings({ focusMinutes: 50 });

    expect(useTimerStore.getState().remainingMs).toBe(50 * MIN);
    expect(
      JSON.parse(window.localStorage.getItem(TIMER_SETTINGS_STORAGE_KEY) ?? '{}').focusMinutes,
    ).toBe(50);

    useTimerStore.getState().updateSettings({ focusMinutes: 10_000 });
    expect(useTimerStore.getState().settings.focusMinutes).toBe(180);

    useTimerStore.getState().updateSettings({ cyclesUntilLongBreak: 0 });
    expect(useTimerStore.getState().settings.cyclesUntilLongBreak).toBe(1);
  });

  it('меняет поведение перехода фаз при выключенном автостарте', () => {
    useTimerStore.getState().updateSettings({ autoStartNextPhase: false });
    useTimerStore.getState().start();
    useTimerStore.getState().tick(t0 + 25 * MIN);

    const state = useTimerStore.getState();
    expect(state.phase).toBe('shortBreak');
    expect(state.status).toBe('idle');
    expect(state.remainingMs).toBe(5 * MIN);
  });

  it('при инициализации восстанавливает настройки из localStorage', async () => {
    window.localStorage.setItem(
      TIMER_SETTINGS_STORAGE_KEY,
      JSON.stringify({ focusMinutes: 50, cyclesUntilLongBreak: 3 }),
    );

    vi.resetModules();
    const fresh = await import('./timerStore');
    const state = fresh.useTimerStore.getState();

    expect(state.settings.focusMinutes).toBe(50);
    expect(state.settings.cyclesUntilLongBreak).toBe(3);
    expect(state.remainingMs).toBe(50 * MIN);
  });

  it('сохраняет состояние в localStorage при действиях', () => {
    useTimerStore.getState().start();

    const saved = JSON.parse(window.localStorage.getItem(TIMER_STATE_STORAGE_KEY) ?? '{}');

    expect(saved.status).toBe('running');
    expect(saved.endsAt).toBe(t0 + 25 * MIN);
    expect(saved.nowMs).toBeUndefined();
  });

  it('при инициализации восстанавливает идущий таймер из localStorage', async () => {
    window.localStorage.setItem(
      TIMER_STATE_STORAGE_KEY,
      JSON.stringify({
        status: 'running',
        phase: 'focus',
        endsAt: t0 + 10 * MIN,
        remainingMs: null,
        completedFocusCycles: 1,
        completedFocusTotal: 5,
      }),
    );

    vi.resetModules();
    const fresh = await import('./timerStore');
    const state = fresh.useTimerStore.getState();

    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(t0 + 10 * MIN);
    expect(state.remainingMs).toBe(10 * MIN);
    expect(state.completedFocusCycles).toBe(1);
    expect(state.completedFocusTotal).toBe(5);
  });

  it('восстановленное состояние в покое пересчитывается под актуальные настройки', async () => {
    window.localStorage.setItem(
      TIMER_SETTINGS_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_TIMER_SETTINGS, focusMinutes: 50 }),
    );
    window.localStorage.setItem(
      TIMER_STATE_STORAGE_KEY,
      JSON.stringify({
        status: 'idle',
        phase: 'focus',
        endsAt: null,
        remainingMs: 10 * MIN,
        completedFocusCycles: 0,
        completedFocusTotal: 2,
      }),
    );

    vi.resetModules();
    const fresh = await import('./timerStore');
    const state = fresh.useTimerStore.getState();

    expect(state.remainingMs).toBe(50 * MIN);
    expect(state.completedFocusTotal).toBe(2);
  });

  it('битое сохранённое состояние игнорируется — старт с чистого листа', async () => {
    window.localStorage.setItem(TIMER_STATE_STORAGE_KEY, '{"status":"broken"}');

    vi.resetModules();
    const fresh = await import('./timerStore');
    const state = fresh.useTimerStore.getState();

    expect(state.status).toBe('idle');
    expect(state.phase).toBe('focus');
    expect(state.completedFocusTotal).toBe(0);
  });
});

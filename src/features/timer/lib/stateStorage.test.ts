import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TIMER_STATE_STORAGE_KEY,
  loadTimerState,
  normalizeTimerState,
  saveTimerState,
} from './stateStorage';
import { DEFAULT_TIMER_SETTINGS, type TimerState } from './timerEngine';

const MIN = 60_000;
const t0 = new Date('2026-12-21T10:00:00Z').getTime();

function stateWith(patch: Partial<TimerState> = {}): TimerState {
  return {
    status: 'idle',
    phase: 'focus',
    endsAt: null,
    remainingMs: 25 * MIN,
    completedFocusCycles: 0,
    completedFocusTotal: 0,
    nowMs: t0,
    ...patch,
  };
}

function stored(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(TIMER_STATE_STORAGE_KEY) ?? 'null');
}

describe('stateStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('normalizeTimerState', () => {
    it('идущий таймер: остаток пересчитывается из endsAt относительно now', () => {
      const state = normalizeTimerState(
        { status: 'running', phase: 'focus', endsAt: t0 + 10 * MIN, remainingMs: null },
        DEFAULT_TIMER_SETTINGS,
        t0,
      );

      expect(state).toEqual(
        expect.objectContaining({
          status: 'running',
          phase: 'focus',
          endsAt: t0 + 10 * MIN,
          remainingMs: 10 * MIN,
          nowMs: t0,
        }),
      );
    });

    it('истёкший endsAt даёт нулевой остаток — фазу завершит первый тик', () => {
      const state = normalizeTimerState(
        { status: 'running', phase: 'focus', endsAt: t0 - 5 * MIN },
        DEFAULT_TIMER_SETTINGS,
        t0,
      );

      expect(state?.remainingMs).toBe(0);
      expect(state?.status).toBe('running');
    });

    it('running без валидного endsAt — битое состояние', () => {
      expect(
        normalizeTimerState({ status: 'running', phase: 'focus' }, DEFAULT_TIMER_SETTINGS, t0),
      ).toBeNull();
      expect(
        normalizeTimerState(
          { status: 'running', phase: 'focus', endsAt: 'soon' },
          DEFAULT_TIMER_SETTINGS,
          t0,
        ),
      ).toBeNull();
    });

    it('неизвестный статус или фаза — null', () => {
      expect(
        normalizeTimerState({ status: 'flying', phase: 'focus' }, DEFAULT_TIMER_SETTINGS, t0),
      ).toBeNull();
      expect(
        normalizeTimerState({ status: 'idle', phase: 'mega' }, DEFAULT_TIMER_SETTINGS, t0),
      ).toBeNull();
      expect(normalizeTimerState('строка', DEFAULT_TIMER_SETTINGS, t0)).toBeNull();
      expect(normalizeTimerState(null, DEFAULT_TIMER_SETTINGS, t0)).toBeNull();
    });

    it('пауза: остаток зажимается в диапазон фазы, битый заменяется полной длительностью', () => {
      const paused = normalizeTimerState(
        { status: 'paused', phase: 'focus', remainingMs: 40 * MIN },
        DEFAULT_TIMER_SETTINGS,
        t0,
      );
      expect(paused?.remainingMs).toBe(25 * MIN);
      expect(paused?.endsAt).toBeNull();

      const broken = normalizeTimerState(
        { status: 'paused', phase: 'shortBreak', remainingMs: 'много' },
        DEFAULT_TIMER_SETTINGS,
        t0,
      );
      expect(broken?.remainingMs).toBe(5 * MIN);
    });

    it('счётчики циклов: отрицательные и дробные нормализуются', () => {
      const state = normalizeTimerState(
        { status: 'idle', phase: 'focus', completedFocusCycles: -3, completedFocusTotal: 2.7 },
        DEFAULT_TIMER_SETTINGS,
        t0,
      );

      expect(state?.completedFocusCycles).toBe(0);
      expect(state?.completedFocusTotal).toBe(2);
    });
  });

  describe('loadTimerState', () => {
    it('без записи и при битом JSON возвращает null', () => {
      expect(loadTimerState(DEFAULT_TIMER_SETTINGS, t0)).toBeNull();

      window.localStorage.setItem(TIMER_STATE_STORAGE_KEY, '{не json');
      expect(loadTimerState(DEFAULT_TIMER_SETTINGS, t0)).toBeNull();
    });

    it('читает сохранённое состояние', () => {
      window.localStorage.setItem(
        TIMER_STATE_STORAGE_KEY,
        JSON.stringify({
          status: 'paused',
          phase: 'longBreak',
          endsAt: null,
          remainingMs: 7 * MIN,
          completedFocusCycles: 2,
          completedFocusTotal: 9,
        }),
      );

      const state = loadTimerState(DEFAULT_TIMER_SETTINGS, t0);

      expect(state).toEqual(
        expect.objectContaining({
          status: 'paused',
          phase: 'longBreak',
          remainingMs: 7 * MIN,
          completedFocusCycles: 2,
          completedFocusTotal: 9,
        }),
      );
    });
  });

  describe('saveTimerState', () => {
    it('пишет состояние без nowMs; у идущего — endsAt и null вместо остатка', () => {
      saveTimerState(
        stateWith({ status: 'running', endsAt: t0 + 25 * MIN, remainingMs: 20 * MIN, nowMs: t0 }),
      );

      expect(stored()).toEqual({
        status: 'running',
        phase: 'focus',
        endsAt: t0 + 25 * MIN,
        remainingMs: null,
        completedFocusCycles: 0,
        completedFocusTotal: 0,
      });
    });

    it('тики идущего таймера не вызывают повторную запись', () => {
      // Шпион именно на прототипе: localStorage в jsdom — прокси, и defineProperty на
      // экземпляре проваливается в именованные свойства хранилища, а не перехватывает метод
      const setItem = vi.spyOn(Storage.prototype, 'setItem');
      const running = stateWith({ status: 'running', endsAt: t0 + 25 * MIN });

      saveTimerState(running);
      expect(setItem).toHaveBeenCalledTimes(1);

      // Тик меняет только remainingMs и nowMs, а они у running не сохраняются
      saveTimerState({ ...running, remainingMs: 24 * MIN, nowMs: t0 + MIN });
      saveTimerState({ ...running, remainingMs: 23 * MIN, nowMs: t0 + 2 * MIN });
      expect(setItem).toHaveBeenCalledTimes(1);
    });

    it('реальный переход перезаписывает состояние', () => {
      saveTimerState(stateWith({ status: 'running', endsAt: t0 + 25 * MIN }));
      saveTimerState(stateWith({ status: 'paused', endsAt: null, remainingMs: 15 * MIN }));

      expect(stored()).toMatchObject({ status: 'paused', endsAt: null, remainingMs: 15 * MIN });
    });
  });
});

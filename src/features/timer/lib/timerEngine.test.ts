import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIMER_SETTINGS,
  applySettings,
  createInitialTimerState,
  formatClock,
  nextPhaseAfterCompletion,
  pauseState,
  phaseDurationMs,
  remainingMsOf,
  resetState,
  skipState,
  startState,
  tickState,
  type TimerSettings,
  type TimerState,
} from './timerEngine';

const MIN = 60_000;
const t0 = 1_765_700_000_000;

const settings: TimerSettings = {
  ...DEFAULT_TIMER_SETTINGS,
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesUntilLongBreak: 2,
};

function runningFocus(overrides: Partial<TimerState> = {}): TimerState {
  return {
    status: 'running',
    phase: 'focus',
    endsAt: t0 + 25 * MIN,
    remainingMs: 25 * MIN,
    completedFocusCycles: 0,
    completedFocusTotal: 0,
    nowMs: t0,
    ...overrides,
  };
}

describe('phaseDurationMs', () => {
  it('считает длительность каждой фазы из настроек', () => {
    expect(phaseDurationMs('focus', settings)).toBe(25 * MIN);
    expect(phaseDurationMs('shortBreak', settings)).toBe(5 * MIN);
    expect(phaseDurationMs('longBreak', settings)).toBe(15 * MIN);
  });

  it('округляет дробные минуты до миллисекунд', () => {
    expect(phaseDurationMs('focus', { ...settings, focusMinutes: 0.1 })).toBe(6000);
  });
});

describe('formatClock', () => {
  it('форматирует остаток в mm:ss с округлением вверх до секунды', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(1000)).toBe('00:01');
    expect(formatClock(59_999)).toBe('01:00');
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(90 * MIN + 5000)).toBe('90:05');
  });

  it('не показывает отрицательное время', () => {
    expect(formatClock(-5000)).toBe('00:00');
  });
});

describe('createInitialTimerState', () => {
  it('создаёт состояние покоя на фазе фокуса', () => {
    const state = createInitialTimerState(settings, t0);

    expect(state).toEqual({
      status: 'idle',
      phase: 'focus',
      endsAt: null,
      remainingMs: 25 * MIN,
      completedFocusCycles: 0,
      completedFocusTotal: 0,
      nowMs: t0,
    });
  });
});

describe('remainingMsOf', () => {
  it('в работе считает остаток от endsAt и текущего момента', () => {
    const state = runningFocus({ nowMs: t0 + 5 * MIN });

    expect(remainingMsOf(state)).toBe(20 * MIN);
  });

  it('в паузе отдаёт сохранённый остаток', () => {
    const state = runningFocus({ status: 'paused', endsAt: null, remainingMs: 7 * MIN });

    expect(remainingMsOf(state)).toBe(7 * MIN);
  });
});

describe('nextPhaseAfterCompletion', () => {
  it('после фокуса ведёт в короткий перерыв, пока цикл не заполнен', () => {
    expect(nextPhaseAfterCompletion('focus', 0, settings)).toBe('shortBreak');
  });

  it('после последнего фокуса цикла ведёт в длинный перерыв', () => {
    expect(nextPhaseAfterCompletion('focus', 1, settings)).toBe('longBreak');
  });

  it('после любого перерыва возвращает фокус', () => {
    expect(nextPhaseAfterCompletion('shortBreak', 1, settings)).toBe('focus');
    expect(nextPhaseAfterCompletion('longBreak', 0, settings)).toBe('focus');
  });
});

describe('startState', () => {
  it('из покоя запускает фазу на полную длительность', () => {
    const idle = createInitialTimerState(settings, t0);
    const { state, events } = startState(idle, settings, t0);

    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(t0 + 25 * MIN);
    expect(events).toEqual([{ type: 'phaseStarted', phase: 'focus', at: t0 }]);
  });

  it('из паузы продолжает с сохранённым остатком', () => {
    const paused = runningFocus({ status: 'paused', endsAt: null, remainingMs: 9 * MIN });
    const { state } = startState(paused, settings, t0 + MIN);

    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(t0 + MIN + 9 * MIN);
  });

  it('повторный старт во время работы ничего не меняет', () => {
    const { state, events } = startState(runningFocus(), settings, t0 + MIN);

    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(t0 + 25 * MIN);
    expect(events).toEqual([]);
  });
});

describe('pauseState', () => {
  it('сохраняет остаток и сбрасывает endsAt', () => {
    const { state, events } = pauseState(runningFocus(), settings, t0 + 10 * MIN);

    expect(state.status).toBe('paused');
    expect(state.endsAt).toBeNull();
    expect(state.remainingMs).toBe(15 * MIN);
    expect(events).toEqual([]);
  });

  it('в покое ничего не меняет', () => {
    const idle = createInitialTimerState(settings, t0);
    const { state } = pauseState(idle, settings, t0);

    expect(state.status).toBe('idle');
    expect(state.remainingMs).toBe(25 * MIN);
  });
});

describe('tickState', () => {
  it('уменьшает остаток, пока фаза не завершилась', () => {
    const { state, events } = tickState(runningFocus(), settings, t0 + 10 * MIN);

    expect(state.status).toBe('running');
    expect(state.remainingMs).toBe(15 * MIN);
    expect(state.phase).toBe('focus');
    expect(events).toEqual([]);
  });

  it('по завершении фокуса автоматически начинает короткий перерыв', () => {
    const now = t0 + 25 * MIN;
    const { state, events } = tickState(runningFocus(), settings, now);

    expect(state.phase).toBe('shortBreak');
    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(now + 5 * MIN);
    expect(state.completedFocusCycles).toBe(1);
    expect(state.completedFocusTotal).toBe(1);
    expect(events).toEqual([
      { type: 'phaseCompleted', phase: 'focus', at: now },
      { type: 'phaseStarted', phase: 'shortBreak', at: now },
    ]);
  });

  it('после долгого сна завершает только одну фазу, без каскада', () => {
    const now = t0 + 5 * 60 * MIN;
    const { state, events } = tickState(runningFocus(), settings, now);

    expect(state.phase).toBe('shortBreak');
    expect(state.endsAt).toBe(now + 5 * MIN);
    expect(state.completedFocusTotal).toBe(1);
    expect(events).toHaveLength(2);
  });

  it('в паузе обновляет только момент времени', () => {
    const paused = runningFocus({ status: 'paused', endsAt: null, remainingMs: 12 * MIN });
    const { state, events } = tickState(paused, settings, t0 + 40 * MIN);

    expect(state.status).toBe('paused');
    expect(state.remainingMs).toBe(12 * MIN);
    expect(state.nowMs).toBe(t0 + 40 * MIN);
    expect(events).toEqual([]);
  });

  it('без автостарта оставляет следующую фазу в покое', () => {
    const manual: TimerSettings = { ...settings, autoStartNextPhase: false };
    const now = t0 + 25 * MIN;
    const { state, events } = tickState(runningFocus(), manual, now);

    expect(state.phase).toBe('shortBreak');
    expect(state.status).toBe('idle');
    expect(state.endsAt).toBeNull();
    expect(state.remainingMs).toBe(5 * MIN);
    expect(events).toEqual([{ type: 'phaseCompleted', phase: 'focus', at: now }]);
  });
});

describe('счётчик циклов', () => {
  it('проходит фокус - короткий перерыв - фокус - длинный перерыв - фокус', () => {
    const first = tickState(runningFocus(), settings, t0 + 25 * MIN);
    expect(first.state.phase).toBe('shortBreak');
    expect(first.state.completedFocusCycles).toBe(1);

    const t1 = t0 + 25 * MIN;
    const second = tickState(
      { ...first.state, endsAt: t1 + 5 * MIN, remainingMs: 5 * MIN, nowMs: t1 },
      settings,
      t1 + 5 * MIN,
    );
    expect(second.state.phase).toBe('focus');
    expect(second.state.completedFocusCycles).toBe(1);
    expect(second.state.completedFocusTotal).toBe(1);

    const t2 = t1 + 5 * MIN;
    const third = tickState(
      { ...second.state, endsAt: t2 + 25 * MIN, remainingMs: 25 * MIN, nowMs: t2 },
      settings,
      t2 + 25 * MIN,
    );
    expect(third.state.phase).toBe('longBreak');
    expect(third.state.completedFocusCycles).toBe(0);
    expect(third.state.completedFocusTotal).toBe(2);

    const t3 = t2 + 25 * MIN;
    const fourth = tickState(
      { ...third.state, endsAt: t3 + 15 * MIN, remainingMs: 15 * MIN, nowMs: t3 },
      settings,
      t3 + 15 * MIN,
    );
    expect(fourth.state.phase).toBe('focus');
    expect(fourth.state.completedFocusCycles).toBe(0);
    expect(fourth.state.completedFocusTotal).toBe(2);
  });
});

describe('skipState', () => {
  it('после фокуса ведёт в короткий перерыв и не засчитывает цикл', () => {
    const { state, events } = skipState(runningFocus(), settings, t0 + 3 * MIN);

    expect(state.phase).toBe('shortBreak');
    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(t0 + 3 * MIN + 5 * MIN);
    expect(state.completedFocusCycles).toBe(0);
    expect(state.completedFocusTotal).toBe(0);
    expect(events[0]).toEqual({
      type: 'phaseSkipped',
      from: 'focus',
      to: 'shortBreak',
      at: t0 + 3 * MIN,
    });
  });

  it('из перерыва возвращает в фокус', () => {
    const onBreak = runningFocus({
      phase: 'shortBreak',
      endsAt: t0 + 5 * MIN,
      remainingMs: 5 * MIN,
    });
    const { state } = skipState(onBreak, settings, t0 + MIN);

    expect(state.phase).toBe('focus');
    expect(state.remainingMs).toBe(25 * MIN);
  });

  it('без автостарта оставляет пропущенную фазу в покое', () => {
    const manual: TimerSettings = { ...settings, autoStartNextPhase: false };
    const { state, events } = skipState(runningFocus(), manual, t0);

    expect(state.status).toBe('idle');
    expect(state.endsAt).toBeNull();
    expect(events).toHaveLength(1);
  });
});

describe('resetState', () => {
  it('возвращает таймер в исходное состояние и обнуляет счётчики', () => {
    const advanced = tickState(runningFocus(), settings, t0 + 25 * MIN).state;
    const { state, events } = resetState(advanced, settings, t0 + 30 * MIN);

    expect(state).toEqual(createInitialTimerState(settings, t0 + 30 * MIN));
    expect(events).toEqual([]);
  });
});

describe('applySettings', () => {
  it('в покое пересчитывает остаток под новую длительность', () => {
    const idle = createInitialTimerState(settings, t0);
    const state = applySettings(idle, { ...settings, focusMinutes: 50 });

    expect(state.remainingMs).toBe(50 * MIN);
  });

  it('во время работы не трогает текущую фазу', () => {
    const state = applySettings(runningFocus({ nowMs: t0 + 10 * MIN }), {
      ...settings,
      focusMinutes: 50,
    });

    expect(state.endsAt).toBe(t0 + 25 * MIN);
    expect(state.status).toBe('running');
  });
});

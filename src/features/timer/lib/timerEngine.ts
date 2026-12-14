export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused';

export const PHASE_IDS = ['focus', 'shortBreak', 'longBreak'] as const;

export const PHASE_LABELS: Record<TimerPhase, string> = {
  focus: 'Фокус',
  shortBreak: 'Короткий перерыв',
  longBreak: 'Длинный перерыв',
};

export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesUntilLongBreak: number;
  autoStartNextPhase: boolean;
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesUntilLongBreak: 4,
  autoStartNextPhase: true,
};

export interface TimerState {
  status: TimerStatus;
  phase: TimerPhase;
  endsAt: number | null;
  remainingMs: number;
  completedFocusCycles: number;
  completedFocusTotal: number;
  nowMs: number;
}

export type TimerEvent =
  | { type: 'phaseCompleted'; phase: TimerPhase; at: number }
  | { type: 'phaseStarted'; phase: TimerPhase; at: number }
  | { type: 'phaseSkipped'; from: TimerPhase; to: TimerPhase; at: number };

export interface TimerTransition {
  state: TimerState;
  events: TimerEvent[];
}

const MS_IN_MINUTE = 60_000;

export function phaseDurationMs(phase: TimerPhase, settings: TimerSettings): number {
  switch (phase) {
    case 'focus':
      return Math.round(settings.focusMinutes * MS_IN_MINUTE);
    case 'shortBreak':
      return Math.round(settings.shortBreakMinutes * MS_IN_MINUTE);
    case 'longBreak':
      return Math.round(settings.longBreakMinutes * MS_IN_MINUTE);
  }
}

export function createInitialTimerState(settings: TimerSettings, now: number): TimerState {
  return {
    status: 'idle',
    phase: 'focus',
    endsAt: null,
    remainingMs: phaseDurationMs('focus', settings),
    completedFocusCycles: 0,
    completedFocusTotal: 0,
    nowMs: now,
  };
}

export function remainingMsOf(state: TimerState): number {
  if (state.status === 'running' && state.endsAt !== null) {
    return Math.max(0, state.endsAt - state.nowMs);
  }
  return Math.max(0, state.remainingMs);
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function nextPhaseAfterCompletion(
  phase: TimerPhase,
  completedFocusCycles: number,
  settings: TimerSettings,
): TimerPhase {
  if (phase !== 'focus') {
    return 'focus';
  }

  const limit = Math.max(1, Math.trunc(settings.cyclesUntilLongBreak));
  return (completedFocusCycles + 1) % limit === 0 ? 'longBreak' : 'shortBreak';
}

/**
 * Завершившуюся фазу обрабатываем одну, даже если вкладка или система спали дольше нескольких
 * фаз: следующая фаза стартует от текущего момента, а не каскадом по уже истёкшим интервалам.
 * Иначе после пробуждения таймер «прокручивал» бы часы вхолостую и терял смысл уведомления.
 */
export function completePhase(
  state: TimerState,
  settings: TimerSettings,
  now: number,
): TimerTransition {
  const events: TimerEvent[] = [{ type: 'phaseCompleted', phase: state.phase, at: now }];
  const phase = nextPhaseAfterCompletion(state.phase, state.completedFocusCycles, settings);
  const completedFocus = state.phase === 'focus';
  const completedFocusCycles = completedFocus
    ? phase === 'longBreak'
      ? 0
      : state.completedFocusCycles + 1
    : state.completedFocusCycles;
  const remainingMs = phaseDurationMs(phase, settings);
  const autoStart = settings.autoStartNextPhase;

  if (autoStart) {
    events.push({ type: 'phaseStarted', phase, at: now });
  }

  return {
    state: {
      status: autoStart ? 'running' : 'idle',
      phase,
      endsAt: autoStart ? now + remainingMs : null,
      remainingMs,
      completedFocusCycles,
      completedFocusTotal: completedFocus
        ? state.completedFocusTotal + 1
        : state.completedFocusTotal,
      nowMs: now,
    },
    events,
  };
}

export function tickState(
  state: TimerState,
  settings: TimerSettings,
  now: number,
): TimerTransition {
  if (state.status !== 'running' || state.endsAt === null) {
    return { state: { ...state, nowMs: now }, events: [] };
  }

  if (now < state.endsAt) {
    return { state: { ...state, nowMs: now, remainingMs: state.endsAt - now }, events: [] };
  }

  return completePhase(state, settings, now);
}

export function startState(
  state: TimerState,
  settings: TimerSettings,
  now: number,
): TimerTransition {
  if (state.status === 'running') {
    return { state: { ...state, nowMs: now }, events: [] };
  }

  const remainingMs =
    state.remainingMs > 0 ? state.remainingMs : phaseDurationMs(state.phase, settings);

  return {
    state: { ...state, status: 'running', endsAt: now + remainingMs, remainingMs, nowMs: now },
    events: [{ type: 'phaseStarted', phase: state.phase, at: now }],
  };
}

export function pauseState(
  state: TimerState,
  _settings: TimerSettings,
  now: number,
): TimerTransition {
  if (state.status !== 'running' || state.endsAt === null) {
    return { state: { ...state, nowMs: now }, events: [] };
  }

  return {
    state: {
      ...state,
      status: 'paused',
      endsAt: null,
      remainingMs: Math.max(0, state.endsAt - now),
      nowMs: now,
    },
    events: [],
  };
}

/**
 * Пропуск не засчитывает фазу: счётчик циклов не меняется, а после пропущенного фокуса
 * всегда следует короткий перерыв (длинный можно только заработать).
 */
export function skipState(
  state: TimerState,
  settings: TimerSettings,
  now: number,
): TimerTransition {
  const phase: TimerPhase = state.phase === 'focus' ? 'shortBreak' : 'focus';
  const remainingMs = phaseDurationMs(phase, settings);
  const autoStart = settings.autoStartNextPhase;
  const events: TimerEvent[] = [{ type: 'phaseSkipped', from: state.phase, to: phase, at: now }];

  if (autoStart) {
    events.push({ type: 'phaseStarted', phase, at: now });
  }

  return {
    state: {
      ...state,
      status: autoStart ? 'running' : 'idle',
      phase,
      endsAt: autoStart ? now + remainingMs : null,
      remainingMs,
      nowMs: now,
    },
    events,
  };
}

export function resetState(
  _state: TimerState,
  settings: TimerSettings,
  now: number,
): TimerTransition {
  return { state: createInitialTimerState(settings, now), events: [] };
}

export function applySettings(state: TimerState, settings: TimerSettings): TimerState {
  if (state.status === 'idle') {
    return { ...state, remainingMs: phaseDurationMs(state.phase, settings) };
  }

  return state;
}

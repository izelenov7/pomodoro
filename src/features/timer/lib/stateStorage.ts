import {
  PHASE_IDS,
  phaseDurationMs,
  type TimerPhase,
  type TimerSettings,
  type TimerState,
  type TimerStatus,
} from './timerEngine';

export const TIMER_STATE_STORAGE_KEY = 'pomodoro:timer-state';

const STATUSES: readonly TimerStatus[] = ['idle', 'running', 'paused'];

/**
 * Состояние таймера переживает перезагрузку страницы: `endsAt` абсолютен, поэтому идущий отсчёт
 * продолжается, а истёкшую фазу завершит первый же тик после монтирования (со всеми подписчиками —
 * звук и счётчик фокусов к тому моменту уже подключены).
 *
 * У идущего таймера `remainingMs` не сохраняется: он однозначно вычисляется из `endsAt`, а запись
 * не менялась бы между тиками — так сохранение происходит только при реальных переходах.
 */
interface PersistedTimerState {
  status: TimerStatus;
  phase: TimerPhase;
  endsAt: number | null;
  remainingMs: number | null;
  completedFocusCycles: number;
  completedFocusTotal: number;
}

function isStatus(value: unknown): value is TimerStatus {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}

function isPhase(value: unknown): value is TimerPhase {
  return typeof value === 'string' && (PHASE_IDS as readonly string[]).includes(value);
}

function counterOr(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return fallback;
  }

  return Math.trunc(value);
}

/** Приводит произвольные данные из хранилища к валидному состоянию; битые — к `null` */
export function normalizeTimerState(
  input: unknown,
  settings: TimerSettings,
  now: number,
): TimerState | null {
  if (typeof input !== 'object' || input === null) {
    return null;
  }

  const source = input as Partial<PersistedTimerState>;

  if (!isStatus(source.status) || !isPhase(source.phase)) {
    return null;
  }

  const completedFocusCycles = counterOr(source.completedFocusCycles, 0);
  const completedFocusTotal = counterOr(source.completedFocusTotal, 0);

  if (source.status === 'running') {
    if (typeof source.endsAt !== 'number' || !Number.isFinite(source.endsAt)) {
      return null;
    }

    return {
      status: 'running',
      phase: source.phase,
      endsAt: source.endsAt,
      remainingMs: Math.max(0, source.endsAt - now),
      completedFocusCycles,
      completedFocusTotal,
      nowMs: now,
    };
  }

  const full = phaseDurationMs(source.phase, settings);
  const remaining =
    typeof source.remainingMs === 'number' && Number.isFinite(source.remainingMs)
      ? source.remainingMs
      : full;

  return {
    status: source.status,
    phase: source.phase,
    endsAt: null,
    remainingMs: Math.min(full, Math.max(0, remaining)),
    completedFocusCycles,
    completedFocusTotal,
    nowMs: now,
  };
}

function serialize(state: TimerState): string {
  const payload: PersistedTimerState = {
    status: state.status,
    phase: state.phase,
    endsAt: state.status === 'running' ? state.endsAt : null,
    remainingMs: state.status === 'running' ? null : state.remainingMs,
    completedFocusCycles: state.completedFocusCycles,
    completedFocusTotal: state.completedFocusTotal,
  };

  return JSON.stringify(payload);
}

export function loadTimerState(settings: TimerSettings, now: number): TimerState | null {
  try {
    const raw = window.localStorage.getItem(TIMER_STATE_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    return normalizeTimerState(JSON.parse(raw), settings, now);
  } catch {
    return null;
  }
}

export function saveTimerState(state: TimerState): void {
  const serialized = serialize(state);

  try {
    // Тики идущего таймера сериализацию не меняют — сравнение с текущей записью отсекает
    // лишние обращения к localStorage на каждом тике
    if (window.localStorage.getItem(TIMER_STATE_STORAGE_KEY) === serialized) {
      return;
    }

    window.localStorage.setItem(TIMER_STATE_STORAGE_KEY, serialized);
  } catch {
    // Хранилище может быть недоступно (приватный режим, переполнение) — состояние останется в памяти
  }
}

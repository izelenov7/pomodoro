import { DEFAULT_TIMER_SETTINGS, type TimerSettings } from './timerEngine';

export const TIMER_SETTINGS_STORAGE_KEY = 'pomodoro:timer-settings';

const MINUTES_RANGE = { min: 0.05, max: 180 } as const;
const CYCLES_RANGE = { min: 1, max: 24 } as const;

type Range = { readonly min: number; readonly max: number };

function clampNumber(value: unknown, fallback: number, range: Range): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(range.max, Math.max(range.min, value));
}

/**
 * Настройки приходят из localStorage, поэтому значения нормализуются: битые типы заменяются
 * дефолтами, числа зажимаются в допустимый диапазон.
 */
export function normalizeTimerSettings(input: unknown): TimerSettings {
  const source: Partial<TimerSettings> =
    typeof input === 'object' && input !== null ? (input as Partial<TimerSettings>) : {};

  return {
    focusMinutes: clampNumber(
      source.focusMinutes,
      DEFAULT_TIMER_SETTINGS.focusMinutes,
      MINUTES_RANGE,
    ),
    shortBreakMinutes: clampNumber(
      source.shortBreakMinutes,
      DEFAULT_TIMER_SETTINGS.shortBreakMinutes,
      MINUTES_RANGE,
    ),
    longBreakMinutes: clampNumber(
      source.longBreakMinutes,
      DEFAULT_TIMER_SETTINGS.longBreakMinutes,
      MINUTES_RANGE,
    ),
    cyclesUntilLongBreak: clampNumber(
      source.cyclesUntilLongBreak,
      DEFAULT_TIMER_SETTINGS.cyclesUntilLongBreak,
      CYCLES_RANGE,
    ),
    autoStartNextPhase:
      typeof source.autoStartNextPhase === 'boolean'
        ? source.autoStartNextPhase
        : DEFAULT_TIMER_SETTINGS.autoStartNextPhase,
  };
}

export function loadTimerSettings(): TimerSettings {
  try {
    const raw = window.localStorage.getItem(TIMER_SETTINGS_STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_TIMER_SETTINGS };
    }

    return normalizeTimerSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_TIMER_SETTINGS };
  }
}

export function saveTimerSettings(settings: TimerSettings): void {
  try {
    window.localStorage.setItem(TIMER_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Хранилище может быть недоступно (приватный режим, переполнение) — настройки останутся в памяти
  }
}

import {
  DEFAULT_BREAK_END_SOUND,
  DEFAULT_FOCUS_END_SOUND,
  isSoundId,
  type SoundId,
} from '@/shared/audio/sounds';

export const SOUND_SETTINGS_STORAGE_KEY = 'pomodoro:sound-settings';

export interface SoundSettings {
  enabled: boolean;
  /** Громкость 0..1 */
  volume: number;
  focusEndSound: SoundId;
  breakEndSound: SoundId;
}

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 0.7,
  focusEndSound: DEFAULT_FOCUS_END_SOUND,
  breakEndSound: DEFAULT_BREAK_END_SOUND,
};

function toVolume(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_SOUND_SETTINGS.volume;
  }

  return Math.min(1, Math.max(0, value));
}

function toSoundId(value: unknown, fallback: SoundId): SoundId {
  return isSoundId(value) ? value : fallback;
}

/** Значения приходят из localStorage, поэтому нормализуются: битое заменяется дефолтом */
export function normalizeSoundSettings(input: unknown): SoundSettings {
  const source: Partial<SoundSettings> =
    typeof input === 'object' && input !== null ? (input as Partial<SoundSettings>) : {};

  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : DEFAULT_SOUND_SETTINGS.enabled,
    volume: toVolume(source.volume),
    focusEndSound: toSoundId(source.focusEndSound, DEFAULT_SOUND_SETTINGS.focusEndSound),
    breakEndSound: toSoundId(source.breakEndSound, DEFAULT_SOUND_SETTINGS.breakEndSound),
  };
}

export function loadSoundSettings(): SoundSettings {
  try {
    const raw = window.localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_SOUND_SETTINGS };
    }

    return normalizeSoundSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SOUND_SETTINGS };
  }
}

export function saveSoundSettings(settings: SoundSettings): void {
  try {
    window.localStorage.setItem(SOUND_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Хранилище недоступно — настройки останутся в памяти до перезагрузки
  }
}

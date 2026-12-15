import {
  BACKGROUND_PRESETS,
  DEFAULT_PRESET_BY_SCHEME,
  isBackgroundEffect,
  isBackgroundPresetId,
  type BackgroundEffect,
  type BackgroundPresetId,
  type ColorScheme,
} from './presets';

export const BACKGROUND_SETTINGS_STORAGE_KEY = 'pomodoro:background-settings';

export const OVERLAY_RANGE = { min: 0, max: 0.85 } as const;
export const SPEED_RANGE = { min: 0.25, max: 2 } as const;

export interface BackgroundSettings {
  presetId: BackgroundPresetId;
  effect: BackgroundEffect;
  /** Прозрачность оверлея читаемости поверх фона, 0..0.85 */
  overlayOpacity: number;
  /** Множитель скорости анимации, 0.25..2 */
  speed: number;
  animate: boolean;
}

export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
  presetId: DEFAULT_PRESET_BY_SCHEME.light,
  effect: BACKGROUND_PRESETS[DEFAULT_PRESET_BY_SCHEME.light].effect,
  overlayOpacity: 0.3,
  speed: 1,
  animate: true,
};

export function defaultSettingsForScheme(scheme: ColorScheme): BackgroundSettings {
  const presetId = DEFAULT_PRESET_BY_SCHEME[scheme];

  return {
    ...DEFAULT_BACKGROUND_SETTINGS,
    presetId,
    effect: BACKGROUND_PRESETS[presetId].effect,
  };
}

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, value));
}

/** Значения приходят из localStorage, поэтому нормализуются: неизвестное заменяется дефолтом */
export function normalizeBackgroundSettings(input: unknown): BackgroundSettings {
  const source: Partial<BackgroundSettings> =
    typeof input === 'object' && input !== null ? (input as Partial<BackgroundSettings>) : {};

  const presetId = isBackgroundPresetId(source.presetId)
    ? source.presetId
    : DEFAULT_BACKGROUND_SETTINGS.presetId;
  const effect = isBackgroundEffect(source.effect)
    ? source.effect
    : BACKGROUND_PRESETS[presetId].effect;

  return {
    presetId,
    effect,
    overlayOpacity: clamp(
      source.overlayOpacity,
      DEFAULT_BACKGROUND_SETTINGS.overlayOpacity,
      OVERLAY_RANGE.min,
      OVERLAY_RANGE.max,
    ),
    speed: clamp(source.speed, DEFAULT_BACKGROUND_SETTINGS.speed, SPEED_RANGE.min, SPEED_RANGE.max),
    animate:
      typeof source.animate === 'boolean' ? source.animate : DEFAULT_BACKGROUND_SETTINGS.animate,
  };
}

export function loadBackgroundSettings(): BackgroundSettings {
  try {
    const raw = window.localStorage.getItem(BACKGROUND_SETTINGS_STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_BACKGROUND_SETTINGS };
    }

    return normalizeBackgroundSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_BACKGROUND_SETTINGS };
  }
}

export function saveBackgroundSettings(settings: BackgroundSettings): void {
  try {
    window.localStorage.setItem(BACKGROUND_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Хранилище недоступно — фон останется выбранным до перезагрузки
  }
}

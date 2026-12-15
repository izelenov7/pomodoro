import {
  DEFAULT_THEME_BY_SCHEME,
  isBackgroundEffect,
  isThemeId,
  THEMES,
  type BackgroundEffect,
  type ColorScheme,
  type ThemeId,
} from './themes';

export const BACKGROUND_SETTINGS_STORAGE_KEY = 'pomodoro:background-settings';

export type BackgroundSource = 'theme' | 'image';

export const BACKGROUND_SOURCES: readonly BackgroundSource[] = ['theme', 'image'];

export const SOURCE_LABELS: Record<BackgroundSource, string> = {
  theme: 'Фон темы',
  image: 'Своё изображение',
};

export const OVERLAY_RANGE = { min: 0, max: 0.85 } as const;
export const SPEED_RANGE = { min: 0.25, max: 2 } as const;
export const IMAGE_DIM_RANGE = { min: 0, max: 0.9 } as const;
export const IMAGE_BLUR_RANGE = { min: 0, max: 20 } as const;

export interface BackgroundSettings {
  /** Последняя тема каждой схемы — для переключателя в шапке */
  lastThemeByScheme: Record<ColorScheme, ThemeId>;
  source: BackgroundSource;
  activeImageId: number | null;
  effect: BackgroundEffect;
  /** Прозрачность оверлея читаемости поверх фона, 0..0.85 */
  overlayOpacity: number;
  /** Множитель скорости анимации, 0.25..2 */
  speed: number;
  animate: boolean;
  /** Затемнение пользовательского изображения, 0..0.9 */
  imageDim: number;
  /** Размытие пользовательского изображения в px, 0..20 */
  imageBlur: number;
}

export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
  lastThemeByScheme: { ...DEFAULT_THEME_BY_SCHEME },
  source: 'theme',
  activeImageId: null,
  effect: THEMES[DEFAULT_THEME_BY_SCHEME.light].effect,
  overlayOpacity: 0.3,
  speed: 1,
  animate: true,
  imageDim: 0.35,
  imageBlur: 0,
};

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, value));
}

function normalizeLastThemes(value: unknown): Record<ColorScheme, ThemeId> {
  const source =
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

  return {
    light: isThemeId(source.light) ? source.light : DEFAULT_THEME_BY_SCHEME.light,
    dark: isThemeId(source.dark) ? source.dark : DEFAULT_THEME_BY_SCHEME.dark,
  };
}

/** Значения приходят из localStorage, поэтому нормализуются: неизвестное заменяется дефолтом */
export function normalizeBackgroundSettings(input: unknown): BackgroundSettings {
  const source: Partial<BackgroundSettings> =
    typeof input === 'object' && input !== null ? (input as Partial<BackgroundSettings>) : {};

  const lastThemeByScheme = normalizeLastThemes(source.lastThemeByScheme);
  const effect = isBackgroundEffect(source.effect)
    ? source.effect
    : THEMES[lastThemeByScheme.light].effect;

  return {
    lastThemeByScheme,
    source: source.source === 'image' ? 'image' : 'theme',
    activeImageId:
      typeof source.activeImageId === 'number' && Number.isFinite(source.activeImageId)
        ? source.activeImageId
        : null,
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
    imageDim: clamp(
      source.imageDim,
      DEFAULT_BACKGROUND_SETTINGS.imageDim,
      IMAGE_DIM_RANGE.min,
      IMAGE_DIM_RANGE.max,
    ),
    imageBlur: clamp(
      source.imageBlur,
      DEFAULT_BACKGROUND_SETTINGS.imageBlur,
      IMAGE_BLUR_RANGE.min,
      IMAGE_BLUR_RANGE.max,
    ),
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
    // Хранилище недоступно — оформление останется выбранным до перезагрузки
  }
}

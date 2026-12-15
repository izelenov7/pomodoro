export type ThemeId = 'daylight' | 'morning' | 'night' | 'forest' | 'sunset';
export type ColorScheme = 'light' | 'dark';
export type BackgroundEffect = 'aurora' | 'dust' | 'waves' | 'none';

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  scheme: ColorScheme;
  /** Фирменный эффект фона этой темы */
  effect: BackgroundEffect;
  /** Три остановки базового градиента */
  gradient: readonly [string, string, string];
  /** Цвета эффекта: пятна, частицы или гребни волн */
  accents: readonly [string, string, string];
  /** Базовый цвет оверлея читаемости, прозрачность задаётся настройкой */
  overlay: string;
  /** Цвет для meta[theme-color] — под него красится адресная строка мобильного браузера */
  metaColor: string;
}

export const BACKGROUND_EFFECTS: readonly BackgroundEffect[] = ['aurora', 'dust', 'waves', 'none'];

export const EFFECT_LABELS: Record<BackgroundEffect, string> = {
  aurora: 'Аврора',
  dust: 'Пыль и светлячки',
  waves: 'Волны',
  none: 'Без анимации',
};

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  daylight: {
    id: 'daylight',
    label: 'Ясный день',
    scheme: 'light',
    effect: 'waves',
    gradient: ['#f8fafc', '#eef2f7', '#e2e8f0'],
    accents: ['#93c5fd', '#bfdbfe', '#e0f2fe'],
    overlay: '#ffffff',
    metaColor: '#f8fafc',
  },
  morning: {
    id: 'morning',
    label: 'Утро',
    scheme: 'light',
    effect: 'aurora',
    gradient: ['#fff8f0', '#ffe9d8', '#dbeafe'],
    accents: ['#fdba74', '#fca5a5', '#93c5fd'],
    overlay: '#fffaf5',
    metaColor: '#fff8f0',
  },
  night: {
    id: 'night',
    label: 'Ночь',
    scheme: 'dark',
    effect: 'dust',
    gradient: ['#070b16', '#0b1120', '#111a2e'],
    accents: ['#60a5fa', '#818cf8', '#38bdf8'],
    overlay: '#05070d',
    metaColor: '#0b1120',
  },
  forest: {
    id: 'forest',
    label: 'Лес',
    scheme: 'dark',
    effect: 'aurora',
    gradient: ['#04120e', '#071a15', '#0b2320'],
    accents: ['#34d399', '#22d3ee', '#a3e635'],
    overlay: '#03100c',
    metaColor: '#071a15',
  },
  sunset: {
    id: 'sunset',
    label: 'Закат',
    scheme: 'dark',
    effect: 'waves',
    gradient: ['#1a0b16', '#2a1020', '#150a1e'],
    accents: ['#fb7185', '#f59e0b', '#c084fc'],
    overlay: '#140711',
    metaColor: '#1a0b16',
  },
};

export const THEME_IDS: readonly ThemeId[] = ['daylight', 'morning', 'night', 'forest', 'sunset'];

export const DEFAULT_THEME: ThemeId = 'daylight';

export const DEFAULT_THEME_BY_SCHEME: Record<ColorScheme, ThemeId> = {
  light: 'daylight',
  dark: 'night',
};

/** Значения из localStorage первых версий приложения: их нужно уметь прочитать */
const LEGACY_THEME_IDS: Record<string, ThemeId> = {
  light: 'daylight',
  dark: 'night',
};

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function isBackgroundEffect(value: unknown): value is BackgroundEffect {
  return typeof value === 'string' && (BACKGROUND_EFFECTS as readonly string[]).includes(value);
}

export function normalizeThemeId(value: unknown, fallback: ThemeId = DEFAULT_THEME): ThemeId {
  if (isThemeId(value)) {
    return value;
  }

  if (typeof value === 'string' && value in LEGACY_THEME_IDS) {
    return LEGACY_THEME_IDS[value];
  }

  return fallback;
}

export function themesByScheme(scheme: ColorScheme): ThemeDefinition[] {
  return THEME_IDS.map((id) => THEMES[id]).filter((theme) => theme.scheme === scheme);
}

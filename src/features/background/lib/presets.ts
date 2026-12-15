export type BackgroundEffect = 'aurora' | 'dust' | 'waves' | 'none';
export type BackgroundPresetId = 'daylight' | 'morning' | 'night' | 'forest' | 'sunset';
export type ColorScheme = 'light' | 'dark';

export interface BackgroundPreset {
  id: BackgroundPresetId;
  label: string;
  /** Пресет рассчитан на светлую или тёмную схему — от этого зависит читаемость текста */
  scheme: ColorScheme;
  effect: BackgroundEffect;
  /** Три остановки базового градиента */
  gradient: readonly [string, string, string];
  /** Цвета эффекта: пятна, частицы или гребни волн */
  accents: readonly [string, string, string];
  /** Базовый цвет оверлея читаемости, прозрачность задаётся настройкой */
  overlay: string;
}

export const BACKGROUND_EFFECTS: readonly BackgroundEffect[] = ['aurora', 'dust', 'waves', 'none'];

export const EFFECT_LABELS: Record<BackgroundEffect, string> = {
  aurora: 'Аврора',
  dust: 'Пыль и светлячки',
  waves: 'Волны',
  none: 'Без анимации',
};

export const BACKGROUND_PRESETS: Record<BackgroundPresetId, BackgroundPreset> = {
  daylight: {
    id: 'daylight',
    label: 'Ясный день',
    scheme: 'light',
    effect: 'waves',
    gradient: ['#f8fafc', '#eef2f7', '#e2e8f0'],
    accents: ['#93c5fd', '#bfdbfe', '#e0f2fe'],
    overlay: '#ffffff',
  },
  morning: {
    id: 'morning',
    label: 'Утро',
    scheme: 'light',
    effect: 'aurora',
    gradient: ['#fff8f0', '#ffe9d8', '#dbeafe'],
    accents: ['#fdba74', '#fca5a5', '#93c5fd'],
    overlay: '#fffaf5',
  },
  night: {
    id: 'night',
    label: 'Ночь',
    scheme: 'dark',
    effect: 'dust',
    gradient: ['#070b16', '#0b1120', '#111a2e'],
    accents: ['#60a5fa', '#818cf8', '#38bdf8'],
    overlay: '#05070d',
  },
  forest: {
    id: 'forest',
    label: 'Лес',
    scheme: 'dark',
    effect: 'aurora',
    gradient: ['#04120e', '#071a15', '#0b2320'],
    accents: ['#34d399', '#22d3ee', '#a3e635'],
    overlay: '#03100c',
  },
  sunset: {
    id: 'sunset',
    label: 'Закат',
    scheme: 'dark',
    effect: 'waves',
    gradient: ['#1a0b16', '#2a1020', '#150a1e'],
    accents: ['#fb7185', '#f59e0b', '#c084fc'],
    overlay: '#140711',
  },
};

export const BACKGROUND_PRESET_IDS: readonly BackgroundPresetId[] = [
  'daylight',
  'morning',
  'night',
  'forest',
  'sunset',
];

export const DEFAULT_PRESET_BY_SCHEME: Record<ColorScheme, BackgroundPresetId> = {
  light: 'daylight',
  dark: 'night',
};

export function isBackgroundPresetId(value: unknown): value is BackgroundPresetId {
  return typeof value === 'string' && (BACKGROUND_PRESET_IDS as readonly string[]).includes(value);
}

export function isBackgroundEffect(value: unknown): value is BackgroundEffect {
  return typeof value === 'string' && (BACKGROUND_EFFECTS as readonly string[]).includes(value);
}

export function presetsForScheme(scheme: ColorScheme): BackgroundPreset[] {
  return BACKGROUND_PRESET_IDS.map((id) => BACKGROUND_PRESETS[id]).filter(
    (preset) => preset.scheme === scheme,
  );
}

export type SoundId = 'bell' | 'chime' | 'harp' | 'drop';

export const SOUND_IDS: readonly SoundId[] = ['bell', 'chime', 'harp', 'drop'];

export interface Harmonic {
  /** Кратность к основной частоте: 2 — октава, 2.76 — негармоническая колокольная форманта */
  ratio: number;
  /** Амплитуда относительно основной, 0..1 */
  gain: number;
}

export interface Tone {
  /** Основная частота в Гц */
  frequency: number;
  /** Начало в секундах от старта сигнала */
  start: number;
  /** Время экспоненциального затухания до примерно -60 дБ, в секундах */
  decay: number;
  /** Пиковая амплитуда 0..1 до общей нормализации */
  gain: number;
  /** Линейная атака в секундах — убирает щелчок в начале */
  attack: number;
  /** Дополнительные обертоны; основная частота присутствует всегда */
  harmonics?: readonly Harmonic[];
}

export interface SoundRecipe {
  id: SoundId;
  label: string;
  description: string;
  /** Полная длительность в секундах, включая хвост затухания */
  duration: number;
  tones: readonly Tone[];
}

export const SOUND_RECIPES: Record<SoundId, SoundRecipe> = {
  bell: {
    id: 'bell',
    label: 'Мягкий колокол',
    description: 'Округлый удар с долгим затуханием и колокольными формантами',
    duration: 2.6,
    tones: [
      {
        frequency: 659.25,
        start: 0,
        decay: 2.1,
        gain: 0.5,
        attack: 0.006,
        harmonics: [
          { ratio: 2, gain: 0.32 },
          { ratio: 2.76, gain: 0.18 },
          { ratio: 5.4, gain: 0.07 },
        ],
      },
    ],
  },
  chime: {
    id: 'chime',
    label: 'Дин-дон',
    description: 'Два чистых тона восходящей квартой, хорошо слышны в работе',
    duration: 2.4,
    tones: [
      {
        frequency: 783.99,
        start: 0,
        decay: 1.1,
        gain: 0.42,
        attack: 0.004,
        harmonics: [{ ratio: 2, gain: 0.18 }],
      },
      {
        frequency: 1046.5,
        start: 0.24,
        decay: 1.5,
        gain: 0.4,
        attack: 0.004,
        harmonics: [{ ratio: 2, gain: 0.14 }],
      },
    ],
  },
  harp: {
    id: 'harp',
    label: 'Арпеджио',
    description: 'Мягкое восходящее трезвучие — спокойный возврат к работе',
    duration: 2.4,
    tones: [
      {
        frequency: 523.25,
        start: 0,
        decay: 1.0,
        gain: 0.34,
        attack: 0.008,
        harmonics: [{ ratio: 2, gain: 0.12 }],
      },
      {
        frequency: 659.25,
        start: 0.12,
        decay: 1.1,
        gain: 0.34,
        attack: 0.008,
        harmonics: [{ ratio: 2, gain: 0.12 }],
      },
      {
        frequency: 783.99,
        start: 0.24,
        decay: 1.2,
        gain: 0.34,
        attack: 0.008,
        harmonics: [{ ratio: 2, gain: 0.12 }],
      },
      {
        frequency: 1046.5,
        start: 0.36,
        decay: 1.6,
        gain: 0.32,
        attack: 0.008,
        harmonics: [{ ratio: 2, gain: 0.1 }],
      },
    ],
  },
  drop: {
    id: 'drop',
    label: 'Капля',
    description: 'Короткий и ненавязчивый сигнал, почти не отвлекает',
    duration: 1.3,
    tones: [
      {
        frequency: 392,
        start: 0,
        decay: 0.45,
        gain: 0.44,
        attack: 0.005,
        harmonics: [{ ratio: 2, gain: 0.1 }],
      },
      {
        frequency: 587.33,
        start: 0.1,
        decay: 0.7,
        gain: 0.34,
        attack: 0.005,
        harmonics: [{ ratio: 2, gain: 0.08 }],
      },
    ],
  },
};

export const DEFAULT_FOCUS_END_SOUND: SoundId = 'chime';
export const DEFAULT_BREAK_END_SOUND: SoundId = 'harp';

export function isSoundId(value: unknown): value is SoundId {
  return typeof value === 'string' && (SOUND_IDS as readonly string[]).includes(value);
}

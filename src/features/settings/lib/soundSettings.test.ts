import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_SOUND_SETTINGS,
  SOUND_SETTINGS_STORAGE_KEY,
  loadSoundSettings,
  normalizeSoundSettings,
  saveSoundSettings,
} from './soundSettings';

describe('normalizeSoundSettings', () => {
  it('подставляет дефолты вместо отсутствующих и битых значений', () => {
    expect(normalizeSoundSettings(null)).toEqual(DEFAULT_SOUND_SETTINGS);
    expect(normalizeSoundSettings('громко')).toEqual(DEFAULT_SOUND_SETTINGS);
    expect(normalizeSoundSettings({ volume: 'половину' })).toEqual(DEFAULT_SOUND_SETTINGS);
    expect(normalizeSoundSettings({ enabled: 'yes' }).enabled).toBe(true);
    expect(normalizeSoundSettings({ focusEndSound: 'gong' }).focusEndSound).toBe(
      DEFAULT_SOUND_SETTINGS.focusEndSound,
    );
    expect(normalizeSoundSettings({ breakEndSound: 42 }).breakEndSound).toBe(
      DEFAULT_SOUND_SETTINGS.breakEndSound,
    );
  });

  it('зажимает громкость в диапазон 0..1', () => {
    expect(normalizeSoundSettings({ volume: 5 }).volume).toBe(1);
    expect(normalizeSoundSettings({ volume: -2 }).volume).toBe(0);
    expect(normalizeSoundSettings({ volume: 0.35 }).volume).toBe(0.35);
    expect(normalizeSoundSettings({ volume: Number.NaN }).volume).toBe(
      DEFAULT_SOUND_SETTINGS.volume,
    );
  });

  it('принимает известные идентификаторы сигналов', () => {
    const normalized = normalizeSoundSettings({ focusEndSound: 'bell', breakEndSound: 'drop' });

    expect(normalized.focusEndSound).toBe('bell');
    expect(normalized.breakEndSound).toBe('drop');
  });
});

describe('loadSoundSettings / saveSoundSettings', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('без сохранённых данных возвращает дефолты', () => {
    expect(loadSoundSettings()).toEqual(DEFAULT_SOUND_SETTINGS);
  });

  it('сохраняет и читает настройки целиком', () => {
    const settings = { ...DEFAULT_SOUND_SETTINGS, volume: 0.25, focusEndSound: 'bell' as const };

    saveSoundSettings(settings);

    expect(loadSoundSettings()).toEqual(settings);
    expect(JSON.parse(window.localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY) ?? '{}')).toEqual(
      settings,
    );
  });

  it('на повреждённом JSON отдаёт дефолты', () => {
    window.localStorage.setItem(SOUND_SETTINGS_STORAGE_KEY, '{не json');

    expect(loadSoundSettings()).toEqual(DEFAULT_SOUND_SETTINGS);
  });

  it('нормализует частично заполненные сохранённые данные', () => {
    window.localStorage.setItem(
      SOUND_SETTINGS_STORAGE_KEY,
      JSON.stringify({ volume: 9, breakEndSound: 'нет' }),
    );

    const loaded = loadSoundSettings();

    expect(loaded.volume).toBe(1);
    expect(loaded.breakEndSound).toBe(DEFAULT_SOUND_SETTINGS.breakEndSound);
    expect(loaded.focusEndSound).toBe(DEFAULT_SOUND_SETTINGS.focusEndSound);
  });
});

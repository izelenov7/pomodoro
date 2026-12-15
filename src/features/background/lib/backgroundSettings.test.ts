import { beforeEach, describe, expect, it } from 'vitest';
import {
  BACKGROUND_SETTINGS_STORAGE_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
  defaultSettingsForScheme,
  loadBackgroundSettings,
  normalizeBackgroundSettings,
  saveBackgroundSettings,
} from './backgroundSettings';
import { BACKGROUND_PRESETS } from './presets';

describe('normalizeBackgroundSettings', () => {
  it('подставляет дефолты вместо битых значений', () => {
    expect(normalizeBackgroundSettings(null)).toEqual(DEFAULT_BACKGROUND_SETTINGS);
    expect(normalizeBackgroundSettings(42)).toEqual(DEFAULT_BACKGROUND_SETTINGS);
    expect(normalizeBackgroundSettings({ presetId: 'space' }).presetId).toBe(
      DEFAULT_BACKGROUND_SETTINGS.presetId,
    );
    expect(normalizeBackgroundSettings({ animate: 'да' }).animate).toBe(true);
  });

  it('неизвестный эффект заменяет эффектом пресета', () => {
    const normalized = normalizeBackgroundSettings({ presetId: 'forest', effect: 'plasma' });

    expect(normalized.presetId).toBe('forest');
    expect(normalized.effect).toBe(BACKGROUND_PRESETS.forest.effect);
  });

  it('зажимает плотность оверлея и скорость', () => {
    expect(normalizeBackgroundSettings({ overlayOpacity: 5 }).overlayOpacity).toBe(0.85);
    expect(normalizeBackgroundSettings({ overlayOpacity: -1 }).overlayOpacity).toBe(0);
    expect(normalizeBackgroundSettings({ speed: 99 }).speed).toBe(2);
    expect(normalizeBackgroundSettings({ speed: 0 }).speed).toBe(0.25);
    expect(normalizeBackgroundSettings({ speed: 'быстро' }).speed).toBe(1);
  });

  it('дефолты для тёмной схемы берут тёмный пресет', () => {
    const dark = defaultSettingsForScheme('dark');

    expect(BACKGROUND_PRESETS[dark.presetId].scheme).toBe('dark');
    expect(dark.effect).toBe(BACKGROUND_PRESETS[dark.presetId].effect);
  });
});

describe('loadBackgroundSettings / saveBackgroundSettings', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('без сохранённых данных возвращает дефолты', () => {
    expect(loadBackgroundSettings()).toEqual(DEFAULT_BACKGROUND_SETTINGS);
  });

  it('сохраняет и читает настройки целиком', () => {
    const settings = {
      ...DEFAULT_BACKGROUND_SETTINGS,
      presetId: 'forest' as const,
      effect: 'dust' as const,
      overlayOpacity: 0.4,
      speed: 1.5,
      animate: false,
    };

    saveBackgroundSettings(settings);

    expect(loadBackgroundSettings()).toEqual(settings);
  });

  it('на повреждённом JSON отдаёт дефолты', () => {
    window.localStorage.setItem(BACKGROUND_SETTINGS_STORAGE_KEY, '{не json');

    expect(loadBackgroundSettings()).toEqual(DEFAULT_BACKGROUND_SETTINGS);
  });
});

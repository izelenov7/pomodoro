import { beforeEach, describe, expect, it } from 'vitest';
import {
  BACKGROUND_SETTINGS_STORAGE_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
  loadBackgroundSettings,
  normalizeBackgroundSettings,
  saveBackgroundSettings,
} from './backgroundSettings';
import { THEMES } from './themes';

describe('normalizeBackgroundSettings', () => {
  it('подставляет дефолты вместо битых значений', () => {
    expect(normalizeBackgroundSettings(null)).toEqual(DEFAULT_BACKGROUND_SETTINGS);
    expect(normalizeBackgroundSettings('строка')).toEqual(DEFAULT_BACKGROUND_SETTINGS);
    expect(normalizeBackgroundSettings({ source: 'video' }).source).toBe('theme');
    expect(normalizeBackgroundSettings({ animate: 'да' }).animate).toBe(true);
  });

  it('принимает источник «своё изображение» вместе с идентификатором', () => {
    const normalized = normalizeBackgroundSettings({ source: 'image', activeImageId: 7 });

    expect(normalized.source).toBe('image');
    expect(normalized.activeImageId).toBe(7);
  });

  it('отбрасывает нечисловой идентификатор изображения', () => {
    expect(normalizeBackgroundSettings({ activeImageId: 'семь' }).activeImageId).toBeNull();
    expect(normalizeBackgroundSettings({ activeImageId: Number.NaN }).activeImageId).toBeNull();
    expect(normalizeBackgroundSettings({ activeImageId: null }).activeImageId).toBeNull();
  });

  it('неизвестный эффект заменяет эффектом темы по умолчанию', () => {
    expect(normalizeBackgroundSettings({ effect: 'плазма' }).effect).toBe(THEMES.daylight.effect);
    expect(normalizeBackgroundSettings({ effect: 'dust' }).effect).toBe('dust');
  });

  it('зажимает числовые настройки в диапазоны', () => {
    expect(normalizeBackgroundSettings({ overlayOpacity: 5 }).overlayOpacity).toBe(0.85);
    expect(normalizeBackgroundSettings({ overlayOpacity: -1 }).overlayOpacity).toBe(0);
    expect(normalizeBackgroundSettings({ speed: 99 }).speed).toBe(2);
    expect(normalizeBackgroundSettings({ speed: 0 }).speed).toBe(0.25);
    expect(normalizeBackgroundSettings({ imageDim: 5 }).imageDim).toBe(0.9);
    expect(normalizeBackgroundSettings({ imageDim: -3 }).imageDim).toBe(0);
    expect(normalizeBackgroundSettings({ imageBlur: 999 }).imageBlur).toBe(20);
    expect(normalizeBackgroundSettings({ imageBlur: -4 }).imageBlur).toBe(0);
  });

  it('нормализует запомненные темы по схемам', () => {
    expect(
      normalizeBackgroundSettings({ lastThemeByScheme: { light: 'утро', dark: 5 } })
        .lastThemeByScheme,
    ).toEqual({ light: 'daylight', dark: 'night' });
    expect(
      normalizeBackgroundSettings({ lastThemeByScheme: { light: 'morning', dark: 'sunset' } })
        .lastThemeByScheme,
    ).toEqual({ light: 'morning', dark: 'sunset' });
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
      source: 'image' as const,
      activeImageId: 12,
      effect: 'dust' as const,
      imageBlur: 6,
    };

    saveBackgroundSettings(settings);

    expect(loadBackgroundSettings()).toEqual(settings);
    expect(
      JSON.parse(window.localStorage.getItem(BACKGROUND_SETTINGS_STORAGE_KEY) ?? '{}'),
    ).toEqual(settings);
  });

  it('на повреждённом JSON отдаёт дефолты', () => {
    window.localStorage.setItem(BACKGROUND_SETTINGS_STORAGE_KEY, '{не json');

    expect(loadBackgroundSettings()).toEqual(DEFAULT_BACKGROUND_SETTINGS);
  });

  it('нормализует частично заполненные сохранённые данные', () => {
    window.localStorage.setItem(
      BACKGROUND_SETTINGS_STORAGE_KEY,
      JSON.stringify({ overlayOpacity: 99, effect: 'нет' }),
    );

    const loaded = loadBackgroundSettings();

    expect(loaded.overlayOpacity).toBe(0.85);
    expect(loaded.effect).toBe(THEMES.daylight.effect);
    expect(loaded.speed).toBe(DEFAULT_BACKGROUND_SETTINGS.speed);
  });
});

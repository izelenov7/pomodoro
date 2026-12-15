import { describe, expect, it } from 'vitest';
import {
  BACKGROUND_EFFECTS,
  DEFAULT_THEME,
  DEFAULT_THEME_BY_SCHEME,
  isBackgroundEffect,
  isThemeId,
  normalizeThemeId,
  THEMES,
  THEME_IDS,
  themesByScheme,
} from './themes';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

describe('каталог тем', () => {
  it('список идентификаторов совпадает с ключами каталога', () => {
    expect([...THEME_IDS].sort()).toEqual(Object.keys(THEMES).sort());
  });

  it('каждая тема согласована сама с собой', () => {
    for (const id of THEME_IDS) {
      const theme = THEMES[id];

      expect(theme.id).toBe(id);
      expect(theme.label.length).toBeGreaterThan(1);
      expect(['light', 'dark']).toContain(theme.scheme);
      expect(BACKGROUND_EFFECTS).toContain(theme.effect);
    }
  });

  it('все цвета заданы в формате #rrggbb', () => {
    for (const id of THEME_IDS) {
      const theme = THEMES[id];

      for (const color of [...theme.gradient, ...theme.accents, theme.overlay, theme.metaColor]) {
        expect(color).toMatch(HEX_COLOR);
      }
    }
  });

  it('градиент и акценты содержат по три цвета', () => {
    for (const id of THEME_IDS) {
      expect(THEMES[id].gradient).toHaveLength(3);
      expect(THEMES[id].accents).toHaveLength(3);
    }
  });

  it('в обеих схемах есть темы', () => {
    expect(themesByScheme('light').length).toBeGreaterThanOrEqual(2);
    expect(themesByScheme('dark').length).toBeGreaterThanOrEqual(2);
    expect(themesByScheme('light').every((theme) => theme.scheme === 'light')).toBe(true);
    expect(themesByScheme('dark').every((theme) => theme.scheme === 'dark')).toBe(true);
  });

  it('темы по умолчанию соответствуют своим схемам', () => {
    expect(THEMES[DEFAULT_THEME_BY_SCHEME.light].scheme).toBe('light');
    expect(THEMES[DEFAULT_THEME_BY_SCHEME.dark].scheme).toBe('dark');
    expect(THEMES[DEFAULT_THEME].scheme).toBe('light');
  });
});

describe('normalizeThemeId', () => {
  it('принимает известные идентификаторы', () => {
    expect(normalizeThemeId('forest')).toBe('forest');
    expect(normalizeThemeId('sunset')).toBe('sunset');
  });

  it('мигрирует значения light и dark первых версий', () => {
    expect(normalizeThemeId('light')).toBe('daylight');
    expect(normalizeThemeId('dark')).toBe('night');
  });

  it('неизвестные значения заменяет дефолтом', () => {
    expect(normalizeThemeId('space')).toBe(DEFAULT_THEME);
    expect(normalizeThemeId(null)).toBe(DEFAULT_THEME);
    expect(normalizeThemeId(undefined, 'forest')).toBe('forest');
  });
});

describe('проверки типов', () => {
  it('распознаёт идентификаторы тем и эффектов', () => {
    expect(isThemeId('night')).toBe(true);
    expect(isThemeId('dark')).toBe(false);
    expect(isThemeId(3)).toBe(false);
    expect(isBackgroundEffect('waves')).toBe(true);
    expect(isBackgroundEffect('plasma')).toBe(false);
  });
});

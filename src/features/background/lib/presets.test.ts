import { describe, expect, it } from 'vitest';
import {
  BACKGROUND_EFFECTS,
  BACKGROUND_PRESET_IDS,
  BACKGROUND_PRESETS,
  DEFAULT_PRESET_BY_SCHEME,
  isBackgroundEffect,
  isBackgroundPresetId,
  presetsForScheme,
} from './presets';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

describe('каталог пресетов', () => {
  it('список идентификаторов совпадает с ключами каталога', () => {
    expect([...BACKGROUND_PRESET_IDS].sort()).toEqual(Object.keys(BACKGROUND_PRESETS).sort());
  });

  it('каждый пресет согласован сам с собой', () => {
    for (const id of BACKGROUND_PRESET_IDS) {
      const preset = BACKGROUND_PRESETS[id];

      expect(preset.id).toBe(id);
      expect(preset.label.length).toBeGreaterThan(1);
      expect(['light', 'dark']).toContain(preset.scheme);
      expect(BACKGROUND_EFFECTS).toContain(preset.effect);
    }
  });

  it('все цвета заданы в формате #rrggbb', () => {
    for (const id of BACKGROUND_PRESET_IDS) {
      const preset = BACKGROUND_PRESETS[id];

      for (const color of [...preset.gradient, ...preset.accents, preset.overlay]) {
        expect(color).toMatch(HEX_COLOR);
      }
    }
  });

  it('градиент и акценты содержат по три цвета', () => {
    for (const id of BACKGROUND_PRESET_IDS) {
      expect(BACKGROUND_PRESETS[id].gradient).toHaveLength(3);
      expect(BACKGROUND_PRESETS[id].accents).toHaveLength(3);
    }
  });

  it('для обеих схем есть хотя бы два пресета', () => {
    expect(presetsForScheme('light').length).toBeGreaterThanOrEqual(2);
    expect(presetsForScheme('dark').length).toBeGreaterThanOrEqual(2);
    expect(presetsForScheme('light').every((preset) => preset.scheme === 'light')).toBe(true);
    expect(presetsForScheme('dark').every((preset) => preset.scheme === 'dark')).toBe(true);
  });

  it('пресеты по умолчанию соответствуют своей схеме', () => {
    expect(BACKGROUND_PRESETS[DEFAULT_PRESET_BY_SCHEME.light].scheme).toBe('light');
    expect(BACKGROUND_PRESETS[DEFAULT_PRESET_BY_SCHEME.dark].scheme).toBe('dark');
  });
});

describe('проверки типов', () => {
  it('распознаёт идентификаторы пресетов и эффектов', () => {
    expect(isBackgroundPresetId('forest')).toBe(true);
    expect(isBackgroundPresetId('space')).toBe(false);
    expect(isBackgroundPresetId(7)).toBe(false);
    expect(isBackgroundEffect('waves')).toBe(true);
    expect(isBackgroundEffect('plasma')).toBe(false);
    expect(isBackgroundEffect(null)).toBe(false);
  });
});

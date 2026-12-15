import { beforeEach, describe, expect, it } from 'vitest';
import {
  BACKGROUND_SETTINGS_STORAGE_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
} from '../lib/backgroundSettings';
import { THEMES } from '../lib/themes';
import { THEME_STORAGE_KEY } from '../lib/themeStorage';
import { useBackgroundStore } from './backgroundStore';

function stored(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(BACKGROUND_SETTINGS_STORAGE_KEY) ?? '{}');
}

describe('backgroundStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS, themeId: 'daylight' });
  });

  it('выбор темы ставит её фирменный эффект и запоминает тему схемы', () => {
    useBackgroundStore.getState().setTheme('forest');

    const state = useBackgroundStore.getState();
    expect(state.themeId).toBe('forest');
    expect(state.effect).toBe(THEMES.forest.effect);
    expect(state.lastThemeByScheme.dark).toBe('forest');
    expect(state.lastThemeByScheme.light).toBe('daylight');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('forest');
    expect(stored().effect).toBe(THEMES.forest.effect);
  });

  it('переключатель схемы прыгает между запомненными темами', () => {
    useBackgroundStore.getState().setTheme('forest');

    useBackgroundStore.getState().toggleScheme();
    expect(useBackgroundStore.getState().themeId).toBe('daylight');

    useBackgroundStore.getState().toggleScheme();
    expect(useBackgroundStore.getState().themeId).toBe('forest');
  });

  it('без запомненной темы схемы переключается на её тему по умолчанию', () => {
    useBackgroundStore.setState({ lastThemeByScheme: { light: 'daylight', dark: 'night' } });

    useBackgroundStore.getState().toggleScheme();

    expect(useBackgroundStore.getState().themeId).toBe('night');
  });

  it('выбор изображения переключает источник фона', () => {
    useBackgroundStore.getState().setActiveImage(3);

    expect(useBackgroundStore.getState().source).toBe('image');
    expect(useBackgroundStore.getState().activeImageId).toBe(3);

    useBackgroundStore.getState().setActiveImage(null);
    expect(useBackgroundStore.getState().activeImageId).toBeNull();
    expect(useBackgroundStore.getState().source).toBe('image');

    useBackgroundStore.getState().setSource('theme');
    expect(useBackgroundStore.getState().source).toBe('theme');
  });

  it('эффект меняется независимо от темы', () => {
    useBackgroundStore.getState().setEffect('none');

    expect(useBackgroundStore.getState().effect).toBe('none');
    expect(useBackgroundStore.getState().themeId).toBe('daylight');
  });

  it('нормализует и сохраняет значения ползунков', () => {
    useBackgroundStore.getState().setImageDim(3);
    useBackgroundStore.getState().setImageBlur(-2);
    useBackgroundStore.getState().setOverlayOpacity(0.5);

    const state = useBackgroundStore.getState();
    expect(state.imageDim).toBe(0.9);
    expect(state.imageBlur).toBe(0);
    expect(stored().imageDim).toBe(0.9);
    expect(stored().overlayOpacity).toBe(0.5);
  });

  it('выключение анимации сохраняется', () => {
    useBackgroundStore.getState().setAnimate(false);

    expect(useBackgroundStore.getState().animate).toBe(false);
    expect(stored().animate).toBe(false);
  });
});

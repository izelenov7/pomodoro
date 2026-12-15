import { beforeEach, describe, expect, it } from 'vitest';
import {
  BACKGROUND_SETTINGS_STORAGE_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
} from '../lib/backgroundSettings';
import { BACKGROUND_PRESETS } from '../lib/presets';
import { useBackgroundStore } from './backgroundStore';

function stored(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(BACKGROUND_SETTINGS_STORAGE_KEY) ?? '{}');
}

describe('backgroundStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS });
  });

  it('выбор пресета подтягивает свойственный ему эффект и сохраняет выбор', () => {
    useBackgroundStore.getState().setPreset('morning');

    const state = useBackgroundStore.getState();
    expect(state.presetId).toBe('morning');
    expect(state.effect).toBe(BACKGROUND_PRESETS.morning.effect);
    expect(stored().presetId).toBe('morning');
  });

  it('эффект можно поменять отдельно от пресета', () => {
    useBackgroundStore.getState().setPreset('morning');
    useBackgroundStore.getState().setEffect('none');

    expect(useBackgroundStore.getState().presetId).toBe('morning');
    expect(useBackgroundStore.getState().effect).toBe('none');
  });

  it('нормализует значения ползунков', () => {
    useBackgroundStore.getState().setOverlayOpacity(9);
    expect(useBackgroundStore.getState().overlayOpacity).toBe(0.85);

    useBackgroundStore.getState().setSpeed(-5);
    expect(useBackgroundStore.getState().speed).toBe(0.25);
  });

  it('выключает и включает анимацию', () => {
    useBackgroundStore.getState().setAnimate(false);

    expect(useBackgroundStore.getState().animate).toBe(false);
    expect(stored().animate).toBe(false);
  });

  it('applySchemeDefaults меняет пресет и эффект, но бережёт остальные настройки', () => {
    useBackgroundStore.getState().setOverlayOpacity(0.6);
    useBackgroundStore.getState().setSpeed(1.5);
    useBackgroundStore.getState().setAnimate(false);

    useBackgroundStore.getState().applySchemeDefaults('dark');

    const state = useBackgroundStore.getState();
    expect(BACKGROUND_PRESETS[state.presetId].scheme).toBe('dark');
    expect(state.effect).toBe(BACKGROUND_PRESETS[state.presetId].effect);
    expect(state.overlayOpacity).toBe(0.6);
    expect(state.speed).toBe(1.5);
    expect(state.animate).toBe(false);
  });
});

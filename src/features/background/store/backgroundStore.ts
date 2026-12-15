import { create } from 'zustand';
import {
  loadBackgroundSettings,
  normalizeBackgroundSettings,
  saveBackgroundSettings,
  defaultSettingsForScheme,
  type BackgroundSettings,
} from '../lib/backgroundSettings';
import {
  BACKGROUND_PRESETS,
  type BackgroundEffect,
  type BackgroundPresetId,
  type ColorScheme,
} from '../lib/presets';

export interface BackgroundStore extends BackgroundSettings {
  setPreset: (presetId: BackgroundPresetId) => void;
  setEffect: (effect: BackgroundEffect) => void;
  setOverlayOpacity: (value: number) => void;
  setSpeed: (value: number) => void;
  setAnimate: (value: boolean) => void;
  /** Подбирает пресет и эффект под схему темы, остальные настройки не трогает */
  applySchemeDefaults: (scheme: ColorScheme) => void;
}

const initialSettings = loadBackgroundSettings();

export const useBackgroundStore = create<BackgroundStore>((set, get) => {
  const update = (patch: Partial<BackgroundSettings>): void => {
    const settings = normalizeBackgroundSettings({ ...get(), ...patch });

    saveBackgroundSettings(settings);
    set(settings);
  };

  return {
    ...initialSettings,
    // Выбор пресета меняет и эффект на свойственный ему: так палитра и движение остаются согласованными
    setPreset: (presetId) => update({ presetId, effect: BACKGROUND_PRESETS[presetId].effect }),
    setEffect: (effect) => update({ effect }),
    setOverlayOpacity: (overlayOpacity) => update({ overlayOpacity }),
    setSpeed: (speed) => update({ speed }),
    setAnimate: (animate) => update({ animate }),
    applySchemeDefaults: (scheme) => {
      const defaults = defaultSettingsForScheme(scheme);

      update({ presetId: defaults.presetId, effect: defaults.effect });
    },
  };
});

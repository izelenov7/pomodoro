import { create } from 'zustand';
import {
  loadBackgroundSettings,
  normalizeBackgroundSettings,
  saveBackgroundSettings,
  type BackgroundSettings,
  type BackgroundSource,
} from '../lib/backgroundSettings';
import {
  DEFAULT_THEME,
  DEFAULT_THEME_BY_SCHEME,
  isThemeId,
  normalizeThemeId,
  THEMES,
  type BackgroundEffect,
  type ColorScheme,
  type ThemeId,
} from '../lib/themes';
import { loadThemeId, saveThemeId } from '../lib/themeStorage';

export interface BackgroundStore extends BackgroundSettings {
  themeId: ThemeId;
  setTheme: (themeId: ThemeId) => void;
  /** Переключатель в шапке: светлая схема <-> тёмная, каждая помнит свою последнюю тему */
  toggleScheme: () => void;
  setSource: (source: BackgroundSource) => void;
  setActiveImage: (imageId: number | null) => void;
  setEffect: (effect: BackgroundEffect) => void;
  setOverlayOpacity: (value: number) => void;
  setSpeed: (value: number) => void;
  setAnimate: (value: boolean) => void;
  setImageDim: (value: number) => void;
  setImageBlur: (value: number) => void;
  /** Импорт резервной копии: заменить настройки фона и тему разом */
  replaceAll: (settings: BackgroundSettings, themeId: ThemeId) => void;
}

const initialSettings = loadBackgroundSettings();
const initialTheme = loadThemeId();

function otherScheme(scheme: ColorScheme): ColorScheme {
  return scheme === 'dark' ? 'light' : 'dark';
}

export const useBackgroundStore = create<BackgroundStore>((set, get) => {
  const update = (patch: Partial<BackgroundSettings>): void => {
    const settings = normalizeBackgroundSettings({ ...get(), ...patch });

    saveBackgroundSettings(settings);
    set(settings);
  };

  return {
    ...initialSettings,
    themeId: initialTheme,
    setTheme: (themeId) => {
      const theme = THEMES[themeId];

      saveThemeId(themeId);
      update({
        // Эффект возвращаем к фирменному для темы: палитра и движение должны оставаться согласованными
        effect: theme.effect,
        lastThemeByScheme: { ...get().lastThemeByScheme, [theme.scheme]: themeId },
      });
      set({ themeId });
    },
    toggleScheme: () => {
      const target = otherScheme(THEMES[get().themeId].scheme);
      const remembered = get().lastThemeByScheme[target];

      get().setTheme(isThemeId(remembered) ? remembered : DEFAULT_THEME_BY_SCHEME[target]);
    },
    setSource: (source) => update({ source }),
    setActiveImage: (activeImageId) =>
      update(activeImageId === null ? { activeImageId } : { activeImageId, source: 'image' }),
    setEffect: (effect) => update({ effect }),
    setOverlayOpacity: (overlayOpacity) => update({ overlayOpacity }),
    setSpeed: (speed) => update({ speed }),
    setAnimate: (animate) => update({ animate }),
    setImageDim: (imageDim) => update({ imageDim }),
    setImageBlur: (imageBlur) => update({ imageBlur }),
    replaceAll: (settings, themeId) => {
      const normalized = normalizeBackgroundSettings(settings);
      const theme = normalizeThemeId(themeId, DEFAULT_THEME);

      saveBackgroundSettings(normalized);
      saveThemeId(theme);
      set({ ...normalized, themeId: theme });
    },
  };
});

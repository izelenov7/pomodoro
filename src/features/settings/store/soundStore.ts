import { create } from 'zustand';
import { playSound } from '@/shared/audio/audioEngine';
import type { SoundId } from '@/shared/audio/sounds';
import {
  loadSoundSettings,
  normalizeSoundSettings,
  saveSoundSettings,
  type SoundSettings,
} from '../lib/soundSettings';

export interface SoundStore extends SoundSettings {
  setEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  setFocusEndSound: (sound: SoundId) => void;
  setBreakEndSound: (sound: SoundId) => void;
  /** Прослушивание не зависит от флага «Включён»: иначе сигнал не подобрать */
  preview: (sound: SoundId) => void;
  /** Импорт резервной копии: заменить все настройки разом */
  replaceAll: (settings: SoundSettings) => void;
}

const initialSettings = loadSoundSettings();

export const useSoundStore = create<SoundStore>((set, get) => {
  const update = (patch: Partial<SoundSettings>): void => {
    const settings = normalizeSoundSettings({ ...get(), ...patch });

    saveSoundSettings(settings);
    set(settings);
  };

  return {
    ...initialSettings,
    setEnabled: (enabled) => update({ enabled }),
    setVolume: (volume) => update({ volume }),
    setFocusEndSound: (focusEndSound) => update({ focusEndSound }),
    setBreakEndSound: (breakEndSound) => update({ breakEndSound }),
    preview: (sound) => {
      void playSound(sound, get().volume);
    },
    replaceAll: (settings) => update({ ...settings }),
  };
});

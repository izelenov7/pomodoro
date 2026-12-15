import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/audio/audioEngine', () => ({
  playSound: vi.fn().mockResolvedValue(undefined),
  unlockAudio: vi.fn().mockResolvedValue(undefined),
  isAudioSupported: vi.fn(() => true),
}));

import { playSound } from '@/shared/audio/audioEngine';
import { DEFAULT_SOUND_SETTINGS, SOUND_SETTINGS_STORAGE_KEY } from '../lib/soundSettings';
import { useSoundStore } from './soundStore';

function stored(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY) ?? '{}');
}

describe('soundStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    useSoundStore.setState({ ...DEFAULT_SOUND_SETTINGS });
  });

  it('меняет громкость, нормализует её и пишет в localStorage', () => {
    useSoundStore.getState().setVolume(0.4);

    expect(useSoundStore.getState().volume).toBe(0.4);
    expect(stored().volume).toBe(0.4);

    useSoundStore.getState().setVolume(7);

    expect(useSoundStore.getState().volume).toBe(1);
  });

  it('выбирает сигналы для фокуса и перерыва', () => {
    useSoundStore.getState().setFocusEndSound('bell');
    useSoundStore.getState().setBreakEndSound('drop');

    const state = useSoundStore.getState();
    expect(state.focusEndSound).toBe('bell');
    expect(state.breakEndSound).toBe('drop');
    expect(stored().focusEndSound).toBe('bell');
    expect(stored().breakEndSound).toBe('drop');
  });

  it('переключает звуковые уведомления', () => {
    useSoundStore.getState().setEnabled(false);

    expect(useSoundStore.getState().enabled).toBe(false);
    expect(stored().enabled).toBe(false);
  });

  it('прослушивание играет сигнал с текущей громкостью', () => {
    useSoundStore.getState().setVolume(0.3);
    useSoundStore.getState().preview('harp');

    expect(playSound).toHaveBeenCalledWith('harp', 0.3);
  });

  it('прослушивание работает и при выключенных уведомлениях', () => {
    useSoundStore.getState().setEnabled(false);
    useSoundStore.getState().preview('bell');

    expect(playSound).toHaveBeenCalledTimes(1);
  });
});

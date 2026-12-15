import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/audio/audioEngine', () => ({
  playSound: vi.fn().mockResolvedValue(undefined),
  unlockAudio: vi.fn().mockResolvedValue(undefined),
  isAudioSupported: vi.fn(() => true),
}));

import { emitTimerEvents } from '@/features/timer/lib/timerEvents';
import type { TimerEvent, TimerPhase } from '@/features/timer/lib/timerEngine';
import { playSound, unlockAudio } from '@/shared/audio/audioEngine';
import { DEFAULT_SOUND_SETTINGS, type SoundSettings } from '../lib/soundSettings';
import { useSoundStore } from '../store/soundStore';
import { soundForCompletedPhase, usePhaseSounds } from './usePhaseSounds';

function completed(phase: TimerPhase): TimerEvent[] {
  return [{ type: 'phaseCompleted', phase, at: 1 }];
}

describe('soundForCompletedPhase', () => {
  const settings: SoundSettings = {
    ...DEFAULT_SOUND_SETTINGS,
    focusEndSound: 'chime',
    breakEndSound: 'harp',
  };

  it('после фокуса выбирает сигнал фокуса, после перерыва — сигнал перерыва', () => {
    expect(soundForCompletedPhase(settings, 'focus')).toBe('chime');
    expect(soundForCompletedPhase(settings, 'shortBreak')).toBe('harp');
    expect(soundForCompletedPhase(settings, 'longBreak')).toBe('harp');
  });

  it('при выключенном звуке возвращает null', () => {
    expect(soundForCompletedPhase({ ...settings, enabled: false }, 'focus')).toBeNull();
  });
});

describe('usePhaseSounds', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    useSoundStore.setState({ ...DEFAULT_SOUND_SETTINGS, volume: 0.5 });
  });

  it('играет сигнал по событию завершения фокуса', () => {
    renderHook(() => usePhaseSounds());

    act(() => {
      emitTimerEvents(completed('focus'));
    });

    expect(playSound).toHaveBeenCalledWith('chime', 0.5);
  });

  it('после перерыва играет сигнал перерыва', () => {
    useSoundStore.setState({ breakEndSound: 'drop' });
    renderHook(() => usePhaseSounds());

    act(() => {
      emitTimerEvents(completed('longBreak'));
    });

    expect(playSound).toHaveBeenCalledWith('drop', 0.5);
  });

  it('молчит, когда уведомления выключены', () => {
    useSoundStore.setState({ enabled: false });
    renderHook(() => usePhaseSounds());

    act(() => {
      emitTimerEvents(completed('focus'));
    });

    expect(playSound).not.toHaveBeenCalled();
  });

  it('не реагирует на события начала и пропуска фазы', () => {
    renderHook(() => usePhaseSounds());

    act(() => {
      emitTimerEvents([
        { type: 'phaseStarted', phase: 'focus', at: 1 },
        { type: 'phaseSkipped', from: 'focus', to: 'shortBreak', at: 2 },
      ]);
    });

    expect(playSound).not.toHaveBeenCalled();
  });

  it('после размонтирования отписывается от событий', () => {
    const { unmount } = renderHook(() => usePhaseSounds());
    unmount();

    emitTimerEvents(completed('focus'));

    expect(playSound).not.toHaveBeenCalled();
  });

  it('снимает блокировку звука первым жестом пользователя', () => {
    renderHook(() => usePhaseSounds());

    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
    });

    expect(unlockAudio).toHaveBeenCalledTimes(1);
  });
});

import { useEffect } from 'react';
import { onTimerEvent } from '@/features/timer/lib/timerEvents';
import type { TimerPhase } from '@/features/timer/lib/timerEngine';
import { playSound, unlockAudio } from '@/shared/audio/audioEngine';
import type { SoundId } from '@/shared/audio/sounds';
import type { SoundSettings } from '../lib/soundSettings';
import { useSoundStore } from '../store/soundStore';

export function soundForCompletedPhase(
  settings: SoundSettings,
  completedPhase: TimerPhase,
): SoundId | null {
  if (!settings.enabled) {
    return null;
  }

  return completedPhase === 'focus' ? settings.focusEndSound : settings.breakEndSound;
}

/**
 * Подписка на события движка и снятие блокировки звука первым жестом. Живёт в App,
 * а не во вьюхе таймера: сигнал нужен, даже когда пользователь ушёл в задачи или заметки.
 */
export function usePhaseSounds(): void {
  useEffect(() => {
    const unlock = (): void => {
      void unlockAudio();
    };

    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    const unsubscribe = onTimerEvent((event) => {
      if (event.type !== 'phaseCompleted') {
        return;
      }

      const settings = useSoundStore.getState();
      const sound = soundForCompletedPhase(settings, event.phase);

      if (sound) {
        void playSound(sound, settings.volume);
      }
    });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      unsubscribe();
    };
  }, []);
}

import { useEffect } from 'react';
import { onTimerEvent } from '@/features/timer/lib/timerEvents';
import { useTimerStore } from '@/features/timer/store/timerStore';
import { loadNotificationsEnabled } from '../lib/notificationSettings';
import { showPhaseNotification } from '../lib/notifications';

/**
 * Подписка на события фаз, а не на состояние: уведомление не провоцирует перерисовки React,
 * а флаг согласия читается в момент события — переключатель действует без перезагрузки.
 */
export function usePhaseNotifications(): void {
  useEffect(
    () =>
      onTimerEvent((event) => {
        if (event.type !== 'phaseCompleted' || !loadNotificationsEnabled()) {
          return;
        }

        // Событие эмитится после обновления стора: текущая фаза уже следующая
        showPhaseNotification(event.phase, useTimerStore.getState().phase);
      }),
    [],
  );
}

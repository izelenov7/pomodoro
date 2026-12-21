import { PHASE_LABELS, type TimerPhase } from '@/features/timer/lib/timerEngine';

export const NOTIFICATION_TAG = 'pomodoro-phase';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }

  return window.Notification.permission;
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }

  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

/**
 * Уведомление о завершении фазы: заголовок — завершившаяся фаза, текст — следующая.
 * Тег один на все: новое уведомление заменяет прежнее, а не складывается в стопку.
 */
export function showPhaseNotification(completed: TimerPhase, next: TimerPhase): void {
  if (notificationPermission() !== 'granted') {
    return;
  }

  try {
    new window.Notification(`${PHASE_LABELS[completed]} завершён`, {
      body: `Следующая фаза: ${PHASE_LABELS[next].toLowerCase()}`,
      tag: NOTIFICATION_TAG,
      icon: `${import.meta.env.BASE_URL}icons/pwa-192x192.png`,
    });
  } catch {
    // На части платформ конструктор бросает исключение (например, требует service worker) —
    // звуковой сигнал из usePhaseSounds всё равно прозвучит
  }
}

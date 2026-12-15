import { useEffect } from 'react';
import { useTasksStore } from '../store/tasksStore';

const CHECK_INTERVAL_MS = 30_000;

/**
 * День должен меняться в полночь, даже если страница открыта всю ночь: список задач
 * переезжает на новую дату, а вчерашний уходит в историю.
 */
export function useCurrentDay(intervalMs: number = CHECK_INTERVAL_MS): void {
  const refreshToday = useTasksStore((state) => state.refreshToday);

  useEffect(() => {
    const timerId = window.setInterval(refreshToday, intervalMs);

    const onVisible = (): void => {
      if (!document.hidden) {
        refreshToday();
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refreshToday, intervalMs]);
}

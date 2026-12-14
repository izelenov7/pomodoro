import { useEffect } from 'react';
import { useTimerStore } from '../store/timerStore';

const DEFAULT_TICK_INTERVAL_MS = 250;

/**
 * Тикер живёт на уровне приложения, а не во вьюхе таймера: отсчёт должен продолжаться, когда
 * пользователь ушёл в задачи или заметки. Точность обеспечивает endsAt, а не частота интервала,
 * поэтому троттлинг setInterval в фоновых вкладках на результат не влияет — resync по
 * visibilitychange и focus догоняет состояние после пробуждения вкладки.
 */
export function useTimerTicker(intervalMs: number = DEFAULT_TICK_INTERVAL_MS): void {
  const tick = useTimerStore((state) => state.tick);

  useEffect(() => {
    const timerId = window.setInterval(() => tick(Date.now()), intervalMs);
    const resync = (): void => tick(Date.now());

    document.addEventListener('visibilitychange', resync);
    window.addEventListener('focus', resync);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('focus', resync);
    };
  }, [tick, intervalMs]);
}

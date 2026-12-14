import { useEffect } from 'react';
import { formatClock, PHASE_LABELS, remainingMsOf } from '../lib/timerEngine';
import { useTimerStore } from '../store/timerStore';

const APP_TITLE = 'Помодоро';

/**
 * Показывает остаток времени в заголовке вкладки, чтобы прогресс был виден, когда пользователь
 * ушёл на другой сайт. Зависимость — уже отформатированная строка, поэтому заголовок
 * перезаписывается раз в секунду, а не на каждый тик.
 */
export function useTimerDocumentTitle(): void {
  const status = useTimerStore((state) => state.status);
  const phase = useTimerStore((state) => state.phase);
  const clock = useTimerStore((state) => formatClock(remainingMsOf(state)));

  useEffect(() => {
    if (status === 'idle') {
      document.title = APP_TITLE;
      return;
    }

    const suffix = status === 'paused' ? ' (пауза)' : '';
    document.title = `${clock} · ${PHASE_LABELS[phase]}${suffix} — ${APP_TITLE}`;
  }, [status, phase, clock]);
}

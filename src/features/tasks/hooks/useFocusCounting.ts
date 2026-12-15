import { useEffect } from 'react';
import { onTimerEvent } from '@/features/timer/lib/timerEvents';
import { useTasksStore } from '../store/tasksStore';

/**
 * Считает фокусы по активной задаче. Подписка на события движка, а не на состояние:
 * счётчик должен расти, даже когда раздел задач не открыт.
 */
export function useFocusCounting(): void {
  useEffect(
    () =>
      onTimerEvent((event) => {
        if (event.type !== 'phaseCompleted' || event.phase !== 'focus') {
          return;
        }

        void useTasksStore.getState().registerCompletedFocus();
      }),
    [],
  );
}

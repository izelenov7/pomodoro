import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/shared/ui';
import type { TimerStatus } from '../lib/timerEngine';

const PRIMARY_LABELS: Record<TimerStatus, string> = {
  idle: 'Старт',
  running: 'Пауза',
  paused: 'Продолжить',
};

interface TimerControlsProps {
  status: TimerStatus;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSkip: () => void;
}

export function TimerControls({ status, onStart, onPause, onReset, onSkip }: TimerControlsProps) {
  const label = PRIMARY_LABELS[status];

  const handlePrimary = (): void => {
    if (status === 'running') {
      onPause();
    } else {
      // start продолжает с сохранённого остатка, поэтому покрывает и покой, и паузу
      onStart();
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button size="lg" onClick={handlePrimary} aria-label={label} className="min-w-44 text-base">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {label}
          </motion.span>
        </AnimatePresence>
      </Button>

      <Button variant="secondary" onClick={onSkip}>
        Пропустить
      </Button>
      <Button variant="ghost" onClick={onReset}>
        Сброс
      </Button>
    </div>
  );
}

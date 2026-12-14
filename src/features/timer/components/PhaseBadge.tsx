import { AnimatePresence, motion } from 'motion/react';
import { PHASE_COLOR_VARS } from '../lib/phaseTheme';
import { PHASE_LABELS, type TimerPhase, type TimerStatus } from '../lib/timerEngine';

const STATUS_LABELS: Record<TimerStatus, string> = {
  idle: 'готов к работе',
  running: 'идёт отсчёт',
  paused: 'на паузе',
};

interface PhaseBadgeProps {
  phase: TimerPhase;
  status: TimerStatus;
}

export function PhaseBadge({ phase, status }: PhaseBadgeProps) {
  const running = status === 'running';

  return (
    <div className="flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-1.5 shadow-[var(--shadow)] backdrop-blur-xl">
      <span className="relative flex h-2.5 w-2.5 items-center justify-center" aria-hidden="true">
        <motion.span
          className="absolute inset-0 rounded-full transition-colors duration-500"
          style={{ backgroundColor: PHASE_COLOR_VARS[phase] }}
          animate={{
            opacity: running ? [0.35, 0.85, 0.35] : 0.4,
            scale: running ? [1, 1.5, 1] : 1,
          }}
          transition={{
            duration: 2.6,
            ease: 'easeInOut',
            repeat: running ? Infinity : 0,
          }}
        />
      </span>

      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={phase}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.2 }}
          className="text-sm font-semibold text-ink"
        >
          {PHASE_LABELS[phase]}
        </motion.span>
      </AnimatePresence>

      <span className="text-xs text-muted">{STATUS_LABELS[status]}</span>
    </div>
  );
}

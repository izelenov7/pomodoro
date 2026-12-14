import { motion } from 'motion/react';
import { formatClock, type TimerPhase, type TimerStatus } from '../lib/timerEngine';
import { PHASE_COLOR_VARS } from '../lib/phaseTheme';

const SIZE = 320;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CENTER = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface TimerRingProps {
  phase: TimerPhase;
  status: TimerStatus;
  remainingMs: number;
  totalMs: number;
}

export function TimerRing({ phase, status, remainingMs, totalMs }: TimerRingProps) {
  const progress = totalMs > 0 ? Math.min(1, Math.max(0, remainingMs / totalMs)) : 0;
  const color = PHASE_COLOR_VARS[phase];
  const running = status === 'running';

  return (
    <div className="relative w-[min(78vw,20rem)]" style={{ aspectRatio: '1 / 1' }}>
      <div
        aria-hidden="true"
        className="absolute inset-[14%] rounded-full blur-3xl transition-[background-color,opacity] duration-700"
        style={{ backgroundColor: color, opacity: running ? 0.22 : 0.09 }}
      />

      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="relative h-full w-full"
        role="img"
        aria-label={`Осталось ${formatClock(remainingMs)} из ${formatClock(totalMs)}`}
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth={STROKE}
          opacity={0.9}
        />
        <motion.circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
          className="transition-[stroke] duration-700"
          animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - progress) }}
          transition={{ duration: 0.3, ease: 'linear' }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
        <motion.span
          className="font-mono text-[clamp(2.5rem,11vw,3.75rem)] font-semibold leading-none tabular-nums text-ink"
          animate={{ opacity: status === 'paused' ? 0.6 : 1, scale: running ? 1 : 0.97 }}
          transition={{ duration: 0.3 }}
        >
          {formatClock(remainingMs)}
        </motion.span>
        <span className="font-mono text-xs tracking-wide text-muted">
          из {formatClock(totalMs)}
        </span>
      </div>
    </div>
  );
}

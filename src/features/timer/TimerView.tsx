import { motion } from 'motion/react';
import { ActiveTaskLine } from '@/features/tasks/components/ActiveTaskLine';
import { useDebugMode } from '@/shared/hooks/useDebugMode';
import { CycleDots } from './components/CycleDots';
import { CurrentClock } from './components/CurrentClock';
import { PhaseBadge } from './components/PhaseBadge';
import { TimerControls } from './components/TimerControls';
import { TimerDebugPanel } from './components/TimerDebugPanel';
import { TimerRing } from './components/TimerRing';
import { phaseDurationMs, remainingMsOf } from './lib/timerEngine';
import { useTimerStore } from './store/timerStore';

export function TimerView() {
  const debug = useDebugMode();
  const status = useTimerStore((state) => state.status);
  const phase = useTimerStore((state) => state.phase);
  const remainingMs = useTimerStore((state) => remainingMsOf(state));
  const totalMs = useTimerStore((state) => phaseDurationMs(state.phase, state.settings));
  const completedFocusCycles = useTimerStore((state) => state.completedFocusCycles);
  const completedFocusTotal = useTimerStore((state) => state.completedFocusTotal);
  const cyclesUntilLongBreak = useTimerStore((state) => state.settings.cyclesUntilLongBreak);
  const start = useTimerStore((state) => state.start);
  const pause = useTimerStore((state) => state.pause);
  const reset = useTimerStore((state) => state.reset);
  const skip = useTimerStore((state) => state.skip);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="relative flex w-full flex-col items-center gap-7 py-2"
    >
      <div className="absolute top-0 right-0">
        <CurrentClock />
      </div>

      <PhaseBadge phase={phase} status={status} />

      <TimerRing phase={phase} status={status} remainingMs={remainingMs} totalMs={totalMs} />

      <ActiveTaskLine />

      <CycleDots
        cycles={cyclesUntilLongBreak}
        completed={completedFocusCycles}
        totalCompleted={completedFocusTotal}
      />

      <TimerControls
        status={status}
        onStart={start}
        onPause={pause}
        onReset={reset}
        onSkip={skip}
      />

      <p className="text-center text-xs text-muted">
        Space — старт и пауза · R — сброс · S — пропуск фазы
      </p>

      {debug ? (
        <div className="w-full">
          <TimerDebugPanel />
        </div>
      ) : null}
    </motion.div>
  );
}

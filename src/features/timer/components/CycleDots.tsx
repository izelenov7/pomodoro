import { motion } from 'motion/react';
import { cn } from '@/shared/lib/utils';
import { PHASE_COLOR_VARS } from '../lib/phaseTheme';

// Больше дюжины точек в ряд уже не читаются — показываем максимум, точные числа даёт счётчик ниже
const MAX_VISIBLE_DOTS = 12;

interface CycleDotsProps {
  cycles: number;
  completed: number;
  totalCompleted: number;
}

export function CycleDots({ cycles, completed, totalCompleted }: CycleDotsProps) {
  const visible = Math.max(1, Math.min(cycles, MAX_VISIBLE_DOTS));

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className="flex items-center gap-2"
        role="img"
        aria-label={`Завершено ${completed} из ${cycles} фокусов цикла`}
      >
        {Array.from({ length: visible }, (_, index) => {
          const filled = index < completed;

          return (
            <motion.span
              key={index}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: filled ? 1 : 0.55 }}
              transition={{ type: 'spring', stiffness: 380, damping: 22, delay: index * 0.03 }}
              className={cn(
                'h-2.5 w-2.5 rounded-full transition-colors duration-500',
                !filled && 'border border-line',
              )}
              style={{
                backgroundColor: filled ? PHASE_COLOR_VARS.focus : 'var(--surface-muted)',
              }}
              aria-hidden="true"
            />
          );
        })}
      </div>

      <span className="text-xs text-muted">
        Цикл {completed} из {cycles} · всего фокусов: {totalCompleted}
      </span>
    </div>
  );
}

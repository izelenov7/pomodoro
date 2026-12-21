import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from './Button';

export interface UndoToastProps {
  visible: boolean;
  message: string;
  undoLabel?: string;
  durationMs: number;
  onUndo: () => void;
  onExpire: () => void;
}

/**
 * Плашка мгновенного действия с отменой. Общая для задач и заметок: таймер и анимация здесь,
 * а данные и текст — у вызывающей фичи.
 */
export function UndoToast({
  visible,
  message,
  undoLabel = 'Отменить',
  durationMs,
  onUndo,
  onExpire,
}: UndoToastProps) {
  useEffect(() => {
    if (!visible) {
      return;
    }

    const timerId = window.setTimeout(onExpire, durationMs);

    return () => window.clearTimeout(timerId);
  }, [visible, durationMs, onExpire]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-line bg-surface-solid px-4 py-3 shadow-[var(--shadow)]"
        >
          <span className="text-sm text-ink">{message}</span>
          <Button size="sm" variant="secondary" onClick={onUndo}>
            {undoLabel}
          </Button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

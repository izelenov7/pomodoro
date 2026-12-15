import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/shared/ui';
import { UNDO_TIMEOUT_MS, useTasksStore } from '../store/tasksStore';

export function UndoToast() {
  const removed = useTasksStore((state) => state.removed);
  const undoRemove = useTasksStore((state) => state.undoRemove);
  const discardRemoved = useTasksStore((state) => state.discardRemoved);

  useEffect(() => {
    if (removed.length === 0) {
      return;
    }

    const timerId = window.setTimeout(discardRemoved, UNDO_TIMEOUT_MS);

    return () => window.clearTimeout(timerId);
  }, [removed, discardRemoved]);

  return (
    <AnimatePresence>
      {removed.length > 0 ? (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-line bg-surface-solid px-4 py-3 shadow-[var(--shadow)]"
        >
          <span className="text-sm text-ink">Задача удалена</span>
          <Button size="sm" variant="secondary" onClick={() => void undoRemove()}>
            Отменить
          </Button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

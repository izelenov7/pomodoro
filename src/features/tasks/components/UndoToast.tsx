import { UndoToast } from '@/shared/ui';
import { UNDO_TIMEOUT_MS, useTasksStore } from '../store/tasksStore';

export function TasksUndoToast() {
  const removed = useTasksStore((state) => state.removed);
  const undoRemove = useTasksStore((state) => state.undoRemove);
  const discardRemoved = useTasksStore((state) => state.discardRemoved);

  return (
    <UndoToast
      visible={removed.length > 0}
      message="Задача удалена"
      durationMs={UNDO_TIMEOUT_MS}
      onUndo={() => void undoRemove()}
      onExpire={discardRemoved}
    />
  );
}

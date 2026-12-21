import { UndoToast } from '@/shared/ui';
import { UNDO_TIMEOUT_MS, useNotesStore } from '../store/notesStore';

export function NotesUndoToast() {
  const removed = useNotesStore((state) => state.removed);
  const undoRemove = useNotesStore((state) => state.undoRemove);
  const discardRemoved = useNotesStore((state) => state.discardRemoved);

  return (
    <UndoToast
      visible={removed.length > 0}
      message="Заметка удалена"
      durationMs={UNDO_TIMEOUT_MS}
      onUndo={() => void undoRemove()}
      onExpire={discardRemoved}
    />
  );
}

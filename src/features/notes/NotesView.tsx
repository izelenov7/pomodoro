import { useEffect } from 'react';
import { cn } from '@/shared/lib/utils';
import { NoteEditor } from './components/NoteEditor';
import { NotesList } from './components/NotesList';
import { NotesUndoToast } from './components/NotesUndoToast';
import { useNotesStore } from './store/notesStore';

export function NotesView() {
  const load = useNotesStore((state) => state.load);
  const flush = useNotesStore((state) => state.flush);
  const selectedId = useNotesStore((state) => state.selectedId);
  const error = useNotesStore((state) => state.error);

  useEffect(() => {
    void load();
  }, [load]);

  // Дебаунс может не успеть сработать, если вкладку спрятали или закрыли — сохраняем принудительно
  useEffect(() => {
    const onVisibilityChange = (): void => {
      if (document.hidden) {
        void flush();
      }
    };

    const onPageHide = (): void => {
      void flush();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [flush]);

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-phase-focus"
        >
          {error}
        </p>
      ) : null}

      <div className="grid items-start gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
        <div className={cn(selectedId !== null && 'hidden md:block')}>
          <NotesList />
        </div>
        <div className={cn(selectedId === null && 'hidden md:block')}>
          <NoteEditor />
        </div>
      </div>

      <NotesUndoToast />
    </div>
  );
}

import { AnimatePresence, motion } from 'motion/react';
import type { NoteRecord } from '@/shared/db/database';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui';
import { formatUpdatedAt, notePreview, noteTitle } from '../lib/notes';
import { useNotesStore } from '../store/notesStore';

interface NoteListItemProps {
  note: NoteRecord;
  selected: boolean;
  onSelect: (id: number | null) => void;
  onRemove: (id: number) => void;
}

function NoteListItem({ note, selected, onSelect, onRemove }: NoteListItemProps) {
  const id = note.id ?? 0;
  const title = noteTitle(note.title);
  const preview = notePreview(note.body);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'group rounded-xl border bg-surface px-3 py-2 backdrop-blur-xl transition-colors duration-200',
        selected ? 'border-accent' : 'border-line hover:border-muted',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelect(id)}
          aria-label={`Открыть заметку: ${title}`}
          className="min-w-0 flex-1 text-left"
        >
          <span className="block truncate text-sm font-medium text-ink">{title}</span>
          <span className="mt-0.5 block truncate text-xs text-muted">
            {preview.length > 0 ? preview : 'Пусто'}
          </span>
          <span className="mt-1 block font-mono text-[11px] text-muted">
            {formatUpdatedAt(note.updatedAt)}
          </span>
        </button>

        <button
          type="button"
          aria-label={`Удалить заметку: ${title}`}
          onClick={() => onRemove(id)}
          className={cn(
            'shrink-0 rounded-lg px-2 py-1 text-xs text-muted transition-all duration-200',
            'hover:text-phase-focus focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] md:opacity-0 md:group-hover:opacity-100',
          )}
        >
          Удалить
        </button>
      </div>
    </motion.li>
  );
}

export function NotesList() {
  const items = useNotesStore((state) => state.items);
  const selectedId = useNotesStore((state) => state.selectedId);
  const status = useNotesStore((state) => state.status);
  const select = useNotesStore((state) => state.select);
  const create = useNotesStore((state) => state.create);
  const remove = useNotesStore((state) => state.remove);

  return (
    <div className="flex flex-col gap-3">
      <Button onClick={() => void create()} className="w-full">
        Новая заметка
      </Button>

      {status === 'loading' ? (
        <p className="text-xs text-muted">Читаем заметки из хранилища браузера</p>
      ) : null}

      {items.length === 0 ? (
        <p className="text-sm text-muted">Заметок пока нет — создайте первую.</p>
      ) : (
        <ul className="flex list-none flex-col gap-2 p-0">
          <AnimatePresence initial={false}>
            {items.map((note) => (
              <NoteListItem
                key={note.id}
                note={note}
                selected={note.id === selectedId}
                onSelect={(id) => void select(id)}
                onRemove={(id) => void remove(id)}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

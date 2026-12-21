import { Button, Card } from '@/shared/ui';
import { useNotesStore } from '../store/notesStore';

export function NoteEditor() {
  const selectedId = useNotesStore((state) => state.selectedId);
  const draftTitle = useNotesStore((state) => state.draftTitle);
  const draftBody = useNotesStore((state) => state.draftBody);
  const dirty = useNotesStore((state) => state.dirty);
  const saving = useNotesStore((state) => state.saving);
  const setDraftTitle = useNotesStore((state) => state.setDraftTitle);
  const setDraftBody = useNotesStore((state) => state.setDraftBody);
  const flush = useNotesStore((state) => state.flush);
  const select = useNotesStore((state) => state.select);
  const remove = useNotesStore((state) => state.remove);

  if (selectedId === null) {
    return (
      <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
        <p className="text-sm text-muted">Выберите заметку в списке или создайте новую</p>
        <p className="text-xs text-muted">
          Текст сохраняется автоматически во время ввода, а также при потере фокуса и закрытии
          вкладки
        </p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Button size="sm" variant="ghost" className="md:hidden" onClick={() => void select(null)}>
          К списку
        </Button>
        <span role="status" className="ml-auto text-xs text-muted">
          {saving || dirty ? 'Сохраняем' : 'Все изменения сохранены'}
        </span>
      </div>

      <input
        value={draftTitle}
        onChange={(event) => setDraftTitle(event.target.value)}
        onBlur={() => void flush()}
        placeholder="Заголовок"
        aria-label="Заголовок заметки"
        className="w-full border-none bg-transparent text-lg font-semibold tracking-tight text-ink placeholder:font-normal placeholder:text-muted focus-visible:outline-none"
      />

      <textarea
        value={draftBody}
        onChange={(event) => setDraftBody(event.target.value)}
        onBlur={() => void flush()}
        placeholder="Текст заметки"
        aria-label="Текст заметки"
        rows={14}
        className="w-full resize-y rounded-xl border border-line bg-surface-solid px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      />

      <div className="flex justify-end">
        <Button size="sm" variant="ghost" onClick={() => void remove(selectedId)}>
          Удалить заметку
        </Button>
      </div>
    </Card>
  );
}

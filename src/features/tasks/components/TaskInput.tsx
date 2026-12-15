import { useState, type KeyboardEvent } from 'react';
import { Button } from '@/shared/ui';
import { useTasksStore } from '../store/tasksStore';

export function TaskInput() {
  const addFromText = useTasksStore((state) => state.addFromText);
  const [value, setValue] = useState('');

  const submit = async (): Promise<void> => {
    const added = await addFromText(value);

    if (added > 0) {
      setValue('');
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">Что нужно сделать?</span>
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={3}
          placeholder="Каждая строка становится отдельной задачей"
          className="w-full resize-y rounded-xl border border-line bg-surface-solid px-3 py-2 text-sm text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        />
      </label>

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted">Ctrl+Enter — добавить</span>
        <Button type="submit" disabled={value.trim().length === 0}>
          Добавить
        </Button>
      </div>
    </form>
  );
}

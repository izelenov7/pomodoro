import { Pin, X } from 'lucide-react';
import { useTasksStore } from '../store/tasksStore';

/**
 * Активная задача показана там, где идёт фокус — под кольцом таймера, а не пилюлей над
 * разделами: контекст без дублирования списка и без съеденной вертикали.
 */
export function ActiveTaskLine() {
  const activeTask = useTasksStore((state) => state.activeTask);
  const setActive = useTasksStore((state) => state.setActive);

  if (!activeTask) {
    return null;
  }

  return (
    <div className="flex min-w-0 max-w-full items-center justify-center gap-2 px-2">
      <span className="shrink-0 text-accent">
        <Pin size={16} fill="currentColor" />
      </span>
      <span className="min-w-0 truncate text-sm text-ink" title={activeTask.title}>
        {activeTask.title}
      </span>
      {activeTask.focusCount > 0 ? (
        <span className="shrink-0 font-mono text-xs text-muted">
          фокусов: {activeTask.focusCount}
        </span>
      ) : null}
      <button
        type="button"
        aria-label="Сбросить активную задачу"
        onClick={() => void setActive(null)}
        className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      >
        <X size={16} />
      </button>
    </div>
  );
}

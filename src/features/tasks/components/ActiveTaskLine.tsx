import { useTasksStore } from '../store/tasksStore';
import { PinIcon } from './TaskItem';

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
        <PinIcon filled />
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
        className="shrink-0 rounded-lg p-1 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      >
        <svg
          viewBox="0 0 16 16"
          width="12"
          height="12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}

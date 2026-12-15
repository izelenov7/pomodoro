import { useTasksStore } from '../store/tasksStore';

/** Название активной задачи видно поверх любого раздела: понятно, над чем идёт фокус */
export function ActiveTaskBadge() {
  const activeTask = useTasksStore((state) => state.activeTask);
  const setActive = useTasksStore((state) => state.setActive);

  if (!activeTask) {
    return null;
  }

  return (
    <div className="flex w-full max-w-md items-center gap-2 self-center rounded-full border border-line bg-surface px-4 py-1.5 shadow-[var(--shadow)] backdrop-blur-xl">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-phase-focus" />
      <span className="min-w-0 flex-1 truncate text-sm text-ink" title={activeTask.title}>
        {activeTask.title}
      </span>
      {activeTask.focusCount > 0 ? (
        <span className="shrink-0 font-mono text-xs text-muted">
          фокусов: {activeTask.focusCount}
        </span>
      ) : null}
      <button
        type="button"
        onClick={() => void setActive(null)}
        className="shrink-0 text-xs text-muted underline underline-offset-2 transition-colors hover:text-ink"
      >
        сбросить
      </button>
    </div>
  );
}

import { useUiStore, VIEW_IDS, VIEW_LABELS } from '@/app/store/uiStore';
import { cn } from '@/shared/lib/utils';
import { useRovingTablist } from '@/shared/hooks/useRovingTablist';

export function ViewNav() {
  const view = useUiStore((state) => state.view);
  const setView = useUiStore((state) => state.setView);
  const { onKeyDown, refFor, tabIndexFor } = useRovingTablist(VIEW_IDS, view, setView);

  return (
    <div
      role="tablist"
      aria-label="Разделы приложения"
      onKeyDown={onKeyDown}
      className="mt-5 flex gap-1 rounded-2xl border border-line bg-surface p-1 shadow-[var(--shadow)] backdrop-blur-xl"
    >
      {VIEW_IDS.map((id) => {
        const active = id === view;

        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            ref={refFor(id)}
            aria-selected={active}
            aria-controls={`panel-${id}`}
            tabIndex={tabIndexFor(id)}
            onClick={() => setView(id)}
            className={cn(
              'flex-1 whitespace-nowrap rounded-xl px-1.5 py-2 text-xs font-medium transition-all duration-200 sm:px-2 sm:text-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
              active
                ? 'bg-surface-solid text-ink shadow-sm'
                : 'text-muted hover:bg-surface-muted hover:text-ink',
            )}
          >
            {VIEW_LABELS[id]}
          </button>
        );
      })}
    </div>
  );
}

import { useRef, type KeyboardEvent } from 'react';
import { useUiStore, VIEW_IDS, VIEW_LABELS, type ViewId } from '@/app/store/uiStore';
import { cn } from '@/shared/lib/utils';

/**
 * Паттерн вкладок по ARIA APG: фокус держит активная вкладка (roving tabindex),
 * стрелки и Home/End перемещают его и сразу переключают раздел.
 */
export function ViewNav() {
  const view = useUiStore((state) => state.view);
  const setView = useUiStore((state) => state.setView);
  const tabRefs = useRef<Partial<Record<ViewId, HTMLButtonElement | null>>>({});

  const focusAndSelect = (id: ViewId): void => {
    setView(id);
    tabRefs.current[id]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const index = VIEW_IDS.indexOf(view);
    let next: ViewId | null = null;

    if (event.key === 'ArrowRight') {
      next = VIEW_IDS[(index + 1) % VIEW_IDS.length];
    } else if (event.key === 'ArrowLeft') {
      next = VIEW_IDS[(index - 1 + VIEW_IDS.length) % VIEW_IDS.length];
    } else if (event.key === 'Home') {
      next = VIEW_IDS[0];
    } else if (event.key === 'End') {
      next = VIEW_IDS[VIEW_IDS.length - 1];
    }

    if (next !== null) {
      event.preventDefault();
      focusAndSelect(next);
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Разделы приложения"
      onKeyDown={handleKeyDown}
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
            ref={(element) => {
              tabRefs.current[id] = element;
            }}
            aria-selected={active}
            aria-controls={`panel-${id}`}
            tabIndex={active ? 0 : -1}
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

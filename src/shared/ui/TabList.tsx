import { useRovingTablist } from '@/shared/hooks/useRovingTablist';
import { cn } from '@/shared/lib/utils';

export interface TabListProps<T extends string> {
  ariaLabel: string;
  ids: readonly T[];
  labels: Record<T, string>;
  active: T;
  idPrefix: string;
  panelIdFor: (id: T) => string;
  onSelect: (id: T) => void;
  className?: string;
}

/**
 * Сегмент-контрол вкладок по ARIA APG (roving tabindex, стрелки, Home/End).
 * В тёмных схемах тень не читается, поэтому объём активной пилюле дают более светлый
 * фон (--seg-active) и кольцо-грань, а наведение подсвечивается оверлеем (--seg-hover).
 */
export function TabList<T extends string>({
  ariaLabel,
  ids,
  labels,
  active,
  idPrefix,
  panelIdFor,
  onSelect,
  className,
}: TabListProps<T>) {
  const { onKeyDown, refFor, tabIndexFor } = useRovingTablist(ids, active, onSelect);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cn(
        'flex gap-1 rounded-2xl border border-line bg-surface p-1 shadow-[var(--shadow)] backdrop-blur-xl',
        className,
      )}
    >
      {ids.map((id) => {
        const selected = id === active;

        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${idPrefix}${id}`}
            ref={refFor(id)}
            aria-selected={selected}
            aria-controls={panelIdFor(id)}
            tabIndex={tabIndexFor(id)}
            onClick={() => onSelect(id)}
            className={cn(
              'flex-1 whitespace-nowrap rounded-xl px-1.5 py-2 text-xs font-medium transition-all duration-200 sm:px-2 sm:text-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
              selected
                ? 'bg-[var(--seg-active)] text-ink shadow-sm ring-1 ring-[var(--line)]'
                : 'text-muted hover:bg-[var(--seg-hover)] hover:text-ink',
            )}
          >
            {labels[id]}
          </button>
        );
      })}
    </div>
  );
}

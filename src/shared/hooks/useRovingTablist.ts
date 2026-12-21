import { useRef, type KeyboardEvent } from 'react';

/**
 * Клавиатурная часть паттерна вкладок по ARIA APG: ArrowLeft/ArrowRight с заворотом на краях,
 * Home/End; фокус переходит вместе с выбором. Таб-порядок держит только активную вкладку
 * (roving tabindex) — вызывающий код проставляет tabIndex через `tabIndexFor`.
 */
export function useRovingTablist<T extends string>(
  ids: readonly T[],
  active: T,
  onSelect: (id: T) => void,
) {
  const refs = useRef<Partial<Record<T, HTMLElement | null>>>({});

  const refFor =
    (id: T) =>
    (element: HTMLElement | null): void => {
      refs.current[id] = element;
    };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const index = ids.indexOf(active);
    let next: T | null = null;

    if (event.key === 'ArrowRight') {
      next = ids[(index + 1) % ids.length];
    } else if (event.key === 'ArrowLeft') {
      next = ids[(index - 1 + ids.length) % ids.length];
    } else if (event.key === 'Home') {
      next = ids[0];
    } else if (event.key === 'End') {
      next = ids[ids.length - 1];
    }

    if (next !== null) {
      event.preventDefault();
      onSelect(next);
      refs.current[next]?.focus();
    }
  };

  return {
    onKeyDown,
    refFor,
    tabIndexFor: (id: T): number => (id === active ? 0 : -1),
  };
}

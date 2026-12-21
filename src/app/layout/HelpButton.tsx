import { CircleHelp } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

/** Маленькая кнопка в шапке: открывает страницу справки в новой вкладке */
export function HelpButton() {
  return (
    <a
      href={`${import.meta.env.BASE_URL}help.html`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Как пользоваться приложением"
      className={cn(
        'inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-line bg-surface-solid text-ink',
        'transition-all duration-200 hover:bg-surface-muted active:scale-[0.97]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
        'backdrop-blur-xl',
      )}
    >
      <CircleHelp size={18} />
    </a>
  );
}

import { HelpButton } from './HelpButton';
import { ThemeToggle } from './ThemeToggle';

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent text-accent-contrast shadow-sm"
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.6 2" />
        <path d="M9 2.5h6" />
      </svg>
    </span>
  );
}

export function AppHeader() {
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 pt-6 pb-1 sm:px-6">
      <div className="flex items-center gap-3">
        <BrandMark />
        <div className="flex flex-col leading-tight">
          <h1 className="text-lg font-semibold tracking-tight text-ink">Помодоро</h1>
          <p className="text-xs text-muted">Фокус, перерывы, задачи и заметки</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <HelpButton />
        <ThemeToggle />
      </div>
    </header>
  );
}

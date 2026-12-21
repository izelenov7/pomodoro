import { BackgroundCanvas } from '@/features/background/components/BackgroundCanvas';
import { AppHeader } from './AppHeader';
import { ViewNav } from './ViewNav';
import { ViewOutlet } from './ViewOutlet';

/** Официальный знак Telegram (круглый логотип бренда) */
function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.658-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.94z" />
    </svg>
  );
}

export function AppShell() {
  return (
    <>
      <BackgroundCanvas />
      <div className="flex min-h-dvh flex-col">
        <AppHeader />
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-4 pb-12 sm:px-6">
          <ViewNav />
          <ViewOutlet />
        </main>
        <footer className="mx-auto flex w-full max-w-3xl justify-center px-4 pb-6">
          <a
            href="https://t.me/igorqx"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <TelegramIcon />
            Связаться с автором проекта
          </a>
        </footer>
      </div>
    </>
  );
}

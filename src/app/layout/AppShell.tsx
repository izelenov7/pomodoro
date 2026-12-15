import { BackgroundCanvas } from '@/features/background/components/BackgroundCanvas';
import { ActiveTaskBadge } from '@/features/tasks/components/ActiveTaskBadge';
import { AppHeader } from './AppHeader';
import { ViewNav } from './ViewNav';
import { ViewOutlet } from './ViewOutlet';

export function AppShell() {
  return (
    <>
      <BackgroundCanvas />
      <div className="flex min-h-dvh flex-col">
        <AppHeader />
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-4 pb-12 sm:px-6">
          <ActiveTaskBadge />
          <ViewNav />
          <ViewOutlet />
        </main>
        <footer className="mx-auto w-full max-w-3xl px-4 pb-6 text-center text-xs text-muted sm:px-6">
          Все данные хранятся локально в браузере
        </footer>
      </div>
    </>
  );
}

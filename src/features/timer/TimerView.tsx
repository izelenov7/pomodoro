import { TimerDebugPanel } from './TimerDebugPanel';

export function TimerView() {
  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 text-xs leading-relaxed text-muted">
        Временная отладочная панель шага 1: движок таймера проверяется на сырых значениях. На шаге 2
        её заменит круговой прогресс с анимациями и обычное управление.
      </p>
      <TimerDebugPanel />
    </div>
  );
}

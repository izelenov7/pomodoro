import { useEffect, useState } from 'react';

/**
 * Цифровые часы текущего системного времени. Живут на собственном интервале в секунду,
 * а не на тикере таймера: часы идут и когда таймер в покое. Секунды приглушены тоном,
 * чтобы взгляд цеплялся за минуты; для скринридеров часы дублировать не нужно —
 * системное время доступно вне приложения.
 */
export function CurrentClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(new Date()), 1000);

    return () => window.clearInterval(timerId);
  }, []);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  return (
    <div
      aria-hidden="true"
      data-testid="current-clock"
      className="rounded-lg border border-line bg-surface px-2 py-1 font-mono text-xs tabular-nums text-ink shadow-[var(--shadow)] backdrop-blur-xl"
    >
      {hh}:{mm}
      <span className="text-muted">:{ss}</span>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { formatTemperature, weatherInfo } from '../lib/weather';
import { useCurrentWeather } from '../hooks/useCurrentWeather';
import { WeatherIcon } from './WeatherIcon';

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' });

function formatWeekday(date: Date): string {
  const raw = WEEKDAY_FORMAT.format(date);

  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Цифровые часы текущего системного времени с днём недели и погодой под ними. Живут на
 * собственном интервале в секунду, а не на тикере таймера: часы идут и когда таймер в покое.
 * Секунды приглушены тоном, чтобы взгляд цеплялся за минуты; для скринридеров дублировать
 * системное время не нужно.
 */
export function CurrentClock() {
  const [now, setNow] = useState(() => new Date());
  const weather = useCurrentWeather();

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(new Date()), 1000);

    return () => window.clearInterval(timerId);
  }, []);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const info = weather ? weatherInfo(weather.code) : null;

  return (
    <div
      aria-hidden="true"
      data-testid="current-clock"
      className="flex flex-col items-center gap-1"
    >
      <span className="font-mono text-2xl leading-none tabular-nums text-ink">
        {hh}:{mm}
        <span className="text-muted">:{ss}</span>
      </span>
      <span className="text-xs text-muted">{formatWeekday(now)}</span>
      {weather && info ? (
        <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
          <span>
            {formatTemperature(weather.temperature)} {info.label}
          </span>
          <WeatherIcon id={info.icon} />
        </span>
      ) : null}
    </div>
  );
}

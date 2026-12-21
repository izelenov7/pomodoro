import { useEffect, useState } from 'react';
import type { WeatherSnapshot } from '../lib/weather';

const WEATHER_STORAGE_KEY = 'pomodoro:weather';
const GEO_STORAGE_KEY = 'pomodoro:geo';
const WEATHER_TTL_MS = 30 * 60_000;
const GEO_TTL_MS = 60 * 60_000;

interface Cached<T> {
  at: number;
  value: T;
}

interface Coords {
  latitude: number;
  longitude: number;
}

function readCache<T>(key: string, ttlMs: number): T | null {
  try {
    const raw = window.localStorage.getItem(key);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Cached<T>;

    if (typeof parsed.at !== 'number' || Date.now() - parsed.at > ttlMs) {
      return null;
    }

    return parsed.value;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    // Хранилище недоступно — погода просто обновится при следующем открытии
  }
}

function currentPosition(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Геолокация недоступна'));

      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      reject,
      { timeout: 8_000, maximumAge: GEO_TTL_MS },
    );
  });
}

async function loadCoords(): Promise<Coords> {
  const cached = readCache<Coords>(GEO_STORAGE_KEY, GEO_TTL_MS);

  if (cached) {
    return cached;
  }

  const coords = await currentPosition();

  writeCache(GEO_STORAGE_KEY, coords);

  return coords;
}

async function fetchWeather(coords: Coords): Promise<WeatherSnapshot> {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${coords.latitude.toFixed(3)}&longitude=${coords.longitude.toFixed(3)}` +
    '&current=temperature_2m,weather_code';
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Погода: HTTP ${response.status}`);
  }

  const json = (await response.json()) as {
    current?: { temperature_2m?: number; weather_code?: number };
  };
  const temperature = json.current?.temperature_2m;
  const code = json.current?.weather_code;

  if (typeof temperature !== 'number' || typeof code !== 'number') {
    throw new Error('Погода: неожиданный ответ');
  }

  return { temperature, code };
}

/**
 * Погода в текущем местоположении: координаты спрашиваем у браузера один раз (дальше час
 * живём из кэша), погоду обновляем раз в полчаса. Любая ошибка — отказ разрешения, офлайн,
 * недоступность API — молча прячет строку погоды: отсутствие погоды не должно выглядеть ошибкой.
 */
export function useCurrentWeather(): WeatherSnapshot | null {
  const [weather, setWeather] = useState<WeatherSnapshot | null>(() =>
    readCache<WeatherSnapshot>(WEATHER_STORAGE_KEY, WEATHER_TTL_MS),
  );

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const cached = readCache<WeatherSnapshot>(WEATHER_STORAGE_KEY, WEATHER_TTL_MS);

        if (cached) {
          if (!cancelled) {
            setWeather(cached);
          }

          return;
        }

        const coords = await loadCoords();
        const snapshot = await fetchWeather(coords);

        writeCache(WEATHER_STORAGE_KEY, snapshot);

        if (!cancelled) {
          setWeather(snapshot);
        }
      } catch {
        // Строка погоды просто не показывается
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return weather;
}

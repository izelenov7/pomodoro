import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCurrentWeather } from './useCurrentWeather';

function stubGeolocation(latitude: number, longitude: number): void {
  Object.defineProperty(window.navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (
        success: (position: { coords: { latitude: number; longitude: number } }) => void,
      ) => success({ coords: { latitude, longitude } }),
    },
  });
}

function stubFetch(payload: unknown) {
  const fetchMock = vi.fn(async () => ({ ok: true, json: async () => payload }));

  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

function firstUrl(fetchMock: ReturnType<typeof stubFetch>): string {
  const calls = fetchMock.mock.calls as unknown as Array<[string]>;

  return String(calls[0]?.[0]);
}

describe('useCurrentWeather', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window.navigator, 'geolocation');
  });

  it('без геолокации молча возвращает null и не дёргает сеть', async () => {
    const fetchMock = stubFetch({});

    const { result } = renderHook(() => useCurrentWeather());
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('по координатам браузера запрашивает погоду и складывает её в кэш', async () => {
    stubGeolocation(55.75, 37.62);
    const fetchMock = stubFetch({ current: { temperature_2m: -1.4, weather_code: 3 } });

    const { result } = renderHook(() => useCurrentWeather());

    await waitFor(() => expect(result.current).toEqual({ temperature: -1.4, code: 3 }));
    expect(firstUrl(fetchMock)).toContain('api.open-meteo.com');
    expect(firstUrl(fetchMock)).toContain('latitude=55.750');

    const cached = JSON.parse(window.localStorage.getItem('pomodoro:weather') ?? 'null');
    expect(cached.value).toEqual({ temperature: -1.4, code: 3 });
  });

  it('свежий кэш отдаёт погоду без запросов', async () => {
    window.localStorage.setItem(
      'pomodoro:weather',
      JSON.stringify({ at: Date.now(), value: { temperature: 5, code: 0 } }),
    );
    const fetchMock = stubFetch({});

    const { result } = renderHook(() => useCurrentWeather());

    expect(result.current).toEqual({ temperature: 5, code: 0 });
    await act(async () => {
      await Promise.resolve();
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ошибка сети прячет строку погоды', async () => {
    stubGeolocation(55.75, 37.62);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })),
    );

    const { result } = renderHook(() => useCurrentWeather());
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current).toBeNull();
  });
});

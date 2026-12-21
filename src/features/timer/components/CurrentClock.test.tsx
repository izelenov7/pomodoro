import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CurrentClock } from './CurrentClock';

describe('CurrentClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 21, 14, 5, 7));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('показывает текущее системное время в формате ЧЧ:ММ:СС и день недели', () => {
    const { container } = render(<CurrentClock />);

    expect(container.textContent).toContain('14:05:07');
    expect(screen.getByText('Понедельник')).toBeTruthy();
  });

  it('обновляется каждую секунду без перезапуска', () => {
    const { container } = render(<CurrentClock />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.textContent).toContain('14:05:08');

    act(() => {
      vi.advanceTimersByTime(55_000);
    });
    expect(container.textContent).toContain('14:06:03');
  });

  it('показывает строку погоды под днём недели, когда геолокация и сеть доступны', async () => {
    vi.useRealTimers();
    Object.defineProperty(window.navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (
          success: (position: { coords: { latitude: number; longitude: number } }) => void,
        ) => success({ coords: { latitude: 55.75, longitude: 37.62 } }),
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ current: { temperature_2m: -1.4, weather_code: 3 } }),
      })),
    );

    try {
      render(<CurrentClock />);

      expect(await screen.findByText('-1 °C Пасмурно')).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(window.navigator, 'geolocation');
      window.localStorage.clear();
    }
  });

  it('без геолокации строки погоды нет', () => {
    render(<CurrentClock />);

    expect(
      screen.queryByText(/°C (Ясно|Облачно|Пасмурно|Туман|Морось|Дождь|Снег|Ливень|Гроза)/),
    ).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { formatTemperature, weatherInfo } from './weather';

describe('weatherInfo', () => {
  it('разбирает коды WMO в подписи и иконки', () => {
    expect(weatherInfo(0)).toEqual({ label: 'Ясно', icon: 'sun' });
    expect(weatherInfo(2)).toEqual({ label: 'Облачно', icon: 'cloud-sun' });
    expect(weatherInfo(3)).toEqual({ label: 'Пасмурно', icon: 'cloud' });
    expect(weatherInfo(48)).toEqual({ label: 'Туман', icon: 'fog' });
    expect(weatherInfo(53)).toEqual({ label: 'Морось', icon: 'drizzle' });
    expect(weatherInfo(61)).toEqual({ label: 'Дождь', icon: 'rain' });
    expect(weatherInfo(75)).toEqual({ label: 'Снег', icon: 'snow' });
    expect(weatherInfo(80)).toEqual({ label: 'Ливень', icon: 'showers' });
    expect(weatherInfo(95)).toEqual({ label: 'Гроза', icon: 'storm' });
  });

  it('неизвестный код не роняет строку погоды', () => {
    expect(weatherInfo(999).label).toBe('Облачно');
  });
});

describe('formatTemperature', () => {
  it('округляет до целых градусов в формате пользователя', () => {
    expect(formatTemperature(-1.4)).toBe('-1 °C');
    expect(formatTemperature(-0.4)).toBe('0 °C');
    expect(formatTemperature(2.5)).toBe('3 °C');
    expect(formatTemperature(21)).toBe('21 °C');
  });
});

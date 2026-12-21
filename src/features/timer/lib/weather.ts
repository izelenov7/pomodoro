export type WeatherIconId =
  'sun' | 'cloud-sun' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'showers' | 'snow' | 'storm';

export interface WeatherInfo {
  label: string;
  icon: WeatherIconId;
}

export interface WeatherSnapshot {
  temperature: number;
  /** Код погоды WMO, как его отдаёт Open-Meteo */
  code: number;
}

const WMO_TABLE: Array<{ codes: number[]; info: WeatherInfo }> = [
  { codes: [0], info: { label: 'Ясно', icon: 'sun' } },
  { codes: [1, 2], info: { label: 'Облачно', icon: 'cloud-sun' } },
  { codes: [3], info: { label: 'Пасмурно', icon: 'cloud' } },
  { codes: [45, 48], info: { label: 'Туман', icon: 'fog' } },
  { codes: [51, 53, 55, 56, 57], info: { label: 'Морось', icon: 'drizzle' } },
  { codes: [61, 63, 65, 66, 67], info: { label: 'Дождь', icon: 'rain' } },
  { codes: [71, 73, 75, 77, 85, 86], info: { label: 'Снег', icon: 'snow' } },
  { codes: [80, 81, 82], info: { label: 'Ливень', icon: 'showers' } },
  { codes: [95, 96, 99], info: { label: 'Гроза', icon: 'storm' } },
];

const FALLBACK_INFO: WeatherInfo = { label: 'Облачно', icon: 'cloud-sun' };

export function weatherInfo(code: number): WeatherInfo {
  return WMO_TABLE.find((entry) => entry.codes.includes(code))?.info ?? FALLBACK_INFO;
}

/** Температура целыми градусами, как в запросе пользователя: `-1 C` */
export function formatTemperature(temperature: number): string {
  return `${Math.round(temperature)} C`;
}

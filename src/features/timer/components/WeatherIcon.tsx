import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react';
import type { WeatherIconId } from '../lib/weather';

const ICONS: Record<WeatherIconId, typeof Sun> = {
  sun: Sun,
  'cloud-sun': CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  showers: CloudRainWind,
  snow: CloudSnow,
  storm: CloudLightning,
};

/** Векторные иконки погоды из единого набора lucide: масштабируются без потери качества */
export function WeatherIcon({ id, size = 16 }: { id: WeatherIconId; size?: number }) {
  const Icon = ICONS[id];

  return <Icon size={size} />;
}

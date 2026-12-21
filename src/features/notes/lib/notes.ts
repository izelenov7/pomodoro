import { formatDayLabel, toDayKey } from '@/shared/lib/day';

export const UNTITLED_LABEL = 'Без названия';
export const PREVIEW_LENGTH = 90;

/** Пустой заголовок показываем как «Без названия», но в хранилище пишем как есть */
export function noteTitle(title: string): string {
  const normalized = title.replace(/\s+/g, ' ').trim();

  return normalized.length > 0 ? normalized : UNTITLED_LABEL;
}

export function notePreview(body: string, length: number = PREVIEW_LENGTH): string {
  const text = body.replace(/\s+/g, ' ').trim();

  if (text.length <= length) {
    return text;
  }

  return `${text.slice(0, length - 1).trimEnd()}...`;
}

export function formatUpdatedAt(timestamp: number, todayKey: string = toDayKey()): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const dayLabel = formatDayLabel(toDayKey(date), todayKey);

  return dayLabel === 'Сегодня' ? `${hours}:${minutes}` : `${dayLabel}, ${hours}:${minutes}`;
}

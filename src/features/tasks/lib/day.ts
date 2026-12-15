const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Ключ дня в локальной зоне: YYYY-MM-DD. UTC не используем, иначе вечерние задачи уезжают в завтра */
export function toDayKey(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromDayKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);

  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function isValidDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY_KEY.test(value)) {
    return false;
  }

  const date = fromDayKey(value);

  return !Number.isNaN(date.getTime()) && toDayKey(date) === value;
}

export function addDays(key: string, delta: number): string {
  const date = fromDayKey(key);

  date.setDate(date.getDate() + delta);

  return toDayKey(date);
}

export function formatDayLabel(key: string, todayKey: string = toDayKey()): string {
  if (key === todayKey) {
    return 'Сегодня';
  }

  if (key === addDays(todayKey, -1)) {
    return 'Вчера';
  }

  if (key === addDays(todayKey, 1)) {
    return 'Завтра';
  }

  const date = fromDayKey(key);

  return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]} ${date.getFullYear()}`;
}

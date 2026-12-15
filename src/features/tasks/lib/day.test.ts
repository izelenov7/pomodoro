import { describe, expect, it } from 'vitest';
import { addDays, formatDayLabel, fromDayKey, isValidDayKey, toDayKey } from './day';

describe('toDayKey', () => {
  it('форматирует локальную дату с дополнением нулями', () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(toDayKey(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('поздний вечер остаётся тем же днём (без UTC-сдвига)', () => {
    expect(toDayKey(new Date(2026, 5, 10, 23, 59))).toBe('2026-06-10');
  });

  it('по умолчанию возвращает ключ сегодняшнего дня', () => {
    expect(toDayKey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('fromDayKey', () => {
  it('восстанавливает локальную дату', () => {
    const date = fromDayKey('2026-03-09');

    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(9);
  });
});

describe('addDays', () => {
  it('переходит через границы месяца и года', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('учитывает високосный год', () => {
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
  });
});

describe('isValidDayKey', () => {
  it('принимает корректные ключи', () => {
    expect(isValidDayKey('2026-05-04')).toBe(true);
    expect(isValidDayKey('2026-12-31')).toBe(true);
  });

  it('отклоняет всё остальное', () => {
    expect(isValidDayKey('2026-5-4')).toBe(false);
    expect(isValidDayKey('2026-13-01')).toBe(false);
    expect(isValidDayKey('2026-02-30')).toBe(false);
    expect(isValidDayKey('')).toBe(false);
    expect(isValidDayKey(null)).toBe(false);
    expect(isValidDayKey(20260504)).toBe(false);
  });
});

describe('formatDayLabel', () => {
  const today = '2026-12-14';

  it('сегодня, вчера и завтра называет словами', () => {
    expect(formatDayLabel(today, today)).toBe('Сегодня');
    expect(formatDayLabel('2026-12-13', today)).toBe('Вчера');
    expect(formatDayLabel('2026-12-15', today)).toBe('Завтра');
  });

  it('остальные даты показывает с месяцем и годом', () => {
    expect(formatDayLabel('2026-05-04', today)).toBe('4 мая 2026');
    expect(formatDayLabel('2025-12-31', today)).toBe('31 декабря 2025');
    expect(formatDayLabel('2026-01-01', today)).toBe('1 января 2026');
  });
});

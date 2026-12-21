import { describe, expect, it } from 'vitest';
import { PREVIEW_LENGTH, formatUpdatedAt, notePreview, noteTitle } from './notes';

describe('noteTitle', () => {
  it('схлопывает пробелы и обрезает края', () => {
    expect(noteTitle('  Привет   мир ')).toBe('Привет мир');
  });

  it('пустой заголовок показывает как «Без названия»', () => {
    expect(noteTitle('')).toBe('Без названия');
    expect(noteTitle('   \n ')).toBe('Без названия');
  });
});

describe('notePreview', () => {
  it('короткий текст возвращает как есть, схлопнув переносы', () => {
    expect(notePreview('Первая\nВторая   строка')).toBe('Первая Вторая строка');
  });

  it('длинный текст обрезает до лимита с многоточием', () => {
    const text = 'а'.repeat(PREVIEW_LENGTH + 40);
    const preview = notePreview(text);

    expect(preview).toHaveLength(PREVIEW_LENGTH + 2);
    expect(preview.endsWith('...')).toBe(true);
  });

  it('пустое тело даёт пустое превью', () => {
    expect(notePreview('  \n ')).toBe('');
  });

  it('учитывает переданный лимит', () => {
    expect(notePreview('abcdefgh', 4)).toBe('abc...');
  });
});

describe('formatUpdatedAt', () => {
  const today = '2026-12-14';

  it('для сегодняшней заметки показывает только время', () => {
    const timestamp = new Date(2026, 11, 14, 9, 5).getTime();

    expect(formatUpdatedAt(timestamp, today)).toBe('09:05');
  });

  it('для вчерашней добавляет подпись дня', () => {
    const timestamp = new Date(2026, 11, 13, 23, 0).getTime();

    expect(formatUpdatedAt(timestamp, today)).toBe('Вчера, 23:00');
  });

  it('для старой даты показывает число, месяц и год', () => {
    const timestamp = new Date(2026, 4, 4, 12, 30).getTime();

    expect(formatUpdatedAt(timestamp, today)).toBe('4 мая 2026, 12:30');
  });
});

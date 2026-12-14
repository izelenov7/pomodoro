import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('склеивает классы и пропускает пустые значения', () => {
    expect(cn('text-sm', undefined, false, 'font-medium')).toBe('text-sm font-medium');
  });

  it('разрешает конфликтующие утилиты в пользу последней', () => {
    expect(cn('p-4 text-muted', 'p-6')).toBe('text-muted p-6');
  });
});

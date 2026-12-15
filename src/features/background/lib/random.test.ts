import { describe, expect, it } from 'vitest';
import { createRandom, randomInRange } from './random';

function sequence(seed: number, length: number): number[] {
  const random = createRandom(seed);

  return Array.from({ length }, () => random());
}

describe('createRandom', () => {
  it('детерминирован для одного и того же зерна', () => {
    expect(sequence(42, 8)).toEqual(sequence(42, 8));
  });

  it('разные зёрна дают разные последовательности', () => {
    expect(sequence(1, 8)).not.toEqual(sequence(2, 8));
  });

  it('все значения лежат в [0, 1)', () => {
    const random = createRandom(7);

    for (let index = 0; index < 500; index += 1) {
      const value = random();

      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('не вырождается в ноль или единицу', () => {
    const values = sequence(2026, 500);

    expect(Math.min(...values)).toBeGreaterThan(0);
    expect(Math.max(...values)).toBeLessThan(1);
  });
});

describe('randomInRange', () => {
  it('держится в заданных границах', () => {
    const random = createRandom(3);

    for (let index = 0; index < 200; index += 1) {
      const value = randomInRange(random, 5, 9);

      expect(value).toBeGreaterThanOrEqual(5);
      expect(value).toBeLessThan(9);
    }
  });

  it('для одинаковых границ возвращает эту границу', () => {
    expect(randomInRange(createRandom(9), 4, 4)).toBe(4);
  });
});

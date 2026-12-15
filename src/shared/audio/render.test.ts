import { describe, expect, it } from 'vitest';
import { containsNonFinite, peakAmplitude, renderSound, rms } from './render';
import { SOUND_IDS, SOUND_RECIPES } from './sounds';

const SAMPLE_RATE = 44_100;
const TARGET_PEAK = 0.89;

function tailStart(samples: Float32Array, seconds: number): number {
  return Math.max(0, samples.length - Math.floor(seconds * SAMPLE_RATE));
}

describe('renderSound', () => {
  it('рендерит каждый сигнал каталога нужной длины и без NaN', () => {
    for (const id of SOUND_IDS) {
      const recipe = SOUND_RECIPES[id];
      const samples = renderSound(recipe, SAMPLE_RATE);

      expect(samples.length).toBe(Math.ceil(recipe.duration * SAMPLE_RATE));
      expect(containsNonFinite(samples)).toBe(false);
    }
  });

  it('нормализует пик и не допускает клиппинга', () => {
    for (const id of SOUND_IDS) {
      const peak = peakAmplitude(renderSound(SOUND_RECIPES[id], SAMPLE_RATE));

      expect(peak).toBeCloseTo(TARGET_PEAK, 3);
      expect(peak).toBeLessThanOrEqual(1);
    }
  });

  it('даёт всем сигналам сопоставимую громкость', () => {
    const levels = SOUND_IDS.map((id) => rms(renderSound(SOUND_RECIPES[id], SAMPLE_RATE)));

    for (const level of levels) {
      expect(level).toBeGreaterThan(0.05);
      expect(level).toBeLessThan(0.4);
    }
  });

  it('затухает к концу, а не обрывается', () => {
    for (const id of SOUND_IDS) {
      const samples = renderSound(SOUND_RECIPES[id], SAMPLE_RATE);
      const head = rms(samples, 0, Math.floor(0.2 * SAMPLE_RATE));
      const tail = rms(samples, tailStart(samples, 0.06));

      expect(head).toBeGreaterThan(0.01);
      expect(tail).toBeLessThan(head * 0.02);
    }
  });

  it('начинается с почти нулевого отсчёта — атака без щелчка', () => {
    for (const id of SOUND_IDS) {
      const samples = renderSound(SOUND_RECIPES[id], SAMPLE_RATE);

      expect(Math.abs(samples[0])).toBeLessThan(0.05);
    }
  });

  it('удваивает число отсчётов при удвоении частоты дискретизации', () => {
    const low = renderSound(SOUND_RECIPES.drop, 22_050);
    const high = renderSound(SOUND_RECIPES.drop, 44_100);

    expect(high.length).toBe(low.length * 2);
  });

  it('отклоняет недопустимую частоту дискретизации', () => {
    expect(() => renderSound(SOUND_RECIPES.drop, 0)).toThrow(RangeError);
    expect(() => renderSound(SOUND_RECIPES.drop, Number.NaN)).toThrow(RangeError);
  });

  it('различает сигналы между собой', () => {
    const bell = renderSound(SOUND_RECIPES.bell, SAMPLE_RATE);
    const drop = renderSound(SOUND_RECIPES.drop, SAMPLE_RATE);

    expect(bell.length).not.toBe(drop.length);
  });
});

describe('peakAmplitude и rms', () => {
  it('считают пик по модулю', () => {
    expect(peakAmplitude(new Float32Array([0.2, -0.8, 0.5]))).toBeCloseTo(0.8, 5);
    expect(peakAmplitude(new Float32Array([]))).toBe(0);
  });

  it('считают rms по диапазону и не выходят за границы', () => {
    const samples = new Float32Array([1, -1, 1, -1]);

    expect(rms(samples)).toBeCloseTo(1, 5);
    expect(rms(samples, 0, 2)).toBeCloseTo(1, 5);
    expect(rms(samples, 3, 100)).toBeCloseTo(1, 5);
    expect(rms(samples, 2, 2)).toBe(0);
  });
});

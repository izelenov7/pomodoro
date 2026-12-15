import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { containsNonFinite, peakAmplitude, renderSound, rms } from '../src/shared/audio/render';
import { SOUND_IDS, SOUND_RECIPES } from '../src/shared/audio/sounds';
import { encodeWavMono16 } from '../src/shared/audio/wav';

/**
 * Офлайн-проверка сигналов: тот же рендерер, что играет в браузере, поэтому результат
 * можно слушать и мерить. Скрипт не слышит звук — вместо этого сверяет спектр и огибающую
 * с рецептом и пишет WAV в scripts/out, чтобы их прослушал человек.
 */

const SAMPLE_RATE = 44_100;
const TARGET_PEAK = 0.89;
const OUT_DIR = resolve(process.cwd(), 'scripts', 'out');
const ANALYSIS_BINS = 256;
const MIN_FREQUENCY = 60;
const MAX_FREQUENCY = 4000;

interface Check {
  name: string;
  ok: boolean;
  detail: string;
}

function dominantFrequency(samples: Float32Array, fromSeconds: number, toSeconds: number): number {
  const from = Math.max(0, Math.floor(fromSeconds * SAMPLE_RATE));
  const to = Math.min(samples.length, Math.ceil(toSeconds * SAMPLE_RATE));
  const frameLength = to - from;

  if (frameLength <= 1) {
    return 0;
  }

  let bestFrequency = 0;
  let bestMagnitude = -1;

  for (let bin = 0; bin < ANALYSIS_BINS; bin += 1) {
    const frequency =
      MIN_FREQUENCY * Math.pow(MAX_FREQUENCY / MIN_FREQUENCY, bin / (ANALYSIS_BINS - 1));
    let real = 0;
    let imaginary = 0;

    for (let index = 0; index < frameLength; index += 1) {
      // Окно Хэнна снижает утечку спектра на коротком отрезке
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (frameLength - 1));
      const angle = (2 * Math.PI * frequency * index) / SAMPLE_RATE;
      const value = samples[from + index] * window;

      real += value * Math.cos(angle);
      imaginary -= value * Math.sin(angle);
    }

    const magnitude = Math.hypot(real, imaginary) / frameLength;

    if (magnitude > bestMagnitude) {
      bestMagnitude = magnitude;
      bestFrequency = frequency;
    }
  }

  return bestFrequency;
}

function checkSound(id: (typeof SOUND_IDS)[number]): Check[] {
  const recipe = SOUND_RECIPES[id];
  const samples = renderSound(recipe, SAMPLE_RATE);
  const checks: Check[] = [];
  const firstTone = recipe.tones[0];

  const peak = peakAmplitude(samples);
  const overallRms = rms(samples);
  const headRms = rms(samples, 0, Math.min(samples.length, Math.floor(0.2 * SAMPLE_RATE)));
  const tailFrom = Math.max(0, samples.length - Math.floor(0.06 * SAMPLE_RATE));
  const tailRms = rms(samples, tailFrom, samples.length);
  const measuredFrequency = dominantFrequency(
    samples,
    firstTone.start + 0.02,
    firstTone.start + 0.11,
  );
  const frequencyError = Math.abs(measuredFrequency - firstTone.frequency) / firstTone.frequency;

  checks.push({
    name: 'нет NaN и Infinity',
    ok: !containsNonFinite(samples),
    detail: `${samples.length} отсчётов`,
  });

  checks.push({
    name: 'длительность по рецепту',
    ok: Math.abs(samples.length - recipe.duration * SAMPLE_RATE) <= 1,
    detail: `${(samples.length / SAMPLE_RATE).toFixed(2)} c`,
  });

  checks.push({
    name: 'пик нормализован и без клиппинга',
    ok: Math.abs(peak - TARGET_PEAK) < 0.02 && peak <= 1,
    detail: peak.toFixed(4),
  });

  checks.push({
    name: 'основная частота совпадает с рецептом',
    ok: frequencyError < 0.02,
    detail: `${firstTone.frequency.toFixed(1)} Гц -> ${measuredFrequency.toFixed(1)} Гц (${(frequencyError * 100).toFixed(1)}%)`,
  });

  checks.push({
    name: 'хвост затухает, а не обрывается',
    ok: headRms > 0 && tailRms / headRms < 0.02,
    detail: `tail/head = ${(tailRms / Math.max(headRms, 1e-9)).toFixed(4)}`,
  });

  checks.push({
    name: 'атака без щелчка',
    ok: Math.abs(samples[0]) < 0.05,
    detail: `первый отсчёт ${samples[0].toFixed(5)}`,
  });

  checks.push({
    name: 'уровень сигнала слышим',
    ok: overallRms > 0.01,
    detail: `rms ${overallRms.toFixed(4)}`,
  });

  const wav = encodeWavMono16(samples, SAMPLE_RATE);
  const path = resolve(OUT_DIR, `${id}.wav`);
  writeFileSync(path, wav);

  checks.push({
    name: 'WAV записан',
    ok: wav.length === 44 + samples.length * 2,
    detail: `${path} (${(wav.length / 1024).toFixed(0)} КБ)`,
  });

  return checks;
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });

  let failed = 0;

  for (const id of SOUND_IDS) {
    const recipe = SOUND_RECIPES[id];
    const checks = checkSound(id);
    const failedHere = checks.filter((check) => !check.ok);

    failed += failedHere.length;

    console.log(`\n=== ${id} · ${recipe.label} ===`);

    for (const check of checks) {
      console.log(`  ${check.ok ? 'ok  ' : 'FAIL'} ${check.name}: ${check.detail}`);
    }
  }

  console.log('');

  if (failed > 0) {
    console.error(`Проверка звука провалена: ${failed} утверждений не выполнено`);
    process.exit(1);
  }

  console.log(`Все проверки пройдены. WAV лежат в ${OUT_DIR} — их можно прослушать.`);
}

main();

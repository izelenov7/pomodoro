import type { Harmonic, SoundRecipe, Tone } from './sounds';

/** За время decay амплитуда падает примерно на 60 дБ */
const DECAY_CONSTANT = Math.log(1000);
/** Фейд в самом конце сигнала: без него остаток затухания обрывается щелчком */
const TAIL_FADE_SECONDS = 0.012;
/** Целевой пик после нормализации — единая громкость сигналов и запас до клиппинга */
const TARGET_PEAK = 0.89;
/** Порог, ниже которого вклад отсчёта в сигнал уже неразличим */
const SILENCE_THRESHOLD = 1e-5;

/**
 * Аддитивный синтез сигнала по рецепту. Функция намеренно не зависит от Web Audio API:
 * тот же код используется и в браузере (через AudioBuffer), и в скрипте офлайн-проверки,
 * поэтому проверенные спектром сэмплы и есть то, что слышит пользователь.
 */
export function renderSound(recipe: SoundRecipe, sampleRate: number): Float32Array {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new RangeError(`Недопустимая частота дискретизации: ${String(sampleRate)}`);
  }

  const length = Math.max(1, Math.ceil(recipe.duration * sampleRate));
  const output = new Float32Array(length);

  for (const tone of recipe.tones) {
    addTone(output, tone, sampleRate);
  }

  normalizePeak(output, TARGET_PEAK);
  applyTailFade(output, sampleRate);

  return output;
}

function addTone(output: Float32Array, tone: Tone, sampleRate: number): void {
  const partials: readonly Harmonic[] = [{ ratio: 1, gain: 1 }, ...(tone.harmonics ?? [])];
  const attack = Math.max(tone.attack, 1e-4);
  const startIndex = Math.max(0, Math.floor(tone.start * sampleRate));
  const endIndex = Math.min(
    output.length - 1,
    Math.ceil((tone.start + tone.decay * 1.2) * sampleRate),
  );

  for (let index = startIndex; index <= endIndex; index += 1) {
    const time = index / sampleRate;
    const local = time - tone.start;

    if (local < 0) {
      continue;
    }

    const envelope = Math.min(1, local / attack) * Math.exp((-DECAY_CONSTANT * local) / tone.decay);

    // Во время атаки огибающая закономерно мала, поэтому прерываемся только после её завершения
    if (local > attack && envelope < SILENCE_THRESHOLD) {
      break;
    }

    let sample = 0;

    for (const partial of partials) {
      sample += partial.gain * Math.sin(2 * Math.PI * tone.frequency * partial.ratio * time);
    }

    output[index] += tone.gain * envelope * sample;
  }
}

function normalizePeak(samples: Float32Array, target: number): void {
  const peak = peakAmplitude(samples);

  if (peak <= 0) {
    return;
  }

  const scale = target / peak;

  for (let index = 0; index < samples.length; index += 1) {
    samples[index] *= scale;
  }
}

function applyTailFade(samples: Float32Array, sampleRate: number): void {
  const fadeLength = Math.min(samples.length, Math.ceil(TAIL_FADE_SECONDS * sampleRate));

  for (let index = 0; index < fadeLength; index += 1) {
    samples[samples.length - fadeLength + index] *= 1 - index / fadeLength;
  }
}

export function peakAmplitude(samples: Float32Array): number {
  let peak = 0;

  for (let index = 0; index < samples.length; index += 1) {
    const value = Math.abs(samples[index]);

    if (value > peak) {
      peak = value;
    }
  }

  return peak;
}

export function rms(samples: Float32Array, startSample = 0, endSample = samples.length): number {
  const from = Math.max(0, Math.min(startSample, samples.length));
  const to = Math.max(from, Math.min(endSample, samples.length));

  if (to <= from) {
    return 0;
  }

  let sum = 0;

  for (let index = from; index < to; index += 1) {
    sum += samples[index] * samples[index];
  }

  return Math.sqrt(sum / (to - from));
}

export function containsNonFinite(samples: Float32Array): boolean {
  for (let index = 0; index < samples.length; index += 1) {
    if (!Number.isFinite(samples[index])) {
      return true;
    }
  }

  return false;
}

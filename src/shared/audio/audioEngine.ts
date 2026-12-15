import { renderSound } from './render';
import { SOUND_RECIPES, type SoundId } from './sounds';

const bufferCache = new Map<string, AudioBuffer>();

let context: AudioContext | null = null;

function audioContextCtor(): typeof AudioContext | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  const candidate = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };

  return candidate.AudioContext ?? candidate.webkitAudioContext;
}

function getContext(): AudioContext | null {
  const Ctor = audioContextCtor();

  if (!Ctor) {
    return null;
  }

  if (!context) {
    try {
      context = new Ctor();
    } catch {
      return null;
    }
  }

  return context;
}

export function isAudioSupported(): boolean {
  return audioContextCtor() !== undefined;
}

/**
 * Браузер не даст запустить звук до первого жеста пользователя, поэтому контекст
 * создаётся и снимается с паузы заранее — по первому клику или нажатию клавиши.
 */
export async function unlockAudio(): Promise<void> {
  const audio = getContext();

  if (audio?.state === 'suspended') {
    try {
      await audio.resume();
    } catch {
      // Жеста ещё не было — повторим попытку при следующем обращении
    }
  }
}

function getBuffer(audio: AudioContext, id: SoundId): AudioBuffer {
  const key = `${id}@${audio.sampleRate}`;
  const cached = bufferCache.get(key);

  if (cached) {
    return cached;
  }

  const samples = renderSound(SOUND_RECIPES[id], audio.sampleRate);
  const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
  buffer.getChannelData(0).set(samples);
  bufferCache.set(key, buffer);

  return buffer;
}

export async function playSound(id: SoundId, volume: number): Promise<void> {
  const audio = getContext();

  if (!audio) {
    return;
  }

  const level = Math.max(0, Math.min(1, volume));

  if (level === 0) {
    return;
  }

  if (audio.state === 'suspended') {
    try {
      await audio.resume();
    } catch {
      return;
    }
  }

  const buffer = getBuffer(audio, id);
  const gain = audio.createGain();
  gain.gain.value = level;

  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };

  source.connect(gain);
  gain.connect(audio.destination);
  source.start();
}

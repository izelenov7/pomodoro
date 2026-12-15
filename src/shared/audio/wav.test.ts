import { describe, expect, it } from 'vitest';
import { encodeWavMono16 } from './wav';

function ascii(bytes: Uint8Array, offset: number, length: number): string {
  return String.fromCharCode(...Array.from(bytes.subarray(offset, offset + length)));
}

function viewOf(wav: Uint8Array): DataView {
  return new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
}

describe('encodeWavMono16', () => {
  it('пишет канонический заголовок PCM моно 16 бит', () => {
    const samples = new Float32Array([0, 0.5, -0.5]);
    const wav = encodeWavMono16(samples, 44_100);
    const view = viewOf(wav);

    expect(wav.length).toBe(44 + samples.length * 2);
    expect(ascii(wav, 0, 4)).toBe('RIFF');
    expect(view.getUint32(4, true)).toBe(36 + samples.length * 2);
    expect(ascii(wav, 8, 4)).toBe('WAVE');
    expect(ascii(wav, 12, 4)).toBe('fmt ');
    expect(view.getUint32(16, true)).toBe(16);
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(44_100);
    expect(view.getUint32(28, true)).toBe(88_200);
    expect(view.getUint16(32, true)).toBe(2);
    expect(view.getUint16(34, true)).toBe(16);
    expect(ascii(wav, 36, 4)).toBe('data');
    expect(view.getUint32(40, true)).toBe(samples.length * 2);
  });

  it('преобразует амплитуды в 16-битные отсчёты и ограничивает выбросы', () => {
    const wav = encodeWavMono16(new Float32Array([1, -1, 0.5, 2]), 8000);
    const view = viewOf(wav);

    expect(view.getInt16(44, true)).toBe(32767);
    expect(view.getInt16(46, true)).toBe(-32767);
    expect(view.getInt16(48, true)).toBe(16384);
    expect(view.getInt16(50, true)).toBe(32767);
  });

  it('тишине соответствует нулевой отсчёт', () => {
    const wav = encodeWavMono16(new Float32Array([0, 0]), 48_000);

    expect(viewOf(wav).getInt16(44, true)).toBe(0);
    expect(viewOf(wav).getInt16(46, true)).toBe(0);
  });

  it('пустой набор отсчётов даёт файл только с заголовком', () => {
    const wav = encodeWavMono16(new Float32Array([]), 44_100);

    expect(wav.length).toBe(44);
    expect(viewOf(wav).getUint32(40, true)).toBe(0);
  });
});

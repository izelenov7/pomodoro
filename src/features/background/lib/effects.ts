import { randomInRange } from './random';

/**
 * Минимальный срез CanvasRenderingContext2D, который нужен фону. Своим типом, а не DOM-интерфейсом,
 * потому что в jsdom getContext возвращает null — с таким срезом рисование тестируется стабом.
 */
export interface DrawingContext {
  save(): void;
  restore(): void;
  fillRect(x: number, y: number, width: number, height: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, radius: number, start: number, end: number): void;
  fill(): void;
  drawImage(image: CanvasImageSource, dx: number, dy: number, dw: number, dh: number): void;
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): GradientStops;
  createRadialGradient(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ): GradientStops;
  globalAlpha: number;
  globalCompositeOperation: string;
  fillStyle: unknown;
}

export interface GradientStops {
  addColorStop(offset: number, color: string): void;
}

export interface Frame {
  /** Время в секундах с учётом множителя скорости */
  time: number;
  width: number;
  height: number;
}

export interface DustParticle {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  speed: number;
  sway: number;
  phase: number;
}

export interface Pointer {
  x: number;
  y: number;
  active: boolean;
}

export interface WaveParams {
  amplitude: number;
  frequency: number;
  speed: number;
  offset: number;
  baseline: number;
}

const HEX_COLOR = /^#([0-9a-f]{6})$/i;
const POINTER_RADIUS = 130;
const TWO_PI = Math.PI * 2;

export function hexToRgba(hex: string, alpha: number): string {
  const match = HEX_COLOR.exec(hex);

  if (!match) {
    throw new RangeError(`Ожидался цвет в формате #rrggbb, получено: ${hex}`);
  }

  const value = Number.parseInt(match[1], 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  const clamped = Math.min(1, Math.max(0, alpha));

  return `rgba(${red}, ${green}, ${blue}, ${clamped})`;
}

export function dustCountForArea(width: number, height: number): number {
  return Math.round(Math.min(150, Math.max(36, (width * height) / 18_000)));
}

export function createDust(
  count: number,
  width: number,
  height: number,
  random: () => number,
): DustParticle[] {
  return Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * height,
    radius: randomInRange(random, 0.6, 2.2),
    alpha: randomInRange(random, 0.25, 0.8),
    speed: randomInRange(random, 0.15, 0.6),
    sway: randomInRange(random, 0.4, 1.4),
    phase: random() * TWO_PI,
  }));
}

/** Частицы медленно плывут вверх, покачиваются и слегка расступаются перед курсором */
export function stepDust(
  particles: DustParticle[],
  dt: number,
  width: number,
  height: number,
  pointer: Pointer,
  speed: number,
): void {
  const radiusSquared = POINTER_RADIUS * POINTER_RADIUS;

  for (const particle of particles) {
    particle.phase += dt * particle.sway;
    particle.y -= particle.speed * speed * dt * 60;
    particle.x += Math.sin(particle.phase) * 0.3 * speed;

    if (pointer.active) {
      const dx = particle.x - pointer.x;
      const dy = particle.y - pointer.y;
      const distanceSquared = dx * dx + dy * dy;

      if (distanceSquared > 0.01 && distanceSquared < radiusSquared) {
        const distance = Math.sqrt(distanceSquared);
        const force = (1 - distance / POINTER_RADIUS) * 2.4;

        particle.x += (dx / distance) * force;
        particle.y += (dy / distance) * force;
      }
    }

    if (particle.y < -12) {
      particle.y = height + 12;
    }

    if (particle.x < -12) {
      particle.x = width + 12;
    } else if (particle.x > width + 12) {
      particle.x = -12;
    }
  }
}

/**
 * Рисуем частицы одним цветом за проход; `colorIndex`/`colorCount` позволяют раскрасить поток
 * в несколько акцентов без выделения новых массивов на каждом кадре.
 */
export function drawDust(
  ctx: DrawingContext,
  particles: DustParticle[],
  color: string,
  colorIndex = 0,
  colorCount = 1,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let index = 0; index < particles.length; index += 1) {
    if (index % colorCount !== colorIndex) {
      continue;
    }

    const particle = particles[index];

    ctx.globalAlpha = particle.alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, TWO_PI);
    ctx.fill();
  }

  ctx.restore();
}

export function drawBaseGradient(
  ctx: DrawingContext,
  width: number,
  height: number,
  stops: readonly [string, string, string],
): void {
  const gradient = ctx.createLinearGradient(0, 0, width, height);

  gradient.addColorStop(0, stops[0]);
  gradient.addColorStop(0.55, stops[1]);
  gradient.addColorStop(1, stops[2]);

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/** Три мягких пятна, медленно блуждающих по экрану по разным синусоидам */
export function auroraBlobCenter(
  index: number,
  time: number,
  width: number,
  height: number,
): { x: number; y: number; radius: number } {
  const t = time * 0.06 + index * 1.7;

  return {
    x: width * (0.5 + 0.34 * Math.sin(t * 0.9 + index)),
    y: height * (0.42 + 0.28 * Math.cos(t * 0.7 + index * 1.3)),
    radius: Math.min(width, height) * (0.34 + 0.06 * Math.sin(t * 1.4 + index)),
  };
}

export function drawAurora(
  ctx: DrawingContext,
  frame: Frame,
  accents: readonly [string, string, string],
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 1;

  accents.forEach((color, index) => {
    const { x, y, radius } = auroraBlobCenter(index, frame.time, frame.width, frame.height);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);

    gradient.addColorStop(0, hexToRgba(color, 0.4));
    gradient.addColorStop(0.55, hexToRgba(color, 0.15));
    gradient.addColorStop(1, hexToRgba(color, 0));

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TWO_PI);
    ctx.fill();
  });

  ctx.restore();
}

export function waveLayers(height: number): WaveParams[] {
  const scale = Math.max(0.5, height / 800);

  return [
    { amplitude: 18 * scale, frequency: 0.004, speed: 0.5, offset: 0, baseline: height * 0.72 },
    { amplitude: 26 * scale, frequency: 0.003, speed: 0.34, offset: 1.7, baseline: height * 0.8 },
    { amplitude: 34 * scale, frequency: 0.0022, speed: 0.24, offset: 3.1, baseline: height * 0.88 },
  ];
}

export function waveY(x: number, time: number, params: WaveParams): number {
  return (
    params.baseline +
    Math.sin(x * params.frequency + time * params.speed + params.offset) * params.amplitude
  );
}

export function drawWaves(
  ctx: DrawingContext,
  frame: Frame,
  accents: readonly [string, string, string],
): void {
  const layers = waveLayers(frame.height);
  const step = Math.max(4, frame.width / 160);

  ctx.save();

  layers.forEach((params, index) => {
    ctx.globalAlpha = 0.26 + index * 0.07;
    ctx.fillStyle = accents[index % accents.length];
    ctx.beginPath();
    ctx.moveTo(0, frame.height);

    for (let x = 0; x <= frame.width; x += step) {
      ctx.lineTo(x, waveY(x, frame.time, params));
    }

    ctx.lineTo(frame.width, frame.height);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

export interface DrawableImage {
  drawable: CanvasImageSource;
  width: number;
  height: number;
}

/** Прямоугольник для вписывания изображения «с накрытием» (cover) с центрированием */
export function coverRect(
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
): { dx: number; dy: number; dw: number; dh: number } {
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const dw = sourceWidth * scale;
  const dh = sourceHeight * scale;

  return { dx: (width - dw) / 2, dy: (height - dh) / 2, dw, dh };
}

export function drawCoverImage(
  ctx: DrawingContext,
  image: DrawableImage,
  width: number,
  height: number,
): void {
  const { dx, dy, dw, dh } = coverRect(image.width, image.height, width, height);

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(image.drawable, dx, dy, dw, dh);
}

/** Затемнение поверх изображения — первый слой читаемости, до оверлея темы */
export function drawDimLayer(
  ctx: DrawingContext,
  width: number,
  height: number,
  amount: number,
): void {
  if (amount <= 0) {
    return;
  }

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = hexToRgba('#000000', Math.min(1, amount));
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

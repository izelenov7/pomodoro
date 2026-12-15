import { describe, expect, it } from 'vitest';
import { createFakeDrawingContext } from '@/test/fakeDrawingContext';
import {
  auroraBlobCenter,
  coverRect,
  createDust,
  drawAurora,
  drawBaseGradient,
  drawCoverImage,
  drawDimLayer,
  drawDust,
  drawWaves,
  dustCountForArea,
  hexToRgba,
  stepDust,
  waveLayers,
  waveY,
  type DustParticle,
} from './effects';
import { createRandom } from './random';

const WIDTH = 800;
const HEIGHT = 600;
const NO_POINTER = { x: -9999, y: -9999, active: false };

function particle(overrides: Partial<DustParticle> = {}): DustParticle {
  return { x: 100, y: 300, radius: 1, alpha: 0.5, speed: 0.5, sway: 0, phase: 0, ...overrides };
}

describe('hexToRgba', () => {
  it('переводит hex в rgba', () => {
    expect(hexToRgba('#ff8800', 0.5)).toBe('rgba(255, 136, 0, 0.5)');
    expect(hexToRgba('#0b1120', 1)).toBe('rgba(11, 17, 32, 1)');
  });

  it('зажимает прозрачность в 0..1', () => {
    expect(hexToRgba('#000000', 2)).toBe('rgba(0, 0, 0, 1)');
    expect(hexToRgba('#000000', -1)).toBe('rgba(0, 0, 0, 0)');
  });

  it('отклоняет цвета в другом формате', () => {
    expect(() => hexToRgba('red', 1)).toThrow(RangeError);
    expect(() => hexToRgba('#fff', 1)).toThrow(RangeError);
    expect(() => hexToRgba('', 1)).toThrow(RangeError);
  });
});

describe('dustCountForArea', () => {
  it('растёт с площадью, но ограничен снизу и сверху', () => {
    expect(dustCountForArea(360, 640)).toBe(36);
    expect(dustCountForArea(1440, 900)).toBe(72);
    expect(dustCountForArea(3840, 2160)).toBe(150);
  });
});

describe('createDust', () => {
  it('создаёт частицы в границах экрана и с параметрами из диапазона', () => {
    const particles = createDust(40, WIDTH, HEIGHT, createRandom(11));

    expect(particles).toHaveLength(40);

    for (const item of particles) {
      expect(item.x).toBeGreaterThanOrEqual(0);
      expect(item.x).toBeLessThanOrEqual(WIDTH);
      expect(item.y).toBeGreaterThanOrEqual(0);
      expect(item.y).toBeLessThanOrEqual(HEIGHT);
      expect(item.radius).toBeGreaterThanOrEqual(0.6);
      expect(item.radius).toBeLessThanOrEqual(2.2);
      expect(item.alpha).toBeGreaterThanOrEqual(0.25);
      expect(item.alpha).toBeLessThanOrEqual(0.8);
    }
  });

  it('одно зерно даёт одинаковый набор частиц', () => {
    const a = createDust(12, WIDTH, HEIGHT, createRandom(5));
    const b = createDust(12, WIDTH, HEIGHT, createRandom(5));

    expect(a).toEqual(b);
  });
});

describe('stepDust', () => {
  it('поднимает частицы вверх пропорционально dt и скорости', () => {
    const particles = [particle({ speed: 0.5 })];

    stepDust(particles, 1 / 60, WIDTH, HEIGHT, NO_POINTER, 1);

    expect(particles[0].y).toBeCloseTo(299.5, 5);
  });

  it('множитель скорости ускоряет движение', () => {
    const particles = [particle({ speed: 0.5 })];

    stepDust(particles, 1 / 60, WIDTH, HEIGHT, NO_POINTER, 2);

    expect(particles[0].y).toBeCloseTo(299, 5);
  });

  it('заворачивает частицу сверху вниз и по бокам', () => {
    const top = [particle({ y: -20, speed: 0 })];
    stepDust(top, 1 / 60, WIDTH, HEIGHT, NO_POINTER, 1);
    expect(top[0].y).toBe(HEIGHT + 12);

    const left = [particle({ x: -20, speed: 0 })];
    stepDust(left, 1 / 60, WIDTH, HEIGHT, NO_POINTER, 1);
    expect(left[0].x).toBe(WIDTH + 12);

    const right = [particle({ x: WIDTH + 20, speed: 0 })];
    stepDust(right, 1 / 60, WIDTH, HEIGHT, NO_POINTER, 1);
    expect(right[0].x).toBe(-12);
  });

  it('отталкивает частицы от курсора', () => {
    const particles = [particle({ x: 100, y: 100, speed: 0 })];

    stepDust(particles, 1 / 60, WIDTH, HEIGHT, { x: 110, y: 100, active: true }, 1);

    expect(particles[0].x).toBeLessThan(100);
    expect(particles[0].y).toBeCloseTo(100, 5);
  });

  it('не трогает частицы, когда курсор неактивен', () => {
    const particles = [particle({ x: 100, y: 100, speed: 0 })];

    stepDust(particles, 1 / 60, WIDTH, HEIGHT, { x: 105, y: 100, active: false }, 1);

    expect(particles[0].x).toBe(100);
  });
});

describe('drawDust', () => {
  it('рисует только свою часть частиц при разбиении по цветам', () => {
    const particles = Array.from({ length: 6 }, () => particle());
    const fake = createFakeDrawingContext();

    drawDust(fake.ctx, particles, '#ffffff', 0, 3);
    expect(fake.arcs).toHaveLength(2);

    drawDust(fake.ctx, particles, '#ffffff', 1, 3);
    drawDust(fake.ctx, particles, '#ffffff', 2, 3);
    expect(fake.arcs).toHaveLength(6);
    expect(fake.fills).toBe(6);
  });
});

describe('drawBaseGradient', () => {
  it('создаёт линейный градиент из трёх остановок и заливает фон', () => {
    const fake = createFakeDrawingContext();

    drawBaseGradient(fake.ctx, WIDTH, HEIGHT, ['#f8fafc', '#eef2f7', '#e2e8f0']);

    expect(fake.gradients).toHaveLength(1);
    expect(fake.gradients[0].kind).toBe('linear');
    expect(fake.gradients[0].stops.map(([offset]) => offset)).toEqual([0, 0.55, 1]);
    expect(fake.gradients[0].stops.map(([, color]) => color)).toEqual([
      '#f8fafc',
      '#eef2f7',
      '#e2e8f0',
    ]);
    expect(fake.fillRects).toBe(1);
  });
});

describe('drawAurora', () => {
  it('рисует три пятна радиальными градиентами', () => {
    const fake = createFakeDrawingContext();

    drawAurora(fake.ctx, { time: 12, width: WIDTH, height: HEIGHT }, [
      '#60a5fa',
      '#818cf8',
      '#38bdf8',
    ]);

    expect(fake.gradients).toHaveLength(3);
    expect(fake.gradients.every((gradient) => gradient.kind === 'radial')).toBe(true);
    expect(fake.gradients[0].stops.map(([offset]) => offset)).toEqual([0, 0.55, 1]);
    expect(fake.arcs).toHaveLength(3);
    expect(fake.fills).toBe(3);
  });
});

describe('auroraBlobCenter', () => {
  it('держит пятна в пределах экрана на всём протяжении анимации', () => {
    for (let time = 0; time < 600; time += 7) {
      for (let index = 0; index < 3; index += 1) {
        const { x, y, radius } = auroraBlobCenter(index, time, WIDTH, HEIGHT);

        expect(x).toBeGreaterThan(-WIDTH * 0.5);
        expect(x).toBeLessThan(WIDTH * 1.5);
        expect(y).toBeGreaterThan(-HEIGHT * 0.5);
        expect(y).toBeLessThan(HEIGHT * 1.5);
        expect(radius).toBeGreaterThan(0);
        expect(radius).toBeLessThanOrEqual(Math.min(WIDTH, HEIGHT) * 0.4);
      }
    }
  });
});

describe('волны', () => {
  it('дают три слоя с возрастающей базовой линией', () => {
    const layers = waveLayers(HEIGHT);

    expect(layers).toHaveLength(3);
    expect(layers[0].baseline).toBeLessThan(layers[1].baseline);
    expect(layers[1].baseline).toBeLessThan(layers[2].baseline);
    expect(layers[2].baseline).toBeLessThan(HEIGHT);
  });

  it('waveY не выходит за пределы базовой линии плюс-минус амплитуда', () => {
    const layers = waveLayers(HEIGHT);

    for (const layer of layers) {
      for (let x = 0; x <= WIDTH; x += 37) {
        const y = waveY(x, 3.5, layer);

        expect(y).toBeGreaterThanOrEqual(layer.baseline - layer.amplitude - 1e-9);
        expect(y).toBeLessThanOrEqual(layer.baseline + layer.amplitude + 1e-9);
      }
    }
  });

  it('drawWaves рисует три замкнутых слоя', () => {
    const fake = createFakeDrawingContext();

    drawWaves(fake.ctx, { time: 4, width: WIDTH, height: HEIGHT }, [
      '#fb7185',
      '#f59e0b',
      '#c084fc',
    ]);

    expect(fake.fills).toBe(3);
    expect(fake.calls.filter((call) => call === 'closePath')).toHaveLength(3);
    expect(fake.lineToCount).toBeGreaterThan(300);
  });
});

describe('вписывание изображения', () => {
  it('coverRect масштабирует с накрытием и центрирует', () => {
    expect(coverRect(100, 50, 800, 600)).toEqual({ dx: -200, dy: 0, dw: 1200, dh: 600 });
    expect(coverRect(100, 200, 800, 600)).toEqual({ dx: 0, dy: -500, dw: 800, dh: 1600 });
    expect(coverRect(400, 300, 800, 600)).toEqual({ dx: 0, dy: 0, dw: 800, dh: 600 });
  });

  it('drawCoverImage рисует одним вызовом по прямоугольнику cover', () => {
    const fake = createFakeDrawingContext();
    const drawable = {} as CanvasImageSource;

    drawCoverImage(fake.ctx, { drawable, width: 100, height: 50 }, WIDTH, HEIGHT);

    expect(fake.drawnImages).toEqual([{ dx: -200, dy: 0, dw: 1200, dh: 600 }]);
  });

  it('drawDimLayer затемняет одним прямоугольником и пропускает нулевое значение', () => {
    const fake = createFakeDrawingContext();

    drawDimLayer(fake.ctx, WIDTH, HEIGHT, 0);
    expect(fake.fillRects).toBe(0);

    drawDimLayer(fake.ctx, WIDTH, HEIGHT, 0.4);
    expect(fake.fillRects).toBe(1);
    expect(fake.calls.filter((call) => call === 'save')).toHaveLength(1);
  });
});

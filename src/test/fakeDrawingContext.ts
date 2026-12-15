import type { DrawingContext, GradientStops } from '@/features/background/lib/effects';

export interface RecordedGradient {
  kind: 'linear' | 'radial';
  stops: Array<[number, string]>;
}

export interface RecordedArc {
  x: number;
  y: number;
  radius: number;
}

export interface FakeDrawingContext {
  ctx: DrawingContext;
  calls: string[];
  gradients: RecordedGradient[];
  arcs: RecordedArc[];
  transforms: number[][];
  drawnImages: Array<{ dx: number; dy: number; dw: number; dh: number }>;
  fillRects: number;
  fills: number;
  lineToCount: number;
}

/**
 * Заменитель canvas-контекста: в jsdom getContext('2d') не реализован, а рисование фона
 * хочется проверять по существу — какие градиенты созданы, сколько фигур нарисовано.
 */
export function createFakeDrawingContext(): FakeDrawingContext {
  const fake: FakeDrawingContext = {
    ctx: undefined as unknown as DrawingContext,
    calls: [],
    gradients: [],
    arcs: [],
    transforms: [],
    drawnImages: [],
    fillRects: 0,
    fills: 0,
    lineToCount: 0,
  };

  const makeGradient = (kind: 'linear' | 'radial'): GradientStops => {
    const gradient: RecordedGradient = { kind, stops: [] };
    fake.gradients.push(gradient);

    return {
      addColorStop: (offset, color) => {
        gradient.stops.push([offset, color]);
      },
    };
  };

  fake.ctx = {
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: null,
    save: () => fake.calls.push('save'),
    restore: () => fake.calls.push('restore'),
    fillRect: () => {
      fake.calls.push('fillRect');
      fake.fillRects += 1;
    },
    beginPath: () => fake.calls.push('beginPath'),
    closePath: () => fake.calls.push('closePath'),
    moveTo: () => fake.calls.push('moveTo'),
    lineTo: () => {
      fake.calls.push('lineTo');
      fake.lineToCount += 1;
    },
    arc: (x, y, radius) => {
      fake.calls.push('arc');
      fake.arcs.push({ x, y, radius });
    },
    fill: () => {
      fake.calls.push('fill');
      fake.fills += 1;
    },
    drawImage: (_image, dx, dy, dw, dh) => {
      fake.calls.push('drawImage');
      fake.drawnImages.push({ dx, dy, dw, dh });
    },
    setTransform: (...values: number[]) => {
      fake.calls.push('setTransform');
      fake.transforms.push(values);
    },
    createLinearGradient: () => makeGradient('linear'),
    createRadialGradient: () => makeGradient('radial'),
  };

  return fake;
}

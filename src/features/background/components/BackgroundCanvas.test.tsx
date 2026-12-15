import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeDrawingContext, type FakeDrawingContext } from '@/test/fakeDrawingContext';
import { DEFAULT_BACKGROUND_SETTINGS } from '../lib/backgroundSettings';
import { useBackgroundStore } from '../store/backgroundStore';
import { BackgroundCanvas } from './BackgroundCanvas';

type GetContext = HTMLCanvasElement['getContext'];

const originalGetContext = HTMLCanvasElement.prototype.getContext;

function stubContext(fake: FakeDrawingContext | null): void {
  HTMLCanvasElement.prototype.getContext = (() =>
    fake ? fake.ctx : null) as unknown as GetContext;
}

describe('BackgroundCanvas', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS });
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
  });

  it('задаёт размер холста и рисует базовый градиент с эффектом пресета', () => {
    const fake = createFakeDrawingContext();
    stubContext(fake);

    const { container } = render(<BackgroundCanvas />);
    const canvas = container.querySelector('canvas');

    expect(canvas).toBeTruthy();
    expect(canvas?.width).toBe(window.innerWidth);
    expect(canvas?.height).toBe(window.innerHeight);
    expect(fake.transforms).toHaveLength(1);
    expect(fake.fillRects).toBe(1);
    expect(fake.gradients.filter((gradient) => gradient.kind === 'linear')).toHaveLength(1);
    // пресет по умолчанию — «Ясный день» с эффектом волн: три замкнутых слоя
    expect(fake.fills).toBe(3);
  });

  it('рисует пыль частицами, когда выбран соответствующий эффект', () => {
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({ presetId: 'night', effect: 'dust' });

    render(<BackgroundCanvas />);

    expect(fake.arcs.length).toBeGreaterThan(30);
    expect(fake.fills).toBe(fake.arcs.length);
  });

  it('с выключенной анимацией всё равно рисует статичный кадр', () => {
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({ animate: false });

    render(<BackgroundCanvas />);

    expect(fake.fillRects).toBe(1);
    expect(fake.fills).toBe(3);
  });

  it('не падает, когда 2D-контекст недоступен', () => {
    stubContext(null);

    const { container } = render(<BackgroundCanvas />);

    expect(container.querySelector('canvas')).toBeTruthy();
  });

  it('оверлей и зернистость накладываются поверх холста', () => {
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({ overlayOpacity: 0.5 });

    const { container } = render(<BackgroundCanvas />);
    const [, overlay, grain] = Array.from(container.querySelectorAll('div')) as HTMLElement[];

    expect(overlay.style.opacity).toBe('0.5');
    expect(overlay.style.backgroundColor).not.toBe('');
    expect(grain.style.backgroundImage).toContain('data:image/svg+xml');
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });
});

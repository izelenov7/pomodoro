import 'fake-indexeddb/auto';
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import { createFakeDrawingContext, type FakeDrawingContext } from '@/test/fakeDrawingContext';
import { DEFAULT_BACKGROUND_SETTINGS } from '../lib/backgroundSettings';
import { coverRect } from '../lib/effects';
import { useBackgroundStore } from '../store/backgroundStore';
import { BackgroundCanvas } from './BackgroundCanvas';

type GetContext = HTMLCanvasElement['getContext'];

const originalGetContext = HTMLCanvasElement.prototype.getContext;

function stubContext(fake: FakeDrawingContext | null): void {
  HTMLCanvasElement.prototype.getContext = (() =>
    fake ? fake.ctx : null) as unknown as GetContext;
}

describe('BackgroundCanvas', () => {
  beforeEach(async () => {
    await db.images.clear();
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS, themeId: 'daylight' });
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
  });

  it('задаёт размер холста и рисует градиент темы с её эффектом', () => {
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
    // тема по умолчанию «Ясный день» с эффектом волн: три замкнутых слоя
    expect(fake.fills).toBe(3);
  });

  it('рисует пыль частицами', () => {
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({ themeId: 'night', effect: 'dust' });

    render(<BackgroundCanvas />);

    expect(fake.arcs.length).toBeGreaterThan(30);
    expect(fake.fills).toBe(fake.arcs.length);
  });

  it('с эффектом «Без анимации» рисует только градиент', () => {
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({ effect: 'none' });

    render(<BackgroundCanvas />);

    expect(fake.fillRects).toBe(1);
    expect(fake.fills).toBe(0);
    expect(fake.arcs).toHaveLength(0);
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

  it('размытие применяется к холсту только для источника «изображение»', async () => {
    const id = await db.images.add({
      name: 'x.png',
      blob: new Blob(['1'], { type: 'image/png' }),
      width: 100,
      height: 50,
      sizeBytes: 1,
      createdAt: 1,
    });
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({
      source: 'image',
      activeImageId: id,
      effect: 'none',
      imageBlur: 8,
    });

    const { container } = render(<BackgroundCanvas />);
    const canvas = container.querySelector('canvas');

    await waitFor(() => expect(fake.drawnImages.length).toBeGreaterThan(0));

    expect(canvas?.style.filter).toBe('blur(8px)');
  });

  it('с источником «изображение» рисует картинку cover и затемнение вместо градиента', async () => {
    const id = await db.images.add({
      name: 'x.png',
      blob: new Blob(['1'], { type: 'image/png' }),
      width: 100,
      height: 50,
      sizeBytes: 1,
      createdAt: 1,
    });
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({
      source: 'image',
      activeImageId: id,
      effect: 'none',
      imageDim: 0.4,
      // анимацию выключаем: иначе waitFor пропустит кадры rAF и счётчики вызовов поплывут
      animate: false,
    });

    render(<BackgroundCanvas />);

    await waitFor(() => expect(fake.drawnImages.length).toBeGreaterThan(0));

    // стаб createImageBitmap в setup.ts отдаёт 800x600
    expect(fake.drawnImages[0]).toEqual(coverRect(800, 600, window.innerWidth, window.innerHeight));
    expect(fake.fillRects).toBe(1);
    expect(fake.gradients).toHaveLength(0);
  });

  it('при недоступном изображении возвращается к градиенту темы', async () => {
    const fake = createFakeDrawingContext();
    stubContext(fake);
    useBackgroundStore.setState({
      source: 'image',
      activeImageId: 999,
      effect: 'none',
      animate: false,
    });

    render(<BackgroundCanvas />);

    await waitFor(() => expect(fake.fillRects).toBe(1));

    expect(fake.drawnImages).toHaveLength(0);
    expect(fake.gradients.filter((gradient) => gradient.kind === 'linear')).toHaveLength(1);
  });
});

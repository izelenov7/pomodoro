import { useEffect, useRef } from 'react';
import {
  createDust,
  drawAurora,
  drawBaseGradient,
  drawCoverImage,
  drawDimLayer,
  drawDust,
  drawWaves,
  dustCountForArea,
  stepDust,
  type DrawingContext,
  type DustParticle,
  type Pointer,
} from '../lib/effects';
import { GRAIN_DATA_URI, GRAIN_OPACITY } from '../lib/grain';
import { decodeImage, type DecodedImage } from '../lib/imageDecode';
import { getImageBlob } from '../lib/imageStorage';
import { createRandom } from '../lib/random';
import { THEMES } from '../lib/themes';
import { useBackgroundStore } from '../store/backgroundStore';

const SEED = 20261214;
const MAX_FRAME_SECONDS = 0.05;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function BackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeId = useBackgroundStore((state) => state.themeId);
  const source = useBackgroundStore((state) => state.source);
  const activeImageId = useBackgroundStore((state) => state.activeImageId);
  const effect = useBackgroundStore((state) => state.effect);
  const animate = useBackgroundStore((state) => state.animate);
  const speed = useBackgroundStore((state) => state.speed);
  const overlayOpacity = useBackgroundStore((state) => state.overlayOpacity);
  const imageDim = useBackgroundStore((state) => state.imageDim);
  const imageBlur = useBackgroundStore((state) => state.imageBlur);
  const theme = THEMES[themeId];

  const speedRef = useRef(speed);
  const dimRef = useRef(imageDim);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    dimRef.current = imageDim;

    if (!animate) {
      redrawRef.current?.();
    }
  }, [imageDim, animate]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    // В jsdom и в браузерах без canvas 2D контекста нет — фон просто не рисуется
    const ctx = canvas.getContext('2d') as DrawingContext | null;

    if (!ctx) {
      return;
    }

    const reducedMotion = window.matchMedia?.(REDUCED_MOTION_QUERY).matches ?? false;
    const pointer: Pointer = { x: 0, y: 0, active: false };
    let cancelled = false;
    let image: DecodedImage | null = null;
    let particles: DustParticle[] = [];
    let width = 1;
    let height = 1;
    let time = 0;
    let last = performance.now();
    let frameId = 0;

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createDust(dustCountForArea(width, height), width, height, createRandom(SEED));
    };

    const render = (dt: number): void => {
      time += dt * speedRef.current;

      if (image) {
        drawCoverImage(ctx, image, width, height);
        drawDimLayer(ctx, width, height, dimRef.current);
      } else {
        drawBaseGradient(ctx, width, height, theme.gradient);
      }

      if (effect === 'aurora') {
        drawAurora(ctx, { time, width, height }, theme.accents);
      } else if (effect === 'dust') {
        stepDust(particles, dt * speedRef.current, width, height, pointer, 1);

        theme.accents.forEach((color, index) => {
          drawDust(ctx, particles, color, index, theme.accents.length);
        });
      } else if (effect === 'waves') {
        drawWaves(ctx, { time, width, height }, theme.accents);
      }
    };

    const loop = (now: number): void => {
      const dt = Math.min(MAX_FRAME_SECONDS, Math.max(0, (now - last) / 1000));
      last = now;

      if (!document.hidden) {
        render(dt);
      }

      frameId = window.requestAnimationFrame(loop);
    };

    const start = (): void => {
      if (frameId === 0) {
        last = performance.now();
        frameId = window.requestAnimationFrame(loop);
      }
    };

    const stop = (): void => {
      if (frameId !== 0) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const onPointerMove = (event: PointerEvent): void => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };

    const onPointerLeave = (): void => {
      pointer.active = false;
    };

    const onVisibilityChange = (): void => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    const boot = async (): Promise<void> => {
      resize();

      if (source === 'image' && activeImageId !== null) {
        const blob = await getImageBlob(activeImageId).catch(() => undefined);

        if (cancelled) {
          return;
        }

        if (blob) {
          image = await decodeImage(blob);
        }

        if (cancelled) {
          image?.close();
          image = null;

          return;
        }
      }

      if (cancelled) {
        return;
      }

      redrawRef.current = () => render(0);
      render(0);

      if (animate && !reducedMotion) {
        start();
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    void boot();

    return () => {
      cancelled = true;
      stop();
      image?.close();
      image = null;
      redrawRef.current = null;
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [theme, source, activeImageId, effect, animate]);

  const blurred = source === 'image' && imageBlur > 0;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="h-full w-full transition-[filter] duration-300"
        style={blurred ? { filter: `blur(${imageBlur}px)`, transform: 'scale(1.05)' } : undefined}
      />
      <div
        className="absolute inset-0 transition-[background-color,opacity] duration-700"
        style={{ backgroundColor: theme.overlay, opacity: overlayOpacity }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url("${GRAIN_DATA_URI}")`,
          backgroundSize: '160px 160px',
          opacity: GRAIN_OPACITY,
        }}
      />
    </div>
  );
}

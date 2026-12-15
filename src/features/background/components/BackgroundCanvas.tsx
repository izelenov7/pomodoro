import { useEffect, useRef } from 'react';
import {
  createDust,
  drawAurora,
  drawBaseGradient,
  drawDust,
  drawWaves,
  dustCountForArea,
  stepDust,
  type DrawingContext,
  type DustParticle,
  type Pointer,
} from '../lib/effects';
import { GRAIN_DATA_URI, GRAIN_OPACITY } from '../lib/grain';
import { BACKGROUND_PRESETS } from '../lib/presets';
import { createRandom } from '../lib/random';
import { useBackgroundStore } from '../store/backgroundStore';

const SEED = 20261214;
const MAX_FRAME_SECONDS = 0.05;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function BackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const presetId = useBackgroundStore((state) => state.presetId);
  const effect = useBackgroundStore((state) => state.effect);
  const animate = useBackgroundStore((state) => state.animate);
  const speed = useBackgroundStore((state) => state.speed);
  const overlayOpacity = useBackgroundStore((state) => state.overlayOpacity);
  const preset = BACKGROUND_PRESETS[presetId];
  const speedRef = useRef(speed);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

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

      drawBaseGradient(ctx, width, height, preset.gradient);

      if (effect === 'aurora') {
        drawAurora(ctx, { time, width, height }, preset.accents);
      } else if (effect === 'dust') {
        stepDust(particles, dt * speedRef.current, width, height, pointer, 1);

        preset.accents.forEach((color, index) => {
          drawDust(ctx, particles, color, index, preset.accents.length);
        });
      } else if (effect === 'waves') {
        drawWaves(ctx, { time, width, height }, preset.accents);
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

    resize();
    render(0);

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (animate && !reducedMotion) {
      start();
    }

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [animate, effect, preset]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div
        className="absolute inset-0 transition-[background-color,opacity] duration-700"
        style={{ backgroundColor: preset.overlay, opacity: overlayOpacity }}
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

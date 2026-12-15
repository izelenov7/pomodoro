import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  // jsdom не реализует matchMedia, а он нужен Motion (reduced motion) и определению системной темы
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

if (typeof HTMLCanvasElement !== 'undefined') {
  // jsdom печатает «Not implemented» на getContext: по умолчанию отдаём null,
  // а тесты, которым нужен контекст, ставят свой стаб (см. src/test/fakeDrawingContext.ts)
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as unknown as HTMLCanvasElement['getContext'];
}

afterEach(() => {
  cleanup();
});

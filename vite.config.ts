import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const srcDir = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig(({ command }) => {
  const base = command === 'build' ? '/pomodoro/' : '/';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Новая версия service worker активируется сама при следующем открытии — без плашек
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
        manifest: {
          name: 'Помодоро',
          short_name: 'Помодоро',
          description: 'Уютный таймер Помодоро: фокус, перерывы, задачи и заметки.',
          lang: 'ru',
          start_url: '.',
          display: 'standalone',
          background_color: '#f8fafc',
          theme_color: '#f8fafc',
          icons: [
            { src: 'icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'icons/maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Шрифты self-hosted, поэтому woff2 попадают в precache и приложение работает офлайн целиком
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
          navigateFallback: 'index.html',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': srcDir,
      },
    },
    build: {
      outDir: 'dist',
      target: 'es2022',
      // Вторая точка входа: страница справки help.html в том же стиле и теме
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          help: fileURLToPath(new URL('./help.html', import.meta.url)),
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      restoreMocks: true,
    },
  };
});

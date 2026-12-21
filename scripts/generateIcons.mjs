/**
 * Генератор PWA-иконок из public/favicon.svg: обычные 192/512, maskable 512 и
 * apple-touch-icon 180. Запуск: npm run icons (нужен установленный sharp).
 *
 * Maskable и apple-touch получают сплошной фон и уменьшенную томато-марку в центре:
 * безопасная зона maskable — круг ~80% от размера, а iOS игнорирует прозрачность.
 */
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'public', 'icons');
const svg = await readFile(path.join(root, 'public', 'favicon.svg'));
const background = '#f8fafc';

await mkdir(outDir, { recursive: true });

const raster = (size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer();

async function onBackground(size, innerRatio, file) {
  const inner = Math.round(size * innerRatio);

  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: await raster(inner), gravity: 'center' }])
    .png()
    .toFile(path.join(outDir, file));
}

await sharp(svg, { density: 384 })
  .resize(192, 192)
  .png()
  .toFile(path.join(outDir, 'pwa-192x192.png'));
await sharp(svg, { density: 384 })
  .resize(512, 512)
  .png()
  .toFile(path.join(outDir, 'pwa-512x512.png'));
await onBackground(512, 0.72, 'maskable-512x512.png');
await onBackground(180, 0.82, 'apple-touch-icon.png');

console.log(
  'Иконки созданы в public/icons/: pwa-192x192, pwa-512x512, maskable-512x512, apple-touch-icon',
);

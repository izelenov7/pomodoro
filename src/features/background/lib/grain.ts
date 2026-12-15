/**
 * Зернистость накладываем не на canvas, а CSS-слоем: SVG feTurbulence как data URI не требует
 * сети, не нагружает цикл рисования и одинаково выглядит на любой плотности пикселей.
 */
export const GRAIN_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="160" height="160" filter="url(#n)"/></svg>`,
)}`;

export const GRAIN_OPACITY = 0.05;

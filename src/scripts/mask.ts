/**
 * Rótulo recortado sobre un canvas: una capa opaca con las letras "agujereadas"
 * por las que se ve la foto de detrás. Al avanzar, la cámara entra por el trazo
 * de una letra hasta que el agujero ocupa toda la pantalla.
 *
 * Se dibuja en canvas (y no con texto HTML escalado o máscaras SVG) porque así
 * las letras se mantienen nítidas a cualquier escala y el coste por fotograma
 * es un único fillText.
 */

interface Row {
  text: string;
  x: number;
  y: number;
}

/** Geometría, en em, del trazo por el que entra la cámara. */
interface Stroke {
  /** Centro horizontal del trazo desde el origen del glifo. */
  cx: number;
  /** Centro vertical del trazo por encima de la línea base. */
  cy: number;
  halfW: number;
  halfH: number;
}

export interface Mask {
  /** Recalcula tamaños. Llamar al cambiar el tamaño del canvas o al cargar la fuente. */
  measure(): void;
  /** progress 0 → rótulo completo; 1 → totalmente abierto. alpha: opacidad de las letras. */
  draw(progress: number, alpha?: number): void;
  /** Cadena CSS `font` para un tamaño dado (para precargar la fuente). */
  font(px: number): string;
}

const PROBE = 200;

function findStroke(font: (px: number) => string, glyph: string): Stroke {
  const fallback: Stroke = { cx: 0.12, cy: 0.36, halfW: 0.06, halfH: 0.34 };
  const size = PROBE * 2;
  const pad = PROBE / 4;
  const base = PROBE * 1.5;
  const off = document.createElement('canvas');
  off.width = off.height = size;
  const c = off.getContext('2d', { willReadFrequently: true });
  if (!c) return fallback;

  c.font = font(PROBE);
  c.fillStyle = '#000';
  c.fillText(glyph, pad, base);
  const cap = c.measureText(glyph).actualBoundingBoxAscent || PROBE * 0.7;

  // Primer tramo de tinta en una fila a media altura del glifo.
  const rowY = Math.round(base - cap * 0.55);
  const row = c.getImageData(0, rowY, size, 1).data;
  let x0 = -1;
  let x1 = -1;
  for (let x = 0; x < size; x++) {
    const ink = row[x * 4 + 3] > 128;
    if (ink && x0 < 0) x0 = x;
    if (!ink && x0 >= 0) {
      x1 = x;
      break;
    }
  }
  if (x0 < 0 || x1 < 0) return fallback;

  // Extensión vertical del trazo en la columna de su centro.
  const colX = Math.round((x0 + x1) / 2);
  const col = c.getImageData(colX, 0, 1, size).data;
  let y0 = rowY;
  let y1 = rowY;
  while (y0 > 0 && col[(y0 - 1) * 4 + 3] > 128) y0--;
  while (y1 < size - 1 && col[(y1 + 1) * 4 + 3] > 128) y1++;

  return {
    cx: ((x0 + x1) / 2 - pad) / PROBE,
    cy: (base - (y0 + y1) / 2) / PROBE,
    halfW: (x1 - x0) / 2 / PROBE,
    halfH: (y1 - y0) / 2 / PROBE,
  };
}

export function createMask(canvas: HTMLCanvasElement, words: string[], color: string): Mask | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const family =
    getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() ||
    'sans-serif';
  const font = (px: number) => `400 ${px}px ${family}`;

  // Letra por la que se entra: la "L" si la hay (trazo recto y ancho), si no la central.
  const first = words[0] ?? '';
  const targetIndex = first.includes('L') ? first.indexOf('L') : Math.floor(first.length / 2);
  const target = first[targetIndex] ?? 'I';

  let W = 0;
  let H = 0;
  let dpr = 1;
  let fontPx = 100;
  let rows: Row[] = [];
  let ox = 0;
  let oy = 0;
  let maxScale = 1;

  function measure() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const stroke = findStroke(font, target);
    const tall = W / H < 1;
    const lines = tall ? words : [words.join(' ')];

    ctx!.font = font(PROBE);
    const widest = Math.max(...lines.map((l) => ctx!.measureText(l).width)) / PROBE;
    const cap = (ctx!.measureText(target).actualBoundingBoxAscent || PROBE * 0.7) / PROBE;

    fontPx = Math.min((W * 0.88) / widest, (H * 0.5) / lines.length);
    const step = fontPx * 0.9;
    const blockH = cap * fontPx + (lines.length - 1) * step;
    // En móvil el canvas mide la pantalla "grande"; centramos sobre la parte visible.
    const visibleH = Math.min(H, window.innerHeight || H);
    const top = (visibleH - blockH) / 2;

    ctx!.font = font(fontPx);
    rows = lines.map((text, i) => ({
      text,
      x: (W - ctx!.measureText(text).width) / 2,
      y: top + cap * fontPx + i * step,
    }));

    const before = ctx!.measureText(first.slice(0, targetIndex + 1)).width - ctx!.measureText(target).width;
    ox = rows[0].x + before + stroke.cx * fontPx;
    oy = rows[0].y - stroke.cy * fontPx;

    // Escala a la que el trazo, creciendo desde (ox, oy), cubre toda la pantalla.
    const needX = Math.max(ox, W - ox) / (stroke.halfW * fontPx);
    const needY = Math.max(oy, H - oy) / (stroke.halfH * fontPx);
    maxScale = Math.max(needX, needY) * 1.1;
  }

  function draw(progress: number, alpha = 1) {
    if (!W || !H) return;
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.globalCompositeOperation = 'source-over';
    ctx!.globalAlpha = 1;
    ctx!.clearRect(0, 0, W, H);
    if (progress >= 0.999) return;

    ctx!.fillStyle = color;
    ctx!.fillRect(0, 0, W, H);
    if (alpha <= 0) return;

    // Escala exponencial: el zoom se percibe a velocidad constante.
    const scale = Math.pow(maxScale, progress);
    ctx!.globalCompositeOperation = 'destination-out';
    ctx!.globalAlpha = alpha;
    ctx!.translate(ox, oy);
    ctx!.scale(scale, scale);
    ctx!.translate(-ox, -oy);
    ctx!.font = font(fontPx);
    ctx!.fillStyle = '#000';
    for (const row of rows) ctx!.fillText(row.text, row.x, row.y);
  }

  return { measure, draw, font };
}

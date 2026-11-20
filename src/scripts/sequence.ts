/**
 * Recorrido en vídeo ligado al scroll: una secuencia de fotogramas pintada en
 * un canvas. Mover la posición de un <video> con el scroll va a tirones (sobre
 * todo en móvil); con imágenes ya descargadas cada paso es un drawImage.
 */
import { frameUrl, type FrameSet, type Sequence } from '../lib/sequence';

export interface SequencePlayer {
  /** Pinta el fotograma correspondiente a progress (0 → primero, 1 → último). */
  draw(progress: number): void;
}

/** Descargas simultáneas. */
const PARALLEL = 6;

/**
 * Si llenar la pantalla dejara a la vista menos de esta parte del fotograma,
 * se muestra entero sobre un fondo desenfocado en vez de recortarlo.
 */
const MIN_VISIBLE = 0.45;

/**
 * Orden de carga de grueso a fino: primero 1 de cada 16 fotogramas, luego los
 * intermedios. Así el recorrido completo es navegable enseguida y va ganando
 * fluidez mientras termina de descargar.
 */
function loadOrder(count: number): number[] {
  const order: number[] = [];
  const seen = new Set<number>();
  for (let step = 16; step >= 1; step /= 2) {
    for (let i = 0; i < count; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  return order;
}

export function createSequencePlayer(
  canvas: HTMLCanvasElement,
  sequence: Sequence,
  /** Canvas de fondo para cuando el fotograma no llena la pantalla. */
  backdrop?: HTMLCanvasElement | null,
): SequencePlayer {
  const ctx = canvas.getContext('2d')!;
  let set: FrameSet | null = null;
  let frames: (HTMLImageElement | undefined)[] = [];
  let generation = 0;
  let progress = 0;
  let drawn = -1;

  /** Fotograma cargado más cercano al pedido. */
  function nearest(target: number): number {
    if (frames[target]) return target;
    for (let d = 1; d < frames.length; d++) {
      if (frames[target - d]) return target - d;
      if (frames[target + d]) return target + d;
    }
    return -1;
  }

  const backdropCtx = backdrop?.getContext('2d');
  if (backdrop) {
    // Muy pequeño a propósito: el desenfoque lo pone el CSS.
    backdrop.width = 64;
    backdrop.height = 36;
  }

  function paint(force = false) {
    if (!set) return;
    const index = nearest(Math.round(progress * (set.count - 1)));
    if (index < 0 || (index === drawn && !force)) return;
    const img = frames[index]!;
    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const cover = Math.max(cw / iw, ch / ih);
    // Parte del fotograma que quedaría a la vista llenando el canvas.
    const visible = (cw * ch) / (iw * cover * (ih * cover));
    const whole = visible < MIN_VISIBLE && !!backdrop;

    if (!whole) {
      // Ajuste "cover": llena el canvas recortando lo que sobre.
      ctx.drawImage(img, (cw - iw * cover) / 2, (ch - ih * cover) / 2, iw * cover, ih * cover);
    } else {
      // Proporciones muy distintas (vídeo vertical en pantalla horizontal): el
      // fotograma entero y centrado; a los lados asoma el fondo desenfocado.
      const contain = Math.min(cw / iw, ch / ih);
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, (cw - iw * contain) / 2, (ch - ih * contain) / 2, iw * contain, ih * contain);
      const bw = backdrop.width;
      const bh = backdrop.height;
      const fill = Math.max(bw / iw, bh / ih);
      backdropCtx!.drawImage(img, (bw - iw * fill) / 2, (bh - ih * fill) / 2, iw * fill, ih * fill);
    }
    if (backdrop) backdrop.hidden = !whole;
    drawn = index;
  }

  function load(next: FrameSet) {
    set = next;
    frames = new Array(next.count);
    drawn = -1;
    const mine = ++generation;
    const queue = loadOrder(next.count);

    const worker = async () => {
      while (queue.length && mine === generation) {
        const index = queue.shift()!;
        const img = new Image();
        img.decoding = 'async';
        img.src = frameUrl(next, index);
        try {
          await img.decode();
        } catch {
          continue; // fotograma perdido: se usará el más cercano
        }
        if (mine !== generation) return;
        frames[index] = img;
        // Repintar solo si este fotograma mejora lo que hay en pantalla.
        const target = Math.round(progress * (next.count - 1));
        if (drawn < 0 || Math.abs(index - target) < Math.abs(drawn - target)) paint();
      }
    };
    for (let i = 0; i < PARALLEL; i++) void worker();
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const wanted = w / h < 0.85 ? sequence.tall : sequence.wide;
    // No tiene sentido un canvas con mucha más resolución que los fotogramas.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // Por ruta: con un único vídeo vertical las dos secuencias son la misma.
    if (wanted.path !== set?.path) load(wanted);
    else paint(true);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  return {
    draw(p) {
      progress = Math.min(1, Math.max(0, p));
      paint();
    },
  };
}

import manifest from '../config/recorrido.json';

/** Un juego de fotogramas generado por `npm run frames`. */
export interface FrameSet {
  /** Carpeta pública, con barra final. Los archivos son 0001.webp, 0002.webp… */
  path: string;
  count: number;
  width: number;
  height: number;
}

export interface Sequence {
  /** Pantallas horizontales. */
  wide: FrameSet;
  /** Pantallas verticales. */
  tall: FrameSet;
}

const data = manifest as Partial<Sequence>;

/** El recorrido en vídeo, o `null` si aún no se han generado los fotogramas. */
export const sequence: Sequence | null =
  data.wide?.count && data.tall?.count ? (data as Sequence) : null;

export function frameUrl(set: FrameSet, index: number): string {
  const clamped = Math.min(set.count - 1, Math.max(0, Math.round(index)));
  return `${set.path}${String(clamped + 1).padStart(4, '0')}.webp`;
}

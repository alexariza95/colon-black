/**
 * Tiempos del recorrido con scroll, en unidades de la línea de tiempo.
 * Los comparten el componente (para calcular cuánto scroll ocupa la sección)
 * y el script que construye la animación.
 */

/** Zoom a través de las letras del rótulo. */
export const ZOOM = 1.4;
/** Pausa en cada escena para poder leer el texto. */
export const HOLD = 0.45;
/** Transición de una escena a la siguiente. */
export const REVEAL = 1;
/** Pausa final antes de soltar la sección. */
export const TAIL = 0.35;

/**
 * Pausa extra de la primera escena: da tiempo a ver la foto de la fachada y a
 * cruzar la puerta antes de que cambie el texto.
 */
export const ENTRY = 0.8;

export const STEP = REVEAL + HOLD;

/** Momento en que empieza el cambio a la escena `i` (la segunda es la 1). */
export function changeAt(i: number): number {
  return ZOOM + HOLD + ENTRY + (i - 1) * STEP;
}

export function totalDuration(scenes: number): number {
  return changeAt(Math.max(1, scenes)) + TAIL;
}

/** Momento en que el vídeo empieza a avanzar: a mitad del zoom de entrada. */
export const VIDEO_START = ZOOM / 2;

/**
 * Tramo del vídeo (de 0 a 1) que acompaña a cada escena. Los cortes caen a
 * mitad del cambio de texto, así cada título aparece sobre sus imágenes.
 */
export function sceneSpans(scenes: number): [number, number][] {
  const length = totalDuration(scenes) - VIDEO_START;
  const cuts = [0];
  for (let i = 1; i < scenes; i++) {
    cuts.push((changeAt(i) + REVEAL / 2 - VIDEO_START) / length);
  }
  cuts.push(1);
  return cuts.slice(0, -1).map((cut, i) => [cut, cuts[i + 1]]);
}

/** Scroll que ocupa el recorrido, en alturas de pantalla (×100 = vh). */
export function scrollLength(scenes: number): number {
  return Math.round(totalDuration(scenes) * 80);
}

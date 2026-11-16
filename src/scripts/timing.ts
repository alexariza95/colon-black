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

export const STEP = REVEAL + HOLD;

export function totalDuration(scenes: number): number {
  return ZOOM + HOLD + Math.max(0, scenes - 1) * STEP + TAIL;
}

/** Scroll que ocupa el recorrido, en alturas de pantalla (×100 = vh). */
export function scrollLength(scenes: number): number {
  return Math.round(totalDuration(scenes) * 80);
}

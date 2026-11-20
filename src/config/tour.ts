/**
 * Escenas del recorrido por el local, en el orden en que aparecen al hacer scroll.
 *
 * `photo` es el nombre (sin extensión) de un archivo en `src/assets/local/`.
 * Si el archivo aún no existe se pinta un marcador de posición.
 *
 * `reveal` es la transición con la que entra la escena:
 *   - 'doors'  se abre desde el centro, como dos puertas
 *   - 'window' crece desde una ventana en el centro
 *   - 'circle' se abre en círculo
 *   - 'up'     sube desde abajo
 * (la primera escena siempre entra a través de la bola 8 del logo)
 *
 * Si existe el recorrido en vídeo (ver README), las fotos solo se usan en la
 * versión sin animación y los textos se reparten a lo largo del vídeo.
 */
export type Reveal = 'doors' | 'window' | 'circle' | 'up';

export interface Scene {
  photo: string;
  alt: string;
  title: string;
  text: string;
  reveal: Reveal;
  /** Tono (0-360) del marcador de posición mientras no hay foto. */
  tone: number;
}

// TODO: textos provisionales, a revisar con el negocio.
export const scenes: Scene[] = [
  {
    photo: '01-fachada',
    alt: 'Fachada de Colón Black en la Plaza de Colón',
    title: 'Plaza de Colón, 13',
    text: 'En pleno centro de Córdoba, frente a los jardines. Cruza la puerta.',
    reveal: 'doors',
    tone: 26,
  },
  {
    photo: '02-barra',
    alt: 'La barra de Colón Black',
    title: 'La barra',
    text: 'Copas bien servidas y producto cuidado, sin prisas.',
    reveal: 'doors',
    tone: 14,
  },
  {
    photo: '03-sala',
    alt: 'La sala de Colón Black',
    title: 'La sala',
    text: 'Luz baja, buena música y sitio para los tuyos.',
    reveal: 'window',
    tone: 36,
  },
  {
    photo: '04-noche',
    alt: 'Ambiente de noche en Colón Black',
    title: 'La noche',
    text: 'Cuando cae el sol, Colón se viste de negro.',
    reveal: 'circle',
    tone: 6,
  },
];

export const manifesto =
  'Un bar para quedarse. Buena copa, buena música y la mejor compañía, en el corazón de Córdoba.';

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
 *
 * `clips` es el montaje del recorrido: los trozos de vídeo (archivos de
 * `src/assets/local/`, tiempos en segundos) que se ven mientras el texto de la
 * escena está en pantalla. `npm run frames` los une con un fundido.
 *
 * Un trozo también puede ser una foto (`image`, nombre sin extensión): se
 * anima con un zoom lento (`zoom`: 0.3 = un 30 %) hacia `focus` (x, y de 0 a 1)
 * y ocupa en el recorrido lo que ocuparía un vídeo de `seconds` segundos. Con
 * `whole` empieza viéndose entera (sobre una copia desenfocada de sí misma) en
 * vez de recortada hasta llenar la pantalla. Si el archivo no existe, el trozo
 * se salta.
 */
export type Reveal = 'doors' | 'window' | 'circle' | 'up';

export type Clip =
  | { video: string; from: number; to: number }
  | { image: string; seconds: number; focus?: [number, number]; zoom?: number; whole?: boolean };

/** La toma continua de la puerta al karaoke, con el local ya terminado. */
const RECORRIDO = 'colonblack_recorrido_profundidad_v5.mp4';
const BARRA = 'colonblack_barra_v1.mp4';

export interface Scene {
  clips?: Clip[];
  photo: string;
  alt: string;
  title: string;
  text: string;
  reveal: Reveal;
  /** Tono (0-360) del marcador de posición mientras no hay foto. */
  tone: number;
}

// TODO: textos provisionales, a revisar con el negocio.
// Los segundos de RECORRIDO siguen el orden de la toma salvo la sala, que une
// dos momentos. El vídeo acaba volviendo entre las mesas de billar (desde el
// 86): no se usa, el recorrido termina dentro del karaoke.
export const scenes: Scene[] = [
  {
    photo: 'portada',
    alt: 'Fachada de Colón Black en la Plaza de Colón',
    title: 'Plaza de Colón, 13',
    text: 'En pleno centro de Córdoba, frente a los jardines. Cruza la puerta.',
    reveal: 'doors',
    tone: 26,
    // La foto de la fachada es lo primero que se ve por la bola 8; después,
    // el zoom hacia la puerta enlaza con el vídeo cruzándola hasta las primeras
    // mesas (se corta antes de que salga el personal).
    clips: [
      // Zoom corto: en móviles altos se recortan los lados y el rótulo debe caber.
      { image: 'portada', seconds: 3.5, whole: true, zoom: 0.1 },
      { video: RECORRIDO, from: 5.6, to: 8.6 },
    ],
  },
  {
    photo: '02-barra',
    alt: 'La barra de Colón Black',
    title: 'La barra',
    text: 'Copas bien servidas y producto cuidado, sin prisas.',
    reveal: 'doors',
    tone: 14,
    // La toma específica de la barra, más cerca y sin gente (en el recorrido
    // sale el personal). Solo el barrido frontal: el arranque del clip trae su
    // propio fundido.
    clips: [{ video: BARRA, from: 1.6, to: 6.3 }],
  },
  {
    photo: '03-sala',
    alt: 'La sala de Colón Black, con las mesas frente a la pantalla gigante',
    title: 'La sala',
    text: 'Mesas para venir con los tuyos y una pantalla gigante al fondo.',
    reveal: 'window',
    tone: 36,
    // Barra abajo hacia la sala, y las mesas frente a la pantalla.
    clips: [
      { video: RECORRIDO, from: 15.8, to: 18.3 },
      { video: RECORRIDO, from: 36.2, to: 41 },
    ],
  },
  {
    photo: '04-billar',
    alt: 'Las mesas de billar de Colón Black',
    title: 'El billar',
    text: 'Tiza, taco y bola 8. La partida la pones tú.',
    reveal: 'circle',
    tone: 6,
    // La fila de mesas y el acercamiento a las bolas ya colocadas.
    clips: [{ video: RECORRIDO, from: 26.8, to: 35 }],
  },
  {
    photo: '05-juegos',
    alt: 'La diana electrónica y el futbolín de Colón Black',
    title: 'Dardos y futbolín',
    text: 'Diana electrónica y futbolín para picarse entre ronda y ronda.',
    reveal: 'up',
    tone: 30,
    // De la diana al futbolín, en un solo barrido.
    clips: [{ video: RECORRIDO, from: 50.9, to: 59.4 }],
  },
  {
    photo: '06-karaoke',
    alt: 'La sala de karaoke de Colón Black',
    title: 'El karaoke',
    text: 'Puerta cerrada, micro abierto. Aquí se canta sin vergüenza.',
    reveal: 'doors',
    tone: 20,
    // La puerta azul se abre y se recorre la sala ya terminada, hasta justo
    // antes de salir de ella.
    clips: [{ video: RECORRIDO, from: 72.2, to: 85.4 }],
  },
];

export const manifesto =
  'Un bar para quedarse. Buena copa, buena música, mesas de billar para echar la partida y la mejor compañía, en el corazón de Córdoba.';

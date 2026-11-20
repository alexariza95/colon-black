/**
 * Convierte el vídeo del recorrido en la secuencia de fotogramas que la web
 * recorre con el scroll.
 *
 *   Entrada   src/assets/local/recorrido.(mp4|mov|m4v|webm)            horizontal
 *             src/assets/local/recorrido-vertical.(mp4|mov|m4v|webm)   opcional, para móvil
 *   Salida    public/recorrido/wide/0001.webp …   pantallas horizontales
 *             public/recorrido/tall/0001.webp …   pantallas verticales
 *             src/config/recorrido.json           índice que lee la web
 *
 * Si no hay vídeo vertical, la versión para móvil se saca recortando el centro
 * del horizontal. Si el único vídeo es vertical, se usa para todas las
 * pantallas: en las horizontales la web lo muestra entero, centrado sobre un
 * fondo desenfocado.
 *
 * Los vídeos HDR (los del iPhone lo son por defecto) se convierten a color
 * estándar; sin eso los fotogramas salen lavados.
 *
 * Uso: npm run frames                     (necesita ffmpeg instalado)
 *      npm run frames -- ruta/al/video.mov  usa ese vídeo en vez de recorrido.*
 *      npm run frames -- --clean            borra los fotogramas y vuelve a las fotos
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

/** Fotogramas por secuencia: más = más fluido y más peso. */
const FRAMES = 160;
/** Lado largo de los fotogramas horizontales, en px. */
const WIDE_SIZE = 1440;
/** Tamaño de los fotogramas verticales (9:16), en px. */
const TALL = { width: 720, height: 1280 };
/** Calidad WebP (0-100). */
const QUALITY = 70;

const SRC_DIR = 'src/assets/local';
const OUT_DIR = 'public/recorrido';
const MANIFEST = 'src/config/recorrido.json';
const EXTENSIONS = ['mp4', 'mov', 'm4v', 'webm'];

function findVideo(name) {
  for (const ext of EXTENSIONS) {
    for (const candidate of [`${name}.${ext}`, `${name}.${ext.toUpperCase()}`]) {
      const path = join(SRC_DIR, candidate);
      if (existsSync(path)) return path;
    }
  }
  return null;
}

/** Duración, orientación y tipo de color del vídeo. */
function probe(path) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries',
      'format=duration:stream=width,height,color_transfer:stream_side_data=rotation',
      '-of', 'json',
      path,
    ],
    { encoding: 'utf8' },
  );
  const data = JSON.parse(out);
  const stream = data.streams?.[0];
  const duration = Number.parseFloat(data.format?.duration);
  if (!stream || !Number.isFinite(duration) || duration <= 0) {
    throw new Error(`No se pudo leer ${path} como vídeo`);
  }
  // Los móviles suelen guardar el vídeo tumbado con una marca de giro.
  const rotation = Math.abs(stream.side_data_list?.find((d) => 'rotation' in d)?.rotation ?? 0);
  const turned = rotation === 90 || rotation === 270;
  const width = turned ? stream.height : stream.width;
  const height = turned ? stream.width : stream.height;
  return { duration, portrait: height > width, transfer: stream.color_transfer };
}

/**
 * Filtro que pasa un vídeo HDR a color estándar (BT.709), o '' si no hace falta.
 * - HLG (iPhone): la señal ya se ve bien en una pantalla normal, solo hay que
 *   traducir los colores de BT.2020. Una curva de tonos encima los enrojece.
 * - PQ (HDR10): necesita además comprimir las luces.
 */
function toSdr(transfer) {
  const out = 't=bt709:p=bt709:m=bt709:r=tv,format=yuv420p';
  if (transfer === 'arib-std-b67') return `zscale=tin=bt709:pin=bt2020:min=bt2020nc:${out}`;
  if (transfer === 'smpte2084') {
    return (
      'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,' +
      `tonemap=hable:desat=0,zscale=${out}`
    );
  }
  return '';
}

/** Extrae FRAMES fotogramas repartidos por todo el vídeo aplicando `filter`. */
async function extract(video, info, set, filter) {
  const dir = join(OUT_DIR, set);
  mkdirSync(dir, { recursive: true });
  const fps = (FRAMES / info.duration).toFixed(5);
  // Primero se reduce y luego se convierte el color: mucho más rápido en 4K.
  const filters = [`fps=${fps}`, filter, toSdr(info.transfer)].filter(Boolean).join(',');
  execFileSync(
    'ffmpeg',
    [
      '-v', 'error', '-y',
      '-i', video,
      '-an',
      '-vf', filters,
      '-frames:v', String(FRAMES),
      '-c:v', 'libwebp',
      '-quality', String(QUALITY),
      '-compression_level', '6',
      '-f', 'image2',
      join(dir, '%04d.webp'),
    ],
    { stdio: ['ignore', 'inherit', 'inherit'] },
  );
  const files = readdirSync(dir).filter((f) => f.endsWith('.webp')).sort();
  if (!files.length) throw new Error(`ffmpeg no generó fotogramas para ${set}`);
  const meta = await sharp(join(dir, files[0])).metadata();
  return { path: `/recorrido/${set}/`, count: files.length, width: meta.width, height: meta.height };
}

rmSync(OUT_DIR, { recursive: true, force: true });

if (process.argv.includes('--clean')) {
  writeFileSync(MANIFEST, '{}\n');
  console.log('Fotogramas eliminados: la web vuelve a usar las fotos.');
  process.exit(0);
}

const given = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
if (given && !existsSync(given)) {
  console.error(`No existe ${given}`);
  process.exit(1);
}
const main = given ?? findVideo('recorrido');
const vertical = given ? null : findVideo('recorrido-vertical');
if (!main) {
  writeFileSync(MANIFEST, '{}\n');
  console.error(
    `No hay vídeo. Deja el recorrido en ${SRC_DIR}/recorrido.mp4 ` +
      '(y, si quieres, uno vertical en recorrido-vertical.mp4) y vuelve a lanzar el comando.',
  );
  process.exit(1);
}

// force_original_aspect_ratio mantiene la proporción; "trunc" asegura
// dimensiones pares.
const wideFilter =
  `scale=${WIDE_SIZE}:${WIDE_SIZE}:force_original_aspect_ratio=decrease:flags=lanczos,` +
  'scale=trunc(iw/2)*2:trunc(ih/2)*2';
const tallFilter =
  `scale=${TALL.width}:${TALL.height}:force_original_aspect_ratio=increase:flags=lanczos,` +
  `crop=${TALL.width}:${TALL.height}`;

const mainInfo = probe(main);
if (mainInfo.transfer === 'arib-std-b67' || mainInfo.transfer === 'smpte2084') {
  console.log('Vídeo HDR: se convierte a color estándar.');
}

let wide;
let tall;
if (mainInfo.portrait) {
  console.log(`Extrayendo ${FRAMES} fotogramas de ${main} (vertical, vale para todas las pantallas)…`);
  tall = await extract(main, mainInfo, 'tall', tallFilter);
  wide = tall;
} else {
  console.log(`Extrayendo ${FRAMES} fotogramas de ${main}…`);
  wide = await extract(main, mainInfo, 'wide', wideFilter);
  console.log(
    vertical
      ? `Extrayendo ${FRAMES} fotogramas de ${vertical}…`
      : 'Sin vídeo vertical: se recorta el centro del horizontal para móvil…',
  );
  tall = await extract(vertical ?? main, vertical ? probe(vertical) : mainInfo, 'tall', tallFilter);
}

writeFileSync(MANIFEST, JSON.stringify({ wide, tall }, null, 2) + '\n');

const dirSize = (set) =>
  execFileSync('du', ['-sh', join(OUT_DIR, set.path.replace('/recorrido/', ''))], {
    encoding: 'utf8',
  }).split('\t')[0];
const describe = (set) =>
  `${set.count} fotogramas de ${set.width}×${set.height} (${dirSize(set)})`;
console.log(
  wide === tall
    ? `Listo.\n  ${describe(tall)}`
    : `Listo.\n  wide: ${describe(wide)}\n  tall: ${describe(tall)}`,
);

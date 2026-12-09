/**
 * Convierte el vídeo del recorrido en la secuencia de fotogramas que la web
 * recorre con el scroll.
 *
 *   Entrada   el montaje de src/config/tour.ts (los `clips` de cada escena), o bien
 *             src/assets/local/recorrido.(mp4|mov|m4v|webm)            horizontal
 *             src/assets/local/recorrido-vertical.(mp4|mov|m4v|webm)   opcional, para móvil
 *   Salida    public/recorrido/wide/0001.webp …   pantallas horizontales
 *             public/recorrido/tall/0001.webp …   pantallas verticales
 *             src/config/recorrido.json           índice que lee la web
 *
 * Con montaje, cada escena recibe la parte del recorrido que dura su texto en
 * pantalla y sus trozos se reparten ese hueco; los trozos se unen con un
 * fundido. Un trozo puede ser una foto, que se anima con un zoom lento. La
 * orientación la marca el primer vídeo.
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
 *      npm run frames -- ruta/al/video.mov  usa ese vídeo entero, sin montaje
 *      npm run frames -- --clean            borra los fotogramas y vuelve a las fotos
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { scenes } from '../src/config/tour.ts';
import { sceneSpans } from '../src/scripts/timing.ts';

/** Fotogramas por secuencia: más = más fluido y más peso. */
const FRAMES = 256;
/** Lado largo de los fotogramas horizontales, en px. */
const WIDE_SIZE = 1440;
/** Tamaño de los fotogramas verticales (9:16), en px. */
const TALL = { width: 720, height: 1280 };
/** Calidad WebP (0-100). */
const QUALITY = 70;
/** Fotogramas que dura el fundido entre dos trozos del montaje. */
const XFADE = 6;
/** Ritmo interno con el que ffmpeg encadena los trozos; no afecta al resultado. */
const RATE = 25;
/** Cuánto se acerca una foto del montaje si no indica `zoom` (0.3 = un 30 %). */
const IMAGE_ZOOM = 0.3;
/** La foto se amplía antes de animarla para que el zoom no tiemble. */
const OVERSAMPLE = 3;

const SRC_DIR = 'src/assets/local';
const OUT_DIR = 'public/recorrido';
const MANIFEST = 'src/config/recorrido.json';
const EXTENSIONS = ['mp4', 'mov', 'm4v', 'webm'];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'avif'];

function findVideo(name, extensions = EXTENSIONS) {
  for (const ext of extensions) {
    for (const candidate of [`${name}.${ext}`, `${name}.${ext.toUpperCase()}`]) {
      const path = join(SRC_DIR, candidate);
      if (existsSync(path)) return path;
    }
  }
  return null;
}

/** Duración, orientación y tipo de color del vídeo. */
const probed = new Map();
function probe(path) {
  if (!probed.has(path)) probed.set(path, readInfo(path));
  return probed.get(path);
}

function readInfo(path) {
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

/** Un vídeo entero como único trozo. */
const whole = (path) => [{ path, from: 0, to: probe(path).duration, frames: FRAMES }];

/**
 * El montaje de tour.ts como lista de trozos con sus fotogramas, o null si
 * ninguna escena tiene `clips`.
 */
function montage() {
  if (!scenes.some((scene) => scene.clips?.length)) return null;
  const spans = sceneSpans(scenes.length);
  const clips = [];
  scenes.forEach((scene, i) => {
    const parts = [];
    for (const clip of scene.clips ?? []) {
      if ('image' in clip) {
        const image = findVideo(clip.image, IMAGE_EXTENSIONS);
        if (image) {
          const { focus = [0.5, 0.5], zoom = IMAGE_ZOOM, whole = false, seconds } = clip;
          parts.push({ image, focus, zoom, whole, seconds });
        }
        else console.warn(`Falta la foto ${clip.image} en ${SRC_DIR}: se salta ese trozo.`);
      } else {
        const path = join(SRC_DIR, clip.video);
        if (!existsSync(path)) throw new Error(`No existe ${path}`);
        parts.push({ path, from: clip.from, to: clip.to, seconds: clip.to - clip.from });
      }
    }
    if (!parts.length) throw new Error(`A la escena "${scene.title}" le faltan los clips`);
    if (parts.some((part) => !(part.seconds > 0))) throw new Error(`Trozo vacío en "${scene.title}"`);
    const length = parts.reduce((sum, part) => sum + part.seconds, 0);
    // Posición dentro del recorrido completo (0-1) de un punto de la escena.
    const at = (done) => spans[i][0] + (spans[i][1] - spans[i][0]) * (done / length);
    let done = 0;
    for (const part of parts) {
      const first = Math.round(at(done) * FRAMES);
      done += part.seconds;
      clips.push({ ...part, frames: Math.round(at(done) * FRAMES) - first });
    }
  });
  return clips;
}

/**
 * Deja la foto de un trozo lista para animar, con la proporción de `size`.
 * sharp la endereza (los móviles la guardan girada) y, según `whole`:
 * - la recorta hasta llenar el fotograma, o
 * - la muestra entera sobre una copia desenfocada y oscurecida de sí misma,
 *   con los bordes difuminados para que no se note la junta.
 */
async function prepareStill(clip, size, out) {
  const width = size.width * OVERSAMPLE;
  const height = size.height * OVERSAMPLE;
  const cover = () => sharp(clip.image).rotate().resize(width, height, { fit: 'cover' });
  if (!clip.whole) {
    await cover().png().toFile(out);
    return;
  }
  // El fondo se desenfoca en pequeño y se amplía: mismo resultado, mucho más rápido.
  const backdrop = await sharp(clip.image)
    .rotate()
    .resize(Math.round(width / 12), Math.round(height / 12), { fit: 'cover' })
    .blur(10)
    .modulate({ brightness: 0.4 })
    .toBuffer();
  const photo = await sharp(clip.image)
    .rotate()
    .resize(width, height, { fit: 'inside' })
    .ensureAlpha()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = photo.info;
  // Solo se difuminan los bordes que no tocan el del fotograma.
  const stops = '<stop offset="0" stop-opacity="0"/><stop offset="0.07"/><stop offset="0.93"/><stop offset="1" stop-opacity="0"/>';
  const axis = h < height ? 'x2="0" y2="1"' : 'x2="1" y2="0"';
  const fade =
    w < width || h < height
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><linearGradient id="g" x1="0" y1="0" ${axis}>${stops}</linearGradient><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`
      : null;
  const feathered = fade
    ? await sharp(photo.data).composite([{ input: Buffer.from(fade), blend: 'dest-in' }]).toBuffer()
    : photo.data;
  await sharp(backdrop)
    .resize(width, height, { fit: 'fill' })
    .composite([{ input: feathered, gravity: 'centre' }])
    .png()
    .toFile(out);
}

/**
 * Extrae los fotogramas de `clips`, encadenados con fundidos, aplicando
 * `filter` a los vídeos. Las fotos se animan al tamaño `size`.
 */
async function extract(clips, set, filter, size) {
  const dir = join(OUT_DIR, set);
  mkdirSync(dir, { recursive: true });
  const temp = mkdtempSync(join(tmpdir(), 'recorrido-'));
  // Cada fundido solapa XFADE fotogramas: se reparten entre los dos trozos
  // para que el corte caiga donde toca y el total siga siendo FRAMES.
  const lengths = clips.map(
    (clip, i) =>
      clip.frames +
      (i > 0 ? Math.floor(XFADE / 2) : 0) +
      (i < clips.length - 1 ? Math.ceil(XFADE / 2) : 0),
  );
  const inputs = [];
  const graph = [];
  const tail = 'setpts=PTS-STARTPTS,settb=AVTB,setsar=1,format=yuv420p';
  for (const [i, clip] of clips.entries()) {
    const n = lengths[i];
    if (clip.image) {
      // Foto: sharp la prepara con la proporción final; ffmpeg le da el zoom
      // lento hacia `focus`.
      const still = join(temp, `${i}.png`);
      await prepareStill(clip, size, still);
      const [fx, fy] = clip.focus;
      inputs.push('-i', still);
      graph.push(
        `[${i}:v]zoompan=z='1+${clip.zoom}*on/${Math.max(1, n - 1)}'` +
          `:x='(iw-iw/zoom)*${fx}':y='(ih-ih/zoom)*${fy}'` +
          `:d=${n}:s=${size.width}x${size.height}:fps=${RATE},trim=end_frame=${n},${tail}[v${i}]`,
      );
      continue;
    }
    const duration = clip.to - clip.from;
    inputs.push('-ss', String(clip.from), '-t', String(duration), '-i', clip.path);
    graph.push(
      [
        // El trozo se estira o encoge hasta durar exactamente n fotogramas.
        `[${i}:v]setpts=(PTS-STARTPTS)*${(n / RATE / duration).toFixed(6)}`,
        `fps=${RATE}`,
        // Primero se reduce y luego se convierte el color: mucho más rápido en 4K.
        filter,
        toSdr(probe(clip.path).transfer),
        `tpad=stop_mode=clone:stop=${n}`,
        `trim=end_frame=${n}`,
        tail,
      ]
        .filter(Boolean)
        .join(',') + `[v${i}]`,
    );
  }
  let last = 'v0';
  let length = lengths[0];
  for (let i = 1; i < clips.length; i++) {
    const fade = (XFADE / RATE).toFixed(3);
    const offset = ((length - XFADE) / RATE).toFixed(3);
    graph.push(`[${last}][v${i}]xfade=transition=fade:duration=${fade}:offset=${offset}[x${i}]`);
    last = `x${i}`;
    length += lengths[i] - XFADE;
  }
  execFileSync(
    'ffmpeg',
    [
      '-v', 'error', '-y',
      ...inputs,
      '-an',
      '-filter_complex', graph.join(';'),
      '-map', `[${last}]`,
      '-fps_mode', 'passthrough',
      '-c:v', 'libwebp',
      '-quality', String(QUALITY),
      '-compression_level', '6',
      '-f', 'image2',
      join(dir, '%04d.webp'),
    ],
    { stdio: ['ignore', 'inherit', 'inherit'] },
  );
  rmSync(temp, { recursive: true, force: true });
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
const edit = given ? null : montage();
const main = given ?? (edit ? null : findVideo('recorrido'));
const vertical = given || edit ? null : findVideo('recorrido-vertical');
if (!edit && !main) {
  writeFileSync(MANIFEST, '{}\n');
  console.error(
    `No hay vídeo. Deja el recorrido en ${SRC_DIR}/recorrido.mp4 ` +
      '(y, si quieres, uno vertical en recorrido-vertical.mp4) o indica el montaje en ' +
      'src/config/tour.ts, y vuelve a lanzar el comando.',
  );
  process.exit(1);
}

const clips = edit ?? whole(main);
const source = edit ? `el montaje (${clips.length} trozos)` : main;
const hdr = (transfer) => transfer === 'arib-std-b67' || transfer === 'smpte2084';
const videos = clips.filter((clip) => clip.path);
if (videos.some((clip) => hdr(probe(clip.path).transfer))) {
  console.log('Vídeo HDR: se convierte a color estándar.');
}
const WIDE = { width: WIDE_SIZE, height: (WIDE_SIZE * 9) / 16 };

// force_original_aspect_ratio mantiene la proporción; "trunc" asegura
// dimensiones pares. Un montaje puede mezclar tomas: se recortan todas a 16:9.
const wideFilter = edit
  ? `scale=${WIDE.width}:${WIDE.height}:force_original_aspect_ratio=increase:flags=lanczos,` +
    `crop=${WIDE.width}:${WIDE.height}`
  : `scale=${WIDE_SIZE}:${WIDE_SIZE}:force_original_aspect_ratio=decrease:flags=lanczos,` +
    'scale=trunc(iw/2)*2:trunc(ih/2)*2';
const tallFilter =
  `scale=${TALL.width}:${TALL.height}:force_original_aspect_ratio=increase:flags=lanczos,` +
  `crop=${TALL.width}:${TALL.height}`;

let wide;
let tall;
if (probe(videos[0].path).portrait) {
  console.log(`Extrayendo ${FRAMES} fotogramas de ${source} (vertical, vale para todas las pantallas)…`);
  tall = await extract(clips, 'tall', tallFilter, TALL);
  wide = tall;
} else {
  console.log(`Extrayendo ${FRAMES} fotogramas de ${source}…`);
  wide = await extract(clips, 'wide', wideFilter, WIDE);
  console.log(
    vertical
      ? `Extrayendo ${FRAMES} fotogramas de ${vertical}…`
      : 'Sin vídeo vertical: se recorta el centro del horizontal para móvil…',
  );
  tall = await extract(vertical ? whole(vertical) : clips, 'tall', tallFilter, TALL);
}

writeFileSync(MANIFEST, JSON.stringify({ wide, tall }, null, 2) + '\n');

const dirSize = (set) => {
  const dir = join(OUT_DIR, set.path.replace('/recorrido/', ''));
  const bytes = readdirSync(dir).reduce((sum, file) => sum + statSync(join(dir, file)).size, 0);
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};
const describe = (set) =>
  `${set.count} fotogramas de ${set.width}×${set.height} (${dirSize(set)})`;
console.log(
  wide === tall
    ? `Listo.\n  ${describe(tall)}`
    : `Listo.\n  wide: ${describe(wide)}\n  tall: ${describe(tall)}`,
);

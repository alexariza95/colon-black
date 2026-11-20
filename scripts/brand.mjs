/**
 * Genera los recursos de marca a partir del logo original (JPG sobre negro):
 *
 *   src/assets/logo.png          logo recortado y con fondo transparente
 *   public/favicon.png           la bola 8 en llamas
 *   public/apple-touch-icon.png
 *   public/og.jpg                imagen para compartir en redes (1200×630)
 *
 * Uso: npm run brand   (solo hace falta si cambia el logo original)
 */
import sharp from 'sharp';

const SRC = 'src/assets/logo-colon-black.jpg';

// Geometría medida sobre el original de 2000×1688 px.
const BOX = { left: 562, top: 571, width: 856, height: 567 }; // contenido + margen
const BALL = { x: 984, y: 733, r: 57 }; // bola 8 (sin las llamas)
const EMBLEM = { left: 852, top: 578, width: 264, height: 264 }; // bola + llamas

const meta = await sharp(SRC).metadata();
if (meta.width !== 2000 || meta.height !== 1688) {
  throw new Error(
    `El logo mide ${meta.width}×${meta.height} y las coordenadas de este script son para 2000×1688. ` +
      'Hay que volver a medirlas.',
  );
}

// --- Logo con transparencia -------------------------------------------------
// El original no trae canal alfa: lo deducimos del brillo (negro = transparente)
// y "despremultiplicamos" el color para que los bordes no queden oscurecidos.
// El cuerpo de la bola es negro pero debe seguir siendo opaco.
{
  const { data, info } = await sharp(SRC).extract(BOX).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  const bx = BALL.x - BOX.left;
  const by = BALL.y - BOX.top;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      const o = (y * info.width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = Math.max(r, g, b) / 255;
      // Pequeña curva para limpiar el ruido de compresión del fondo.
      let a = Math.min(1, Math.max(0, (lum - 0.03) / 0.45));
      const inBall = Math.min(1, Math.max(0, BALL.r - Math.hypot(x - bx, y - by)) / 1.5);
      a = Math.max(a, inBall);
      const k = a > 0 ? Math.max(a, lum) : 1;
      out[o] = Math.min(255, r / k);
      out[o + 1] = Math.min(255, g / k);
      out[o + 2] = Math.min(255, b / k);
      out[o + 3] = Math.round(a * 255);
    }
  }
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile('src/assets/logo.png');
}

// --- Iconos -----------------------------------------------------------------
// Recorte cuadrado de la bola con las llamas, fundido a negro en círculo para
// que no asomen los arcos ni las letras del resto del logo.
for (const [file, size] of [
  ['public/favicon.png', 96],
  ['public/apple-touch-icon.png', 180],
]) {
  const vignette = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
      <defs><radialGradient id="g">
        <stop offset="0.86" stop-color="#000" stop-opacity="0"/>
        <stop offset="0.97" stop-color="#000" stop-opacity="1"/>
      </radialGradient></defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
    </svg>`,
  );
  await sharp(SRC)
    .extract(EMBLEM)
    .resize(size, size)
    .composite([{ input: vignette }])
    .png()
    .toFile(file);
}

// --- Imagen para redes ------------------------------------------------------
{
  const logo = await sharp(SRC).extract(BOX).resize({ height: 500 }).toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#000' } })
    .composite([{ input: logo, gravity: 'centre' }])
    .jpeg({ quality: 88 })
    .toFile('public/og.jpg');
}

console.log('Recursos de marca generados.');
console.log('Bola dentro de logo.png (fracciones):', {
  x: +((BALL.x - BOX.left) / BOX.width).toFixed(4),
  y: +((BALL.y - BOX.top) / BOX.height).toFixed(4),
  r: +(BALL.r / BOX.width).toFixed(4),
});

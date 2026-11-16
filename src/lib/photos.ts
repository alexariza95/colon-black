import type { ImageMetadata } from 'astro';

const modules = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/local/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}',
  { eager: true },
);

const photos = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(modules)) {
  const file = path.split('/').pop() ?? '';
  photos.set(file.replace(/\.[^.]+$/, '').toLowerCase(), mod.default);
}

/** Devuelve la foto `src/assets/local/<name>.*` o `undefined` si aún no se ha subido. */
export function getPhoto(name: string): ImageMetadata | undefined {
  return photos.get(name.toLowerCase());
}

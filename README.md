# colon-black

Landing de **Colón Black**, bar de ocio en Plaza de Colón, 13 (Córdoba).
Sitio estático hecho con [Astro](https://astro.build), animado con GSAP ScrollTrigger y Lenis.

## Desarrollo

Requiere Node.js ≥ 22.23 (en esta máquina, Node 24 LTS).

```sh
npm install
npx astro dev --background   # http://localhost:4321  (parar: npx astro dev stop)
npm run check                # tipos
npm run build                # genera dist/
npm run brand                # regenera logo, iconos e imagen para redes
npm run frames               # convierte el vídeo del recorrido en fotogramas
npm run preview              # sirve dist/
```

## Cómo está montado

| Ruta | Qué es |
| --- | --- |
| `src/config/site.ts` | Datos del negocio: nombre, dirección, horario, contacto. |
| `src/config/tour.ts` | Escenas del recorrido (foto, título, texto, transición) y el texto de presentación. |
| `src/assets/logo-colon-black.jpg` | Logo original. `npm run brand` saca de él `logo.png` (transparente), los iconos y la imagen para redes. |
| `src/assets/local/` | Fotos y vídeo del local. |
| `src/components/Experience.astro` | Portada + recorrido con scroll. |
| `src/scripts/experience.ts` | Línea de tiempo de la animación. |
| `src/scripts/sequence.ts` | Reproductor del vídeo ligado al scroll. |
| `src/scripts/timing.ts` | Duraciones de cada tramo de la animación. |
| `src/styles/global.css` | Colores (sacados del logo) y tipografías, como variables CSS. |

La portada muestra el logo; al hacer scroll se entra al local por la bola 8 y
a partir de ahí se recorre, con vídeo si lo hay o con fotos si no. Sin
JavaScript o con "reducir movimiento" activado, la misma página se muestra como
una portada seguida de las imágenes con su texto.

## Recorrido en vídeo

Deja el vídeo en `src/assets/local/recorrido.mp4` (también vale `.mov`, `.m4v`
o `.webm`) y lanza:

```sh
npm run frames            # necesita ffmpeg
```

El comando lo convierte en 256 fotogramas WebP dentro de `public/recorrido/` y
actualiza `src/config/recorrido.json`, que es lo que activa el modo vídeo. Los
títulos y textos de `tour.ts` se reparten a lo largo del recorrido.

- Montaje: si las escenas de `src/config/tour.ts` tienen `clips` (archivo de
  `src/assets/local/` y segundos de inicio y fin), el recorrido se monta con
  esos trozos en vez de con `recorrido.mp4`. Cada escena ocupa justo el scroll
  que dura su texto y los trozos se unen con un fundido. Ahora mismo se usan
  `colonblack_recorrido_profundidad_v5.mp4` (la toma continua de la puerta al
  karaoke; su final, de vuelta entre las mesas de billar, no se usa) y
  `colonblack_barra_v1.mp4`; para cambiar un corte, edita los segundos y vuelve a lanzar
  `npm run frames`.
- Un trozo del montaje puede ser una foto (`image`), que se anima con un zoom
  lento. El recorrido abre con `src/assets/local/portada.jpg`: es lo primero
  que se ve por la bola 8. Si falta, arranca directamente con el vídeo.
- Con un vídeo horizontal se generan dos versiones: la horizontal y un recorte
  del centro para móvil. Si además hay una toma vertical, déjala como
  `recorrido-vertical.mp4` y se usará esa en móvil.
- Con un único vídeo vertical se usa para todo: en móvil llena la pantalla y en
  escritorio se ve entero, centrado sobre un fondo desenfocado.
- `npm run frames -- ruta/al/video.mov` usa cualquier otro archivo, entero y
  sin montaje.
- Los vídeos HDR (los del iPhone por defecto) se convierten solos a color
  estándar.
- Cómo grabarlo: una sola toma continua de la puerta al fondo, lenta y
  estabilizada, de 10–20 s, a 1080p o más, sin rótulos ni logo encima.
- Los vídeos originales no se suben a git (`.gitignore`); los fotogramas sí.
- `npm run frames -- --clean` borra los fotogramas y vuelve al modo fotos.
- Número de fotogramas, tamaño y calidad se ajustan al principio de
  `scripts/frames.mjs`.

## Fotos

Deja las fotos en `src/assets/local/` con el nombre que indique cada escena en
`src/config/tour.ts` (da igual la extensión: jpg, png, webp o avif):

```
src/assets/local/portada.jpg
src/assets/local/02-barra.jpg
src/assets/local/03-sala.jpg
src/assets/local/04-billar.jpg
src/assets/local/05-juegos.jpg
src/assets/local/06-karaoke.jpg
```

Sin vídeo, cada foto se abre sobre la anterior al hacer scroll. Con vídeo, las
fotos solo se usan en la versión sin animación (y si faltan, se usa un
fotograma del vídeo). Mientras no haya ni foto ni vídeo se pinta un marcador de
posición. Para añadir, quitar o reordenar escenas basta con editar la lista de
`tour.ts`; la longitud del scroll se ajusta sola.

Mejor fotos horizontales de al menos 2400 px de ancho: Astro genera las
versiones AVIF/WebP y los tamaños para móvil automáticamente.

## Pendiente

- Vídeo y/o fotos del local.
- Instagram y correo en `src/config/site.ts`.
- Revisar los textos provisionales de `src/config/tour.ts`.
- Dominio definitivo en `astro.config.mjs` (`site`).

## Despliegue

Ver [deploy/README.md](deploy/README.md): la web se sirve desde el VPS, detrás
del proxy de Zovy Rewards, y se sube sola en cada push a `main`.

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
npm run preview              # sirve dist/
```

## Cómo está montado

| Ruta | Qué es |
| --- | --- |
| `src/config/site.ts` | Datos del negocio: nombre, dirección, horario, contacto. |
| `src/config/tour.ts` | Escenas del recorrido (foto, título, texto, transición) y el texto de presentación. |
| `src/assets/local/` | Fotos del local. |
| `src/components/Experience.astro` | Portada + recorrido con scroll. |
| `src/scripts/experience.ts` | Línea de tiempo de la animación. |
| `src/scripts/mask.ts` | Rótulo recortado por el que se "entra" al local. |
| `src/scripts/timing.ts` | Duraciones de cada tramo de la animación. |
| `src/styles/global.css` | Colores y tipografías (variables CSS). |

Al hacer scroll, la cámara entra a través de las letras del rótulo hasta la
primera foto y, a partir de ahí, cada escena se abre sobre la anterior. Sin
JavaScript o con "reducir movimiento" activado, la misma página se muestra como
una portada seguida de las fotos con su texto.

## Añadir las fotos

Deja las fotos en `src/assets/local/` con el nombre que indique cada escena en
`src/config/tour.ts` (da igual la extensión: jpg, png, webp o avif):

```
src/assets/local/01-fachada.jpg
src/assets/local/02-barra.jpg
src/assets/local/03-sala.jpg
src/assets/local/04-noche.jpg
```

Mientras una foto no exista se pinta un marcador de posición. Para añadir,
quitar o reordenar escenas basta con editar la lista de `tour.ts`; la longitud
del scroll se ajusta sola.

Mejor fotos horizontales de al menos 2400 px de ancho: Astro genera las
versiones AVIF/WebP y los tamaños para móvil automáticamente.

## Pendiente

- Fotos del local y logo (ahora el rótulo y la cabecera usan el nombre en texto).
- Horario, teléfono, Instagram y correo en `src/config/site.ts`.
- Revisar los textos provisionales de `src/config/tour.ts`.
- Dominio definitivo en `astro.config.mjs` (`site`).

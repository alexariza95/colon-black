import gsap from 'gsap';
import { site } from '../config/site';
import { sequence } from '../lib/sequence';
import { createSequencePlayer } from './sequence';
import { REVEAL, STEP, VIDEO_START, ZOOM, changeAt, totalDuration } from './timing';

/** Estado inicial y final del recorte con el que entra cada escena (modo fotos). */
const CLIPS: Record<string, [string, string]> = {
  doors: ['inset(0% 50% 0% 50%)', 'inset(0% 0% 0% 0%)'],
  window: ['inset(50% 50% 50% 50%)', 'inset(0% 0% 0% 0%)'],
  circle: ['circle(0% at 50% 50%)', 'circle(75% at 50% 50%)'],
  up: ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'],
};

const pad = (n: number) => String(n).padStart(2, '0');
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

export function initExperience() {
  const root = document.querySelector<HTMLElement>('[data-xp]');
  if (!root) return;

  const stage = root.querySelector<HTMLElement>('[data-xp-stage]')!;
  const world = root.querySelector<HTMLElement>('[data-xp-world]')!;
  const logo = root.querySelector<HTMLElement>('[data-xp-logo]');
  const glow = root.querySelector<HTMLElement>('[data-xp-glow]');
  const seqCanvas = root.querySelector<HTMLCanvasElement>('[data-xp-seq]');
  const introUi = root.querySelector<HTMLElement>('[data-xp-intro]');
  const rail = root.querySelector<HTMLElement>('[data-xp-rail]');
  const railFill = root.querySelector<HTMLElement>('[data-xp-rail-fill]');
  const counter = root.querySelector<HTMLElement>('[data-xp-counter]');
  const brand = document.querySelector<HTMLElement>('[data-brand]');

  const scenes = gsap.utils.toArray<HTMLElement>('[data-scene]', root);
  const medias = scenes.map((s) => s.querySelector<HTMLElement>('[data-scene-media]')!);
  const zooms = scenes.map((s) => s.querySelector<HTMLElement>('[data-scene-zoom]')!);
  const shades = scenes.map((s) => s.querySelector<HTMLElement>('[data-scene-shade]')!);
  const dims = scenes.map((s) => s.querySelector<HTMLElement>('[data-scene-dim]')!);
  const captions = scenes.map((s) =>
    gsap.utils.toArray<HTMLElement>('[data-scene-caption] > *', s),
  );
  const n = scenes.length;
  if (!n) return;

  // --- Portal: se entra al local por la bola 8 del logo ---------------------
  // El logo crece alrededor de la bola y, a la vez, el interior del local se
  // asoma por un círculo centrado en ella que acaba llenando la pantalla.
  const state = { zoom: 0 };
  const ball = site.logoBall;
  let cx = 0;
  let cy = 0;
  let radius = 0;
  let maxScale = 1;

  function measure() {
    if (!logo) return;
    // offset*: medidas de maquetación, no afectadas por la escala del propio logo.
    cx = logo.offsetLeft + ball.x * logo.offsetWidth;
    cy = logo.offsetTop + ball.y * logo.offsetHeight;
    radius = ball.r * logo.offsetWidth;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const farthest = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
    maxScale = (farthest * 1.08) / Math.max(radius, 1);
    logo.style.transformOrigin = `${ball.x * 100}% ${ball.y * 100}%`;
  }

  function render() {
    const p = state.zoom;
    if (!logo || p >= 0.999) {
      world.style.clipPath = 'none';
      if (logo) logo.style.visibility = 'hidden';
      return;
    }
    // Escala exponencial: el zoom se percibe a velocidad constante.
    const scale = Math.pow(maxScale, p);
    // La bola se "abre" durante el primer tramo; después el círculo crece con ella.
    const open = smooth(clamp01(p / 0.22));
    world.style.clipPath = `circle(${(radius * scale * open).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;

    const opacity = 1 - clamp01((p - 0.4) / 0.3);
    logo.style.visibility = opacity > 0 ? 'visible' : 'hidden';
    logo.style.opacity = String(opacity);
    logo.style.transform = `scale(${scale.toFixed(4)})`;
    if (glow) glow.style.opacity = String(1 - clamp01(p / 0.3));
  }

  measure();
  render();
  new ResizeObserver(() => {
    measure();
    render();
  }).observe(stage);
  // El logo puede terminar de maquetarse al cargar la imagen.
  logo?.addEventListener('load', () => {
    measure();
    render();
  });

  // --- Recorrido en vídeo (si se han generado los fotogramas) ----------------
  const player =
    seqCanvas && sequence
      ? createSequencePlayer(
          seqCanvas,
          sequence,
          root.querySelector<HTMLCanvasElement>('[data-xp-seq-bg]'),
        )
      : null;

  // --- Línea de tiempo ligada al scroll -------------------------------------
  const total = totalDuration(n);
  const captionIn = { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.06, ease: 'power2.out' };

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
    },
  });

  // 1. Entramos al local.
  tl.to(state, { zoom: 1, duration: ZOOM, ease: 'power1.in', onUpdate: render }, 0).fromTo(
    captions[0],
    { autoAlpha: 0, y: 36 },
    captionIn,
    ZOOM - 0.1,
  );
  if (introUi) tl.to(introUi, { autoAlpha: 0, y: -20, duration: 0.2 }, 0);
  if (brand) tl.fromTo(brand, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, ZOOM - 0.2);
  if (rail) tl.fromTo(rail, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, ZOOM - 0.2);
  if (railFill) {
    tl.fromTo(railFill, { scaleY: 0 }, { scaleY: 1, duration: total - ZOOM }, ZOOM);
  }

  if (player) {
    // 2a. Vídeo: avanza de forma continua desde mitad del zoom hasta el final.
    const video = { p: 0 };
    tl.to(
      video,
      { p: 1, duration: total - VIDEO_START, onUpdate: () => player.draw(video.p) },
      VIDEO_START,
    );
  } else {
    // 2b. Fotos: la primera se acerca durante el zoom.
    tl.fromTo(zooms[0], { scale: 1.3 }, { scale: 1, duration: ZOOM }, 0)
      // El degradado que da contraste al texto no debe apagar la foto al asomarse.
      .fromTo(shades[0], { opacity: 0 }, { opacity: 1, duration: ZOOM / 2 }, ZOOM / 2);
  }

  // 3. Cambio de escena: sale un texto, entra el siguiente y, en modo fotos,
  //    la nueva imagen se abre sobre la anterior.
  for (let i = 1; i < n; i++) {
    const at = changeAt(i);

    tl.to(
      captions[i - 1],
      { autoAlpha: 0, y: -24, duration: 0.2, stagger: 0.03, ease: 'power1.in' },
      at,
    ).fromTo(captions[i], { autoAlpha: 0, y: 36 }, captionIn, at + REVEAL - 0.35);

    if (!player) {
      const [from, to] = CLIPS[scenes[i].dataset.reveal ?? ''] ?? CLIPS.doors;
      tl.fromTo(
        medias[i],
        { clipPath: from },
        { clipPath: to, duration: REVEAL, ease: 'power2.inOut' },
        at,
      )
        .fromTo(zooms[i], { scale: 1.25 }, { scale: 1, duration: REVEAL, ease: 'power2.out' }, at)
        .to(zooms[i - 1], { scale: 1.12, duration: REVEAL, ease: 'power1.in' }, at)
        .to(dims[i - 1], { opacity: 0.6, duration: REVEAL }, at)
        // La escena tapada deja de pintarse.
        .set(medias[i - 1], { visibility: 'hidden' }, at + REVEAL);
    }
  }

  // 4. Pausa final sobre la última escena.
  if (tl.duration() < total) tl.to({}, { duration: total - tl.duration() });

  if (counter) {
    let shown = -1;
    tl.eventCallback('onUpdate', () => {
      const t = tl.time() - changeAt(1) - REVEAL / 2;
      const index = t < 0 ? 0 : Math.min(n - 1, Math.floor(t / STEP) + 1);
      if (index !== shown) {
        shown = index;
        counter.textContent = pad(index + 1);
      }
    });
  }
}

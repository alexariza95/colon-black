import gsap from 'gsap';
import { createMask } from './mask';
import { HOLD, REVEAL, STEP, ZOOM, totalDuration } from './timing';

/** Estado inicial y final del recorte con el que entra cada escena. */
const CLIPS: Record<string, [string, string]> = {
  doors: ['inset(0% 50% 0% 50%)', 'inset(0% 0% 0% 0%)'],
  window: ['inset(50% 50% 50% 50%)', 'inset(0% 0% 0% 0%)'],
  circle: ['circle(0% at 50% 50%)', 'circle(75% at 50% 50%)'],
  up: ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'],
};

const pad = (n: number) => String(n).padStart(2, '0');

export function initExperience() {
  const root = document.querySelector<HTMLElement>('[data-xp]');
  if (!root) return;

  const canvas = root.querySelector<HTMLCanvasElement>('[data-xp-mask]');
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

  // --- Rótulo recortado -----------------------------------------------------
  const state = { zoom: 0, alpha: 0 };
  const words = (canvas?.dataset.words ?? '').split('|').filter(Boolean);
  const color = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#000';
  const mask = canvas ? createMask(canvas, words, color) : null;
  const render = () => mask?.draw(state.zoom, state.alpha);

  if (canvas && mask) {
    new ResizeObserver(() => {
      mask.measure();
      render();
    }).observe(canvas);

    // Esperamos a la tipografía (con tope) para que las letras no salten al cargar.
    const fontReady = document.fonts?.load
      ? Promise.race([
          document.fonts.load(mask.font(64), words.join('')),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ])
      : Promise.resolve();

    fontReady
      .catch(() => undefined)
      .then(() => {
        mask.measure();
        render();
        canvas.classList.add('is-ready');
        gsap.to(state, { alpha: 1, duration: 1.6, ease: 'power2.out', onUpdate: render });
      });
  }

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

  // 1. Entramos al local a través de las letras.
  tl.to(state, { zoom: 1, duration: ZOOM, ease: 'power1.in', onUpdate: render }, 0)
    .fromTo(zooms[0], { scale: 1.3 }, { scale: 1, duration: ZOOM }, 0)
    // El degradado que da contraste al texto no debe apagar la foto dentro de las letras.
    .fromTo(shades[0], { opacity: 0 }, { opacity: 1, duration: ZOOM / 2 }, ZOOM / 2)
    .fromTo(captions[0], { autoAlpha: 0, y: 36 }, captionIn, ZOOM - 0.25);
  if (introUi) tl.to(introUi, { autoAlpha: 0, y: -20, duration: 0.2 }, 0);
  if (brand) tl.fromTo(brand, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, ZOOM - 0.2);
  if (rail) tl.fromTo(rail, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, ZOOM - 0.2);
  if (railFill) {
    tl.fromTo(railFill, { scaleY: 0 }, { scaleY: 1, duration: total - ZOOM }, ZOOM);
  }

  // 2. Cada escena se abre sobre la anterior.
  for (let i = 1; i < n; i++) {
    const at = ZOOM + HOLD + (i - 1) * STEP;
    const [from, to] = CLIPS[scenes[i].dataset.reveal ?? ''] ?? CLIPS.doors;

    tl.to(
      captions[i - 1],
      { autoAlpha: 0, y: -24, duration: 0.2, stagger: 0.03, ease: 'power1.in' },
      at,
    )
      .fromTo(
        medias[i],
        { clipPath: from },
        { clipPath: to, duration: REVEAL, ease: 'power2.inOut' },
        at,
      )
      .fromTo(zooms[i], { scale: 1.25 }, { scale: 1, duration: REVEAL, ease: 'power2.out' }, at)
      .to(zooms[i - 1], { scale: 1.12, duration: REVEAL, ease: 'power1.in' }, at)
      .to(dims[i - 1], { opacity: 0.6, duration: REVEAL }, at)
      // La escena tapada deja de pintarse.
      .set(medias[i - 1], { visibility: 'hidden' }, at + REVEAL)
      .fromTo(captions[i], { autoAlpha: 0, y: 36 }, captionIn, at + REVEAL - 0.35);
  }

  // 3. Pausa final sobre la última escena.
  tl.to({}, { duration: total - tl.duration() });

  if (counter) {
    let shown = -1;
    tl.eventCallback('onUpdate', () => {
      const t = tl.time() - ZOOM - HOLD - REVEAL / 2;
      const index = t < 0 ? 0 : Math.min(n - 1, Math.floor(t / STEP) + 1);
      if (index !== shown) {
        shown = index;
        counter.textContent = pad(index + 1);
      }
    });
  }
}

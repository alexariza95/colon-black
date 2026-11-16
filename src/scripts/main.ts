import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initExperience } from './experience';

gsap.registerPlugin(ScrollTrigger);

// La clase la pone un script en <head> salvo que el usuario pida reducir movimiento.
const motion = document.documentElement.classList.contains('motion');

function initSmoothScroll() {
  const lenis = new Lenis({ autoRaf: false, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/** Texto que se va "encendiendo" palabra a palabra con el scroll. */
function initManifesto() {
  for (const el of gsap.utils.toArray<HTMLElement>('[data-manifesto]')) {
    gsap.fromTo(
      el.querySelectorAll('[data-word]'),
      { opacity: 0.14 },
      {
        opacity: 1,
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 55%', scrub: 0.4 },
      },
    );
  }
}

/** Aparición suave de los elementos marcados con data-reveal al entrar en pantalla. */
function initReveals() {
  gsap.set('[data-reveal]', { autoAlpha: 0, y: 32 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) =>
      gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }),
  });
}

if (motion) {
  // En móvil la barra del navegador cambia el alto al hacer scroll; no recalcular por eso.
  ScrollTrigger.config({ ignoreMobileResize: true });
  initSmoothScroll();
  initExperience();
  initManifesto();
  initReveals();
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

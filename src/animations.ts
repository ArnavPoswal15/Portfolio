import { bindNavChromeToLenis } from './interactions';
import {
  afterPageReveal,
  initScrollRestore,
  shouldSkipHomeIntro,
  WORK_NAV_OFFSET,
  yForScrollAnchor,
} from './scroll-restore';

async function mountSmoothScroll(pageRevealDone: boolean): Promise<void> {
  const { default: Lenis } = await import('lenis');

  const lenis = new Lenis({
    duration: 1.12,
    lerp: 0.085,
    wheelMultiplier: 0.92,
    touchMultiplier: 1.05,
  });
  bindNavChromeToLenis(lenis);

  const raf = (time: number): void => {
    lenis.raf(time);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);

  initScrollRestore(
    (el, options) => {
      const target =
        options?.targetY ??
        el.getBoundingClientRect().top + window.scrollY - WORK_NAV_OFFSET;
      lenis.scrollTo(target, {
        immediate: options?.immediate ?? false,
        duration: options?.duration,
        easing: options?.easing,
        onComplete: options?.onDone,
        force: options?.targetY !== undefined,
      });
    },
    { pageRevealDone },
  );

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href) return;
      const target = document.querySelector(href);
      if (target instanceof HTMLElement) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -WORK_NAV_OFFSET });
      }
    });
  });
}

/** Smooth scroll and scroll restore. The hero intro is CSS only (see hero.css). */
export function initAnimations(): void {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce) {
    initScrollRestore((el, options) => {
      window.scrollTo(0, options?.targetY ?? yForScrollAnchor(el));
      options?.onDone?.();
    });
    return;
  }

  if (shouldSkipHomeIntro()) {
    afterPageReveal(() => {
      void mountSmoothScroll(true);
    });
    return;
  }

  void mountSmoothScroll(false);
}

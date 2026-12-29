type ScrollSample = { y: number; velocity: number };

let navChromeBound = false;

function prefersReducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getNav(): HTMLElement | null {
  const nav = document.querySelector('nav[aria-label="Primary"]');
  return nav instanceof HTMLElement ? nav : null;
}

function updateNavChrome(nav: HTMLElement, sample: ScrollSample): void {
  if (sample.y > 120 && sample.velocity > 0.12) {
    nav.classList.add('nav--hidden');
  }
  if (sample.velocity < -0.06 || sample.y < 72) {
    nav.classList.remove('nav--hidden');
  }
}

function bindNavChrome(onSample: (cb: (s: ScrollSample) => void) => void): void {
  if (navChromeBound || prefersReducedMotion()) return;
  const nav = getNav();
  if (!nav) return;
  navChromeBound = true;

  onSample((sample) => updateNavChrome(nav, sample));
}

export function bindNavChromeToWindow(): void {
  bindNavChrome((emit) => {
    let lastY = window.scrollY;
    let lastT = performance.now();
    const tick = (): void => {
      const y = window.scrollY;
      const t = performance.now();
      const dt = Math.max(16, t - lastT);
      const velocity = (y - lastY) / dt;
      emit({ y, velocity });
      lastY = y;
      lastT = t;
    };
    window.addEventListener('scroll', tick, { passive: true });
    tick();
  });
}

export function bindNavChromeToLenis(
  lenis: {
    on: (
      event: 'scroll',
      cb: (data: { scroll: number; velocity: number }) => void,
    ) => void;
  },
): void {
  bindNavChrome((emit) => {
    lenis.on('scroll', ({ scroll, velocity }) => {
      emit({ y: scroll, velocity });
    });
  });
}

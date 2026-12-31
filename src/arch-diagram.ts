/**
 * Architecture diagrams: a one-shot draw-in once per page load, then dots that keep
 * travelling along the `data-flow` connectors until paused.
 * A reload plays the draw-in again. Does not use sessionStorage.
 * No-op when the page has no figure.arch or the user prefers reduced motion.
 */
const REVEAL_FALLBACK_MS = 1500;
const VISIBLE_RATIO = 0.35;

/** Copies each `data-flow` connector as a dotted line and adds the pause button. */
function addFlow(fig: HTMLElement): void {
  const edges = fig.querySelectorAll<SVGPathElement>('path[data-flow]');
  if (!edges.length) return;

  edges.forEach((edge) => {
    // A bare path: without pathLength, dot spacing and speed are the same on every line.
    const dots = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    dots.setAttribute('class', 'arch-flow');
    dots.setAttribute('d', edge.getAttribute('d') ?? '');
    edge.after(dots);
  });

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'arch-toggle';
  toggle.setAttribute('aria-label', 'Pause the diagram');
  toggle.addEventListener('click', () => {
    const paused = fig.classList.toggle('is-paused');
    toggle.setAttribute('aria-label', paused ? 'Play the diagram' : 'Pause the diagram');
  });
  fig.append(toggle);
}

export function initArchDiagrams(): void {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const figs = [...document.querySelectorAll<HTMLElement>('figure.arch')];
    if (!figs.length) return;

    figs.forEach(addFlow);

    // Fallback if generated HTML predates the inline arm script (see render-sections.mjs).
    figs.forEach((fig) => {
      if (!fig.classList.contains('arch-armed')) fig.classList.add('arch-armed');
    });

    let started = false;
    let fallback = 0;

    const markIn = (fig: HTMLElement) => {
      // Two frames so the armed (hidden) state is painted before the draw-in.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fig.classList.add('is-in');
        });
      });
    };

    const start = () => {
      if (started) return;
      started = true;
      window.clearTimeout(fallback);

      if (!('IntersectionObserver' in window)) {
        figs.forEach(markIn);
        return;
      }

      const pending = new Set<Element>(figs);
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.intersectionRatio < VISIBLE_RATIO) continue;
            markIn(entry.target as HTMLElement);
            io.unobserve(entry.target);
            pending.delete(entry.target);
          }
          if (pending.size === 0) io.disconnect();
        },
        { threshold: VISIBLE_RATIO },
      );
      figs.forEach((fig) => io.observe(fig));
    };

    // If the reveal hook never fires, still show the diagram.
    fallback = window.setTimeout(start, REVEAL_FALLBACK_MS);

    const hook = window.__portfolioOnPageReveal;
    if (typeof hook === 'function') {
      hook(() => {
        window.clearTimeout(fallback);
        start();
      });
    } else {
      window.clearTimeout(fallback);
      start();
    }
  } catch {
    document.querySelectorAll('figure.arch').forEach((fig) => {
      fig.classList.remove('arch-armed');
    });
  }
}

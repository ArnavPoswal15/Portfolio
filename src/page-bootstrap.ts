import {
  SCROLL_TARGET_KEY,
  WORK_SCROLL_Y_KEY,
  yForScrollAnchor,
  yForWorkTitle,
} from './scroll-restore';
import { applyTheme } from './theme';

applyTheme();

(function bootstrapPage() {
  const queue: Array<() => void> = [];
  let revealDone = false;

  function flushRevealQueue() {
    if (revealDone) return;
    revealDone = true;
    queue.splice(0).forEach((fn) => {
      fn();
    });
  }

  window.__portfolioOnPageReveal = (fn: () => void) => {
    if (revealDone) fn();
    else queue.push(fn);
  };

  if ('onpagereveal' in window) {
    window.addEventListener(
      'pagereveal',
      (e: PageRevealEvent) => {
        flushRevealQueue();
        const vt = e.viewTransition;
        if (vt?.finished) void vt.finished.catch(() => {});
      },
      { once: true },
    );
  } else {
    flushRevealQueue();
  }

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  if (sessionStorage.getItem(SCROLL_TARGET_KEY) === 'work') {
    document.documentElement.classList.add('land-on-work');
    const savedY = sessionStorage.getItem(WORK_SCROLL_Y_KEY);
    if (savedY !== null) {
      const y = parseInt(savedY, 10);
      if (!Number.isNaN(y)) window.scrollTo(0, Math.max(0, y));
    }
  } else if (location.hash === '#work') {
    function scrollWork() {
      const w = document.getElementById('work');
      if (!w) return;
      window.scrollTo(0, yForScrollAnchor(w));
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', scrollWork, { once: true });
    } else {
      scrollWork();
    }
  }

  /** Returning from a case study (no saved Y): land on the work heading before first paint settles. */
  function workTitleFallbackScroll() {
    if (sessionStorage.getItem(SCROLL_TARGET_KEY) !== 'work') return;
    if (sessionStorage.getItem(WORK_SCROLL_Y_KEY) !== null) return;

    const y = yForWorkTitle();
    if (y === null || y <= 0) return;
    window.scrollTo(0, y);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', workTitleFallbackScroll, { once: true });
  } else {
    workTitleFallbackScroll();
  }
})();

export {};

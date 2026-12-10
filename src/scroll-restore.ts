export const SCROLL_TARGET_KEY = 'portfolio:scrollTarget';
export const WORK_SCROLL_Y_KEY = 'portfolio:workScrollY';
export const WORK_NAV_OFFSET = 52;

export type ScrollOptions = {
  immediate?: boolean;
  onDone?: () => void;
  duration?: number;
  easing?: (time: number) => number;
  /** Absolute scroll Y; avoids getBoundingClientRect during view transitions. */
  targetY?: number;
};

/** Align with ::view-transition-group duration so Lenis keeps moving through the morph. */
const RESTORE_SCROLL_DURATION = 0.55;

type ScrollFn = (el: HTMLElement, options?: ScrollOptions) => void;

declare global {
  interface Window {
    __portfolioOnPageReveal?: (fn: () => void) => void;
  }
}

export function yForScrollAnchor(el: HTMLElement): number {
  return Math.max(
    0,
    Math.round(el.getBoundingClientRect().top + window.scrollY - WORK_NAV_OFFSET),
  );
}

/** "Selected work." heading, so it lands just below the nav. */
export function getWorkTitleElement(): HTMLElement | null {
  return document.querySelector('#work h2') ?? document.getElementById('work');
}

export function yForWorkTitle(): number | null {
  const title = getWorkTitleElement();
  return title ? yForScrollAnchor(title) - 24 : null;
}

/**
 * Remember that the next home load should land on "Selected work.".
 * On the home page this also saves the exact Y; on case studies (no #work) the home page recomputes it.
 */
export function markScrollTargetWork(): void {
  sessionStorage.setItem(SCROLL_TARGET_KEY, 'work');

  const y = yForWorkTitle();
  if (y !== null) {
    sessionStorage.setItem(WORK_SCROLL_Y_KEY, String(Math.max(0, y)));
  } else {
    // Case-study pages have no #work; index recomputes Y.
    sessionStorage.removeItem(WORK_SCROLL_Y_KEY);
  }
}

export function wantsWorkSection(): boolean {
  return (
    sessionStorage.getItem(SCROLL_TARGET_KEY) === 'work' ||
    location.hash === '#work'
  );
}

/** Runs on pagereveal (parallel with view transition when supported). */
export function afterPageReveal(run: () => void): void {
  if (window.__portfolioOnPageReveal) {
    window.__portfolioOnPageReveal(run);
    return;
  }

  if ('onpagereveal' in window) {
    window.addEventListener(
      'pagereveal',
      (event: PageRevealEvent) => {
        run();
        const finished = event.viewTransition?.finished;
        if (finished) void finished.catch(() => {});
      },
      { once: true },
    );
    return;
  }

  run();
}

/** Case-study “Back to work” / nav — session flag only, no #work in the URL (avoids native hash scroll). */
export function bindScrollTargetLinks(scope: ParentNode = document): void {
  scope.querySelectorAll<HTMLAnchorElement>('a[data-scroll-target="work"]').forEach((link) => {
    link.addEventListener('click', () => {
      markScrollTargetWork();
    });
  });

  scope.querySelectorAll<HTMLAnchorElement>('a[href*="#work"]').forEach((link) => {
    link.addEventListener('click', () => {
      markScrollTargetWork();
      const href = link.getAttribute('href');
      if (!href || href === '#work') return;
      if (!href.includes('index.html')) return;
      link.setAttribute('href', href.split('#')[0]);
    });
  });
}

function clearWorkHash(): void {
  if (location.hash !== '#work') return;
  history.replaceState(null, '', `${location.pathname}${location.search}`);
}

function clearRestoreSession(): void {
  sessionStorage.removeItem(SCROLL_TARGET_KEY);
  sessionStorage.removeItem(WORK_SCROLL_Y_KEY);
}

export function initScrollRestore(
  scrollToElement: ScrollFn,
  opts?: {
    pageRevealDone?: boolean;
    onRestoreComplete?: () => void;
  },
): void {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  const workLinks =
    '.work a.card[href], .work-list a[data-work-tile]';
  document.querySelectorAll<HTMLAnchorElement>(workLinks).forEach((link) => {
    link.addEventListener('click', () => {
      markScrollTargetWork();
    });
  });

  bindScrollTargetLinks();

  const scrollToWork = (options?: ScrollOptions): void => {
    const work = document.getElementById('work');
    if (work) scrollToElement(work, options);
  };

  let restored = false;

  const readTargetY = (): number | null => {
    const saved = sessionStorage.getItem(WORK_SCROLL_Y_KEY);
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!Number.isNaN(parsed)) return Math.max(0, parsed);
    }

    const y = yForWorkTitle();
    if (y === null || y <= WORK_NAV_OFFSET) return null;
    return y;
  };

  const performRestore = (): void => {
    if (restored || !wantsWorkSection()) return;

    const work = document.getElementById('work');
    if (!work) {
      restored = true;
      clearRestoreSession();
      clearWorkHash();
      document.documentElement.classList.remove('land-on-work');
      opts?.onRestoreComplete?.();
      return;
    }

    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finish = (): void => {
      document.documentElement.classList.remove('land-on-work');
      opts?.onRestoreComplete?.();
    };

    const attempt = (): void => {
      if (restored || !wantsWorkSection()) return;

      const targetY = readTargetY();
      if (targetY === null) {
        requestAnimationFrame(attempt);
        return;
      }

      restored = true;
      // Arrived from another page via a work link: jump. Bare #work URL: animate.
      const fromSession = sessionStorage.getItem(SCROLL_TARGET_KEY) === 'work';
      clearRestoreSession();
      clearWorkHash();

      const alreadyThere = Math.abs(window.scrollY - targetY) <= 8;

      if (alreadyThere) {
        finish();
        return;
      }

      const immediateRestore = reduceMotion || fromSession;

      requestAnimationFrame(() => {
        scrollToWork({
          targetY,
          immediate: immediateRestore,
          duration: immediateRestore ? undefined : RESTORE_SCROLL_DURATION,
          onDone: finish,
        });
      });
    };

    requestAnimationFrame(attempt);
  };

  const scheduleRestore = (): void => {
    if (!wantsWorkSection()) return;
    if (opts?.pageRevealDone) {
      performRestore();
      return;
    }
    afterPageReveal(performRestore);
  };

  scheduleRestore();

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      restored = false;
      scheduleRestore();
    }
  });
}

export function shouldSkipHomeIntro(): boolean {
  return wantsWorkSection();
}

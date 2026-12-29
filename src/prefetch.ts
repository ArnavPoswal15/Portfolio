import { caseStudyPrefetchHrefs } from '../content/work.ts';

const prefetched = new Set<string>();

/** Paths are relative to `import.meta.env.BASE_URL` (e.g. `/Portfolio/` on GitHub Pages). */
const CASE_STUDY_STYLES = [
  'src/styles/site.css',
  'src/styles/visuals.css',
  'src/styles/experience.css',
  'src/styles/case-study.css',
  'src/styles/view-transitions.css',
].map((path) => `${import.meta.env.BASE_URL}${path}`);

function prefetchHref(href: string): void {
  if (prefetched.has(href)) return;
  const existing = document.querySelector(`link[rel="prefetch"][href="${href}"]`);
  if (existing) {
    prefetched.add(href);
    return;
  }
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;
  document.head.appendChild(link);
  prefetched.add(href);
}

function prefetchCaseStudy(href: string): void {
  const resolved = href.startsWith('http')
    ? href
    : `${import.meta.env.BASE_URL}${href.replace(/^\//, '')}`;
  prefetchHref(resolved);
  if (!import.meta.env.DEV || !href.includes('work/')) return;
  CASE_STUDY_STYLES.forEach(prefetchHref);
}

export function initPrefetch(): void {
  const hrefs = new Set(caseStudyPrefetchHrefs());

  document
    .querySelectorAll<HTMLAnchorElement>('.work a[data-work-tile]')
    .forEach((link) => {
      const href = link.getAttribute('href');
      if (!href) return;
      hrefs.add(href);

      const once = (): void => {
        prefetchCaseStudy(href);
      };

      link.addEventListener('mouseenter', once, { once: true });
      link.addEventListener('focusin', once, { once: true });
      link.addEventListener('touchstart', once, { once: true, passive: true });
    });
}

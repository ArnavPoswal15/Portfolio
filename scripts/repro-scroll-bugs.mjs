/**
 * Playwright scroll regression: "Back to work" from a case study lands on the
 * "Selected work." heading, just below the sticky nav.
 *
 * Usage:
 *   npm run preview
 *   BASE=http://localhost:4173/Portfolio/ npm run test:scroll
 *
 * Default BASE targets live GitHub Pages. Every step has a timeout and the whole
 * run is capped, so it fails fast instead of hanging.
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'https://arnavposwal15.github.io/Portfolio/';
const NAV_OFFSET = 52;
/** Must match `yForWorkTitle()` in src/scroll-restore.ts (nav offset plus 24px of breathing room). */
const EXPECTED_HEADING_TOP = NAV_OFFSET + 24;
const TOLERANCE = 40;
const STEP_TIMEOUT_MS = 15_000;
const RUN_TIMEOUT_MS = 90_000;
const STUDIES = ['orderflow', 'focusfleet'];

const runTimer = setTimeout(() => {
  console.error(`SCROLL_RESTORE: FAIL (run exceeded ${RUN_TIMEOUT_MS / 1000}s)`);
  process.exit(1);
}, RUN_TIMEOUT_MS);

function log(step) {
  console.log(`· ${step}`);
}

async function settle(page, ms = 1500) {
  await page.waitForTimeout(ms);
  // document.fonts.ready never resolves if the Google Fonts request stalls, and evaluate()
  // has no timeout of its own: cap the wait so a slow font CDN can't hang the run.
  await page.evaluate(() =>
    Promise.race([
      document.fonts?.ready,
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]).then(() => undefined),
  );
  await page.waitForTimeout(300);
}

async function measureHeading(page) {
  return page.evaluate(() => {
    const h = document.querySelector('#work h2');
    return {
      url: location.pathname,
      scrollY: Math.round(window.scrollY),
      headingTop: h ? Math.round(h.getBoundingClientRect().top) : null,
    };
  });
}

async function backToWorkFrom(page, slug) {
  log(`home → ${slug}`);
  await page.goto(`${BASE}index.html`, { waitUntil: 'domcontentloaded' });
  await settle(page, 800);
  await Promise.all([
    page.waitForURL(new RegExp(`${slug}\\.html`), { waitUntil: 'domcontentloaded' }),
    page.click(`.work-list a[data-work-tile="${slug}"]`, { force: true }),
  ]);

  log(`${slug} → Back to work`);
  await Promise.all([
    page.waitForURL(/index\.html/, { waitUntil: 'domcontentloaded' }),
    page.click('a.more[data-scroll-target="work"]', { force: true }),
  ]);
  await settle(page);
  return measureHeading(page);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(STEP_TIMEOUT_MS);
  context.setDefaultNavigationTimeout(STEP_TIMEOUT_MS);
  const page = await context.newPage();

  const results = {};
  try {
    for (const slug of STUDIES) results[slug] = await backToWorkFrom(page, slug);
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify(results, null, 2));
  const failures = STUDIES.filter((slug) => {
    const top = results[slug]?.headingTop;
    return top === null || top === undefined || Math.abs(top - EXPECTED_HEADING_TOP) > TOLERANCE;
  });
  if (failures.length) {
    console.error(
      `SCROLL_RESTORE: FAIL (heading not at ~${EXPECTED_HEADING_TOP}px after Back to work from: ${failures.join(', ')})`,
    );
    process.exit(1);
  }
  console.log('SCROLL_RESTORE: OK');
  clearTimeout(runTimer);
}

main().catch((err) => {
  console.error(`SCROLL_RESTORE: FAIL (${err.message.split('\n')[0]})`);
  process.exit(1);
});

/**
 * Playwright theme regression: the light/dark switch, its saved choice, and the device fallback.
 *
 * Usage:
 *   npm run preview
 *   BASE=http://localhost:4173/Portfolio/ npm run test:theme
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://localhost:4173/Portfolio/';
const KEY = 'portfolio:theme';
const BG = { light: 'rgb(251, 251, 253)', dark: 'rgb(0, 0, 0)' };
const PAGES = ['index.html', ...['orderflow', 'focusfleet', 'fraud-call', 'folio'].map((s) => `work/${s}.html`)];
const RUN_TIMEOUT_MS = 90_000;

const runTimer = setTimeout(() => {
  console.error(`THEME: FAIL (run exceeded ${RUN_TIMEOUT_MS / 1000}s)`);
  process.exit(1);
}, RUN_TIMEOUT_MS);

const failures = [];
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures.push(name);
  console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`}`);
}

const browser = await chromium.launch();

async function open(options = {}, { saved, init } = {}) {
  const context = await browser.newContext({ colorScheme: 'dark', ...options });
  context.setDefaultTimeout(15_000);
  // Only the site itself: a stalled font or analytics request must not slow the run.
  const origin = new URL(BASE).origin;
  await context.route((url) => url.origin !== origin, (route) => route.abort());
  if (saved) await context.addInitScript(([k, v]) => localStorage.setItem(k, v), [KEY, saved]);
  if (init) await context.addInitScript(init);
  return { context, page: await context.newPage() };
}

const visit = (page, path = 'index.html') => page.goto(BASE + path, { waitUntil: 'load' });

const look = (page) =>
  page.evaluate(() => {
    const bg = (el) => getComputedStyle(el).backgroundColor;
    return {
      theme: document.documentElement.dataset.theme,
      page: bg(document.documentElement),
      body: bg(document.body),
      scheme: getComputedStyle(document.documentElement).colorScheme,
    };
  });
const expected = (t) => ({ theme: t, page: BG[t], body: BG[t], scheme: t });

const waitTheme = (page, theme) =>
  page.waitForFunction(
    (t) =>
      document.documentElement.dataset.theme === t &&
      !document.documentElement.classList.contains('theme-switching'),
    theme,
  );

const scenarios = [
  ...['light', 'dark'].flatMap((device) =>
    [undefined, 'light', 'dark'].map((saved) => async () => {
      const { context, page } = await open({ colorScheme: device }, { saved });
      for (const path of PAGES) {
        await visit(page, path);
        check(`${path} device=${device} saved=${saved ?? 'none'}`, await look(page), expected(saved ?? device));
      }
      await context.close();
    }),
  ),

  async function setBeforeBodyIsParsed() {
    const { context, page } = await open({}, {
      saved: 'light',
      init: () => {
        new MutationObserver((_, o) => {
          if (!document.body) return;
          window.__themeAtBody = document.documentElement.dataset.theme;
          o.disconnect();
        }).observe(document, { childList: true, subtree: true });
      },
    });
    await visit(page);
    check('theme is set before the page body exists', await page.evaluate(() => window.__themeAtBody), 'light');
    await context.close();
  },

  async function choicePersists() {
    const { context, page } = await open();
    await visit(page);
    const button = page.locator('.theme-toggle');
    check('label on dark', await button.getAttribute('aria-label'), 'Switch to light mode');
    await button.click();
    await waitTheme(page, 'light');
    check('label on light', await button.getAttribute('aria-label'), 'Switch to dark mode');
    await page.reload();
    check('kept after reload', await look(page), expected('light'));
    await page.evaluate(() => document.querySelector('a[data-work-tile]').click());
    await page.waitForURL(/work\//);
    check('kept on a case study', await look(page), expected('light'));
    await page.locator('.theme-toggle').click();
    await waitTheme(page, 'dark');
    await page.goBack({ waitUntil: 'load' });
    await waitTheme(page, 'dark');
    check('browser Back shows the newer choice', await look(page), expected('dark'));
    await context.close();
  },

  async function deviceAndTabs() {
    const { context, page } = await open();
    await visit(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await waitTheme(page, 'light');
    check('follows a device change with nothing saved', await look(page), expected('light'));
    const other = await context.newPage();
    await visit(other, PAGES[1]);
    await page.locator('.theme-toggle').click();
    await waitTheme(page, 'dark');
    await waitTheme(other, 'dark');
    check('other open tab follows', await look(other), expected('dark'));
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    check('saved choice beats a device change', await look(page), expected('dark'));
    await context.close();
  },

  async function keyboardAndReducedMotion() {
    const { context, page } = await open({ reducedMotion: 'reduce' });
    await visit(page);
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement?.matches('.theme-toggle'))) break;
    }
    check('focus ring visible', await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
    await page.keyboard.press('Enter');
    check('Enter switches, instantly with reduced motion', await look(page), expected('light'));
    check('no fade with reduced motion', await page.evaluate(() => document.documentElement.classList.contains('theme-switching')), false);
    await context.close();
  },

  async function blockedStorage() {
    const { context, page } = await open({}, {
      init: () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }),
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await visit(page);
    await page.locator('.theme-toggle').click();
    await waitTheme(page, 'light');
    await page.locator('.theme-toggle').click();
    await waitTheme(page, 'dark');
    check('works with storage blocked, no errors', errors, []);
    await context.close();
  },

  async function withoutJavaScript() {
    for (const device of ['light', 'dark']) {
      const { context, page } = await open({ colorScheme: device, javaScriptEnabled: false });
      await visit(page);
      check(`no JS, device=${device}`, [await page.locator('body').evaluate((b) => getComputedStyle(b).backgroundColor), await page.locator('.theme-toggle').isVisible()], [BG[device], false]);
      await context.close();
    }
  },

  async function narrowPhone() {
    const { context, page } = await open({ viewport: { width: 320, height: 640 } });
    // 480 is the narrowest width that shows the full name.
    for (const [path, width] of PAGES.slice(0, 2).flatMap((p) => [320, 375, 480].map((w) => [p, w]))) {
      await page.setViewportSize({ width, height: 640 });
      await visit(page, path);
      // Fonts differ per device. Verdana is about as wide as Linux's default, so a Mac run catches crowding too.
      for (const font of ['', 'Verdana, "DejaVu Sans"']) {
        const fits = await page.evaluate((font) => {
          const nav = document.querySelector('nav[aria-label="Primary"]');
          nav.style.fontFamily = font;
          const name = nav.querySelector('b').getBoundingClientRect();
          const list = nav.querySelector('ul').getBoundingClientRect();
          const button = nav.querySelector('.theme-toggle').getBoundingClientRect();
          return {
            apart: name.right + 8 <= list.left && name.height < 30,
            inside: button.right <= innerWidth,
            noSideScroll: document.documentElement.scrollWidth <= innerWidth,
            touch: Math.min(button.width, button.height) >= 44,
          };
        }, font);
        check(`${path} bar fits at ${width}px${font && ' in a wide font'}`, fits, { apart: true, inside: true, noSideScroll: true, touch: true });
      }
    }
    await context.close();
  },
];

try {
  // Each scenario has its own browser context; a few at a time keeps the run short.
  const queue = [...scenarios];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let run = queue.shift(); run; run = queue.shift()) await run();
    }),
  );
} catch (e) {
  failures.push(e.message);
  console.error(e.message);
}
await browser.close();
clearTimeout(runTimer);
console.log(failures.length ? `THEME: FAIL (${failures.length})` : 'THEME: OK');
process.exit(failures.length ? 1 : 0);

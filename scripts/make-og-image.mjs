/**
 * One-off: render the link-preview card (public/og.png, 1200×630) from the hero copy.
 * Run after changing the headline or name, then commit the PNG:
 *   npm run og:image
 * Uses Playwright so the card is set in Inter like the site (falls back to the system UI font).
 */
import { join } from 'node:path';
import { chromium } from 'playwright';
import { site } from '../content/site.ts';

const root = join(import.meta.dirname, '..');
const out = join(root, 'public', site.ogImage.path);
const { width, height } = site.ogImage;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const [line1, line2] = site.hero.lines;

const html = `<!doctype html>
<html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600&display=block" rel="stylesheet">
<style>
  html,body{margin:0;width:${width}px;height:${height}px;background:#000;color:#f5f5f7}
  body{display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box;
    font-family:Inter,-apple-system,system-ui,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}
  h1{margin:0;font-size:92px;line-height:1.02;font-weight:600;letter-spacing:-.035em}
  h1 span{display:block}
  .muted{color:#a1a1a6}
  p{margin:44px 0 0;font-size:30px;font-weight:500;letter-spacing:-.01em;color:#a1a1a6}
  p b{color:#f5f5f7;font-weight:600}
</style></head>
<body>
  <h1><span>${esc(line1)}</span><span class="muted">${esc(line2)}</span></h1>
  <p><b>${esc(site.name)}</b> · Software engineer</p>
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 15_000 });
  await page.evaluate(() =>
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]).then(() => undefined),
  );
  const usedInter = await page.evaluate(() => document.fonts.check('600 92px Inter'));
  await page.screenshot({ path: out, type: 'png' });
  console.log(`og-image: wrote ${out} (${width}×${height}, font: ${usedInter ? 'Inter' : 'system fallback'})`);
} finally {
  await browser.close();
}

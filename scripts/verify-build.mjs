import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const assetsDir = join(dist, 'assets');

const cssFiles = readdirSync(assetsDir).filter((f) => /^case-study-.*\.css$/.test(f));
if (cssFiles.length === 0) {
  console.error('verify-build: no case-study-*.css in dist/assets');
  process.exit(1);
}

const css = cssFiles.map((f) => readFileSync(join(assetsDir, f), 'utf8')).join('\n');
if (!css.includes('.specs .row')) {
  console.error('verify-build: case-study CSS missing .specs .row rules');
  process.exit(1);
}

for (const page of ['orderflow.html', 'focusfleet.html', 'fraud-call.html', 'folio.html']) {
  const html = readFileSync(join(dist, 'work', page), 'utf8');
  const hasModule =
    html.includes('type="module"') &&
    (html.includes('case-study-lightbox') || /assets\/[^"]+\.js/.test(html));
  if (!hasModule) {
    console.error(`verify-build: ${page} missing bundled lightbox module script`);
    process.exit(1);
  }
}

for (const page of ['index.html', ...['orderflow', 'focusfleet', 'fraud-call', 'folio'].map((s) => `work/${s}.html`)]) {
  const html = readFileSync(join(dist, page), 'utf8');
  for (const tag of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card', 'rel="canonical"']) {
    if (!html.includes(tag)) {
      console.error(`verify-build: ${page} missing share tag ${tag}`);
      process.exit(1);
    }
  }
  if (html.includes('\uFFFD')) {
    console.error(`verify-build: ${page} contains a broken character (check that its content and SVG files are UTF-8)`);
    process.exit(1);
  }
  const visibleTag = html.match(/&lt;\/?(code|strong|em|a|b|br)\b[^&]*&gt;/)?.[0];
  if (visibleTag) {
    console.error(`verify-build: ${page} shows a raw HTML tag to visitors (${visibleTag})`);
    process.exit(1);
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? '';
  if (!image.startsWith('https://')) {
    console.error(`verify-build: ${page} og:image must be an absolute https URL (got "${image}")`);
    process.exit(1);
  }
}

console.log('verify-build: OK');

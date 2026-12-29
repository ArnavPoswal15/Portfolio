import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const manifestPath = join(root, 'public/work/image-manifest.json');

let manifest = {};
if (existsSync(manifestPath)) {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
}

/** @param {string} text */
export function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * @param {import('../content/types.ts').GalleryShot} shot
 * @param {string} [basePath] relative prefix for img src (e.g. '' for work/*.html)
 */
export function renderGalleryImage(shot, basePath = '') {
  const src = `${basePath}${shot.src}`;
  const key = shot.src.replace(/\.png$/i, '');
  const entry = manifest[key];
  const figureClass =
    shot.layout === 'hero' ? 'shot shot--hero' : shot.layout === 'wide' ? 'shot shot--wide' : 'shot';
  const loading =
    shot.fetchPriority === 'high' ? '' : shot.loading === 'lazy' || !shot.fetchPriority ? ' loading="lazy"' : '';
  const fetchPriority = shot.fetchPriority === 'high' ? ' fetchpriority="high"' : '';
  const decoding = ' decoding="async"';

  let imgInner;
  let fullSrcAttr = '';
  if (!shot.preferPng && (entry?.webp || entry?.webp1200)) {
    const sources = [];
    if (entry.webp1200) {
      sources.push(
        `<source type="image/webp" srcset="${basePath}${entry.webp1200}" media="(min-width: 800px)">`,
      );
    }
    if (entry.webp) {
      sources.push(`<source type="image/webp" srcset="${basePath}${entry.webp}">`);
    }
    imgInner = `<picture>${sources.join('')}<img src="${src}" width="${shot.width}" height="${shot.height}" alt="${escapeHtml(shot.alt)}"${loading}${fetchPriority}${decoding}></picture>`;
    fullSrcAttr = ` data-full-src="${src}"`;
    if (entry.webp) {
      fullSrcAttr += ` data-full-webp="${basePath}${entry.webp}"`;
    }
  } else {
    imgInner = `<img src="${src}" width="${shot.width}" height="${shot.height}" alt="${escapeHtml(shot.alt)}"${loading}${fetchPriority}${decoding}>`;
  }

  return `<figure class="${figureClass}">
        <button class="shot-btn" type="button" aria-label="${escapeHtml(shot.ariaLabel)}"${fullSrcAttr}>
          ${imgInner}
          <span class="shot-hint" aria-hidden="true">⤢</span>
        </button>
        <figcaption>${shot.caption}</figcaption>
      </figure>`;
}

/** Large numbers on the black band; shared by home Experience and case-study results. */
export function renderFigures(figures) {
  return `<dl class="figures">
${figures
  .map(
    (f) =>
      `      <div><dt>${escapeHtml(f.caption)}</dt><dd>${escapeHtml(f.value)}</dd></div>`,
  )
  .join('\n')}
    </dl>`;
}

/** @param {import('../content/types.ts').CaseStudySection} section */
function renderSection(section) {
  switch (section.type) {
    case 'prose':
      return `<section class="split">
      <h2>${escapeHtml(section.heading)}</h2>
      <div>
${section.paragraphs.map((p) => `        <p>${p}</p>`).join('\n')}
      </div>
    </section>`;
    case 'figure': {
      const svg = readFileSync(join(root, section.svgPath), 'utf8').trim();
      return `<figure class="arch">
      <script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var f=document.currentScript.parentElement;if(f)f.classList.add('arch-armed')}</script>
      <div class="arch-scroll" role="group" aria-label="Diagram" tabindex="0">
      ${svg}
      </div>
      <figcaption>${section.caption}</figcaption>
    </figure>`;
    }
    case 'gallery': {
      const rowsHtml = section.rows
        .map((row) => {
          const shots = row.shots.map((shot) => renderGalleryImage(shot)).join('\n      ');
          return row.layout === 'pair' ? `      <div class="shots-pair">\n        ${shots}\n      </div>` : `      ${shots}`;
        })
        .join('\n');
      return `<section class="shots">
      <h2>${escapeHtml(section.heading)}</h2>
${rowsHtml}
    </section>`;
    }
    case 'specs':
      return `<section class="specs">
${section.rows
  .map(
    (row) => `      <article class="row">
        <h3>${escapeHtml(row.heading)}</h3>
        <p>${row.body}</p>
      </article>`,
  )
  .join('\n')}
    </section>`;
    case 'results':
      return `<section class="experience results">
  <div class="wrap">
    <h2${section.figures ? '' : ' class="results-headline"'}>${escapeHtml(section.heading)}</h2>
    ${section.figures ? renderFigures(section.figures) : ''}
${section.paragraphs.map((p) => `    <p class="experience-body">${p}</p>`).join('\n')}
    ${section.noteLine ? `<p class="experience-body note-line">${section.noteLine}</p>` : ''}
    ${section.cta ? `<a class="results-cta" href="${escapeHtml(section.cta.href)}" target="_blank" rel="noopener">${escapeHtml(section.cta.label)}</a>` : ''}
  </div>
</section>`;
    case 'retro':
      return `<section class="retro split">
      <h2>${escapeHtml(section.heading)}</h2>
      <ul>
${section.items.map((item) => `        <li>${item}</li>`).join('\n')}
      </ul>
    </section>`;
    default:
      return '';
  }
}

/**
 * Sections sit in the page column, except results: a full-width band.
 * @param {import('../content/types.ts').CaseStudySection[]} sections
 */
export function renderCaseStudySections(sections) {
  return sections
    .map((section) => {
      const html = renderSection(section);
      return section.type === 'results' ? html : `<div class="wrap">\n    ${html}\n  </div>`;
    })
    .join('\n\n  ');
}

/**
 * @param {{ slug: string; title: string; desc: string }} next
 * @param {string} logoPath
 */
export function renderNextProject(next, logoPath) {
  const logo = readFileSync(join(root, logoPath), 'utf8').trim();
  return `<section class="next-project" aria-label="Next project">
      <p class="next-label">Next project</p>
      <a class="next-link" href="${escapeHtml(next.slug)}.html">
        <span>
          <span class="next-title">${escapeHtml(next.title)}</span>
          <span class="next-desc">${escapeHtml(next.desc)}</span>
          <span class="more">Learn more</span>
        </span>
        ${logo}
      </a>
    </section>`;
}

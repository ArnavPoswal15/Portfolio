import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from '../content/site.ts';
import { workEntries } from '../content/work.ts';
import { walletCoverSvg } from '../content/work-wallet-art.ts';
import { allCaseStudies } from '../content/case-studies/index.ts';
import {
  escapeHtml,
  renderCaseStudySections,
  renderNextProject,
} from './render-sections.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

/** Must match `base` in vite.config.ts */
const SITE_BASE = '/Portfolio/';
const FAVICON_V = '?v=4';

function readPartial(name) {
  return readFileSync(join(root, 'templates/partials', name), 'utf8');
}

function readTemplate(name) {
  return readFileSync(join(root, 'templates', name), 'utf8');
}

function apply(template, vars) {
  return Object.entries(vars).reduce(
    (html, [key, value]) => html.replaceAll(`{{${key}}}`, value ?? ''),
    template,
  );
}

function minifyCriticalCss(css) {
  return css.replace(/\s+/g, ' ').trim();
}

function renderClarityScript() {
  const envOverride = process.env.CLARITY_PROJECT_ID?.trim();
  const id = (envOverride || site.clarityProjectId || '').trim();
  if (!id || !/^[a-z0-9]+$/i.test(id)) {
    return '';
  }
  return apply(readPartial('clarity.html'), { CLARITY_PROJECT_ID: id });
}

/** Open Graph, Twitter card and canonical tags. `pagePath` is relative to the site root ('' for home). */
function renderShareMeta({ title, description, pagePath, type }) {
  const pageUrl = new URL(pagePath, site.url).href;
  const imageUrl = new URL(site.ogImage.path, site.url).href;
  const tags = [
    `<link rel="canonical" href="${pageUrl}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:site_name" content="${escapeHtml(site.name)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${pageUrl}">`,
    `<meta property="og:image" content="${imageUrl}">`,
    `<meta property="og:image:width" content="${site.ogImage.width}">`,
    `<meta property="og:image:height" content="${site.ogImage.height}">`,
    `<meta property="og:image:alt" content="${escapeHtml(site.ogImage.alt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    `<meta name="twitter:image" content="${imageUrl}">`,
  ];
  return tags.join('\n');
}

function renderHead({ title, description, stylesheets, pagePath = '', type = 'website' }) {
  const critical = minifyCriticalCss(
    readFileSync(join(root, 'src/styles/critical-inline.css'), 'utf8'),
  );
  const sheets = stylesheets.map((href) => `<link rel="stylesheet" href="${href}">`).join('\n');
  return apply(readPartial('head.html'), {
    TITLE: escapeHtml(title),
    DESCRIPTION: escapeHtml(description),
    SHARE_META: renderShareMeta({ title, description, pagePath, type }),
    BASE: SITE_BASE,
    FAVICON_V,
    CRITICAL_CSS: `<style>${critical}</style>`,
    STYLESHEETS: sheets,
    CLARITY_SCRIPT: renderClarityScript(),
  });
}

function renderHomeNav() {
  const items = site.nav
    .map((link) => `<li><a href="${link.href}">${escapeHtml(link.label)}</a></li>`)
    .join('\n      ');
  return apply(readPartial('nav.html'), {
    NAME_BLOCK: `<b>${escapeHtml(site.name)}</b>`,
    NAV_ITEMS: items,
  });
}

function renderCaseNav() {
  const items = site.nav
    .map((link) => {
      if (link.href === '#work') {
        return `<li><a href="../index.html" data-scroll-target="work">${escapeHtml(link.label)}</a></li>`;
      }
      return `<li><a href="../index.html${link.href}">${escapeHtml(link.label)}</a></li>`;
    })
    .join('\n      ');
  return apply(readPartial('nav.html'), {
    NAME_BLOCK: `<a href="../index.html"><b>${escapeHtml(site.name)}</b></a>`,
    NAV_ITEMS: items,
  });
}

const NFC_ICON = `<svg class="nfc" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8.5 15.5a5 5 0 0 0 0-7"/><path d="M12 18a9 9 0 0 0 0-12"/><path d="M15.5 20.5a13 13 0 0 0 0-17"/></svg>`;

function renderWorkWallet() {
  const links = workEntries.filter((entry) => entry.kind === 'link');
  const listItems = links
    .map((entry, i) => {
      return `        <li><a href="${entry.href}" data-work-tile="${entry.slug}" data-i="${i}">
          <span class="t">${escapeHtml(entry.title)}</span><span class="go more" aria-hidden="true"></span>
          <span class="s">${escapeHtml(entry.wallet.listLine)}</span></a></li>`;
    })
    .join('\n');

  const cards = links
    .map((entry, i) => {
      const w = entry.wallet;
      const tags = w.tags
        .map((tag) => `<span>${escapeHtml(tag)}</span>`)
        .join('');
      const cover = walletCoverSvg[entry.slug] ?? '';
      return `      <a class="card ${w.colorway}" style="--i:${i}" href="${entry.href}" data-work-tile="${entry.slug}" data-i="${i}"><div class="face">
        <div class="top">
          ${NFC_ICON}
        </div>
        <div class="body">
          <div class="info">
            <p class="desc">${escapeHtml(w.cardDesc)}</p>
            <div class="tags">${tags}</div>
          </div>
          <div class="side">
            <div class="cover">${cover}</div>
            <span class="open more">View project</span>
          </div>
        </div>
        <div class="foot">
          <span class="name">${escapeHtml(entry.title)}</span>
          <span class="sub">•••• ${w.cardSuffix} · ${escapeHtml(w.categoryLabel)}</span>
        </div>
      </div></a>`;
    })
    .join('\n');

  return `<div class="work-split">
    <ul class="work-list" id="list">
${listItems}
    </ul>
    <div class="stack" id="stack">
${cards}
    </div>
  </div>`;
}

function renderAboutAccordionBody(row) {
  if (row.kind === 'skills') {
    return row.groups
      .map(
        (g) => `          <div class="acc-sk">
            <div class="acc-k">${escapeHtml(g.term)}</div>
            <div class="acc-chips">${g.chips
              .map((c) => `<span>${escapeHtml(c)}</span>`)
              .join('')}</div>
          </div>`,
      )
      .join('\n');
  }
  if (row.kind === 'experience') {
    const stats = row.figures
      .map(
        (f) => `            <div>
              <div class="acc-num">${escapeHtml(f.value)}</div>
              <div class="acc-lab">${escapeHtml(f.caption)}</div>
            </div>`,
      )
      .join('\n');
    return `          <h3>${escapeHtml(row.headline)}</h3>
          <div class="acc-stats" aria-label="Selected impact">
${stats}
          </div>
          <p>${escapeHtml(row.body)}</p>`;
  }
  const figureBlock =
    row.figureValue != null && row.figureValue !== ''
      ? `
          <div class="acc-num">${escapeHtml(row.figureValue)}</div>
          <div class="acc-lab acc-lab--tight">${escapeHtml(row.figureCaption ?? '')}</div>`
      : '';
  return `          <h3>${escapeHtml(row.headline)}</h3>${figureBlock}
          <p>${escapeHtml(row.body)}</p>`;
}

function renderAbout() {
  const rows = site.about.accordion
    .map((row) => {
      const panelId = `acc-${row.id}`;
      const open = Boolean(row.defaultOpen);
      return `    <div class="acc-row">
      <button type="button" class="acc-head" aria-expanded="${open ? 'true' : 'false'}" aria-controls="${panelId}">
        <span class="acc-name">${escapeHtml(row.name)}</span>
        <span class="acc-hint">${escapeHtml(row.hint)}</span>
        <span class="acc-icon" aria-hidden="true"></span>
      </button>
      <div class="acc-panel" id="${panelId}" role="region"${open ? '' : ' inert'}>
        <div class="acc-clip"><div class="acc-body">
${renderAboutAccordionBody(row)}
        </div></div>
      </div>
    </div>`;
    })
    .join('\n\n');

  return `<div class="acc">
${rows}
  </div>`;
}

function renderHomeMain() {
  return `<main>
<section class="hero" id="top">
  <div class="wrap hero-in">
    <h1>
      <span class="line"><span>${escapeHtml(site.hero.lines[0])}</span></span>
      <span class="line muted"><span>${escapeHtml(site.hero.lines[1])}</span></span>
    </h1>
    <p class="sub">${escapeHtml(site.hero.sub)}</p>
    <div class="cta">
      <a class="pill" href="${site.hero.ctaPrimary.href}">${escapeHtml(site.hero.ctaPrimary.label)}</a>
      <a class="more" href="${site.hero.ctaSecondary.href}">${escapeHtml(site.hero.ctaSecondary.label)}</a>
    </div>
  </div>
</section>

<section class="statement" aria-label="Philosophy">
  <div class="wrap">
    <p data-split>${escapeHtml(site.statement)}</p>
  </div>
</section>

<section class="work" id="work">
  <div class="wrap">
    <h2>${escapeHtml(site.workSection.heading)}</h2>
    <p class="lead">${escapeHtml(site.workSection.lead)}</p>
    ${renderWorkWallet()}
  </div>
</section>

<section class="about" id="about">
  <div class="wrap">
    ${
      site.about.portrait
        ? `<div class="about-intro">
      <img
        class="about-portrait"
        src="${escapeHtml(site.about.portrait.src)}"
        alt="${escapeHtml(site.about.portrait.alt)}"
        width="${site.about.portrait.width}"
        height="${site.about.portrait.height}"
        loading="lazy"
        decoding="async"
      />
      <h2>${escapeHtml(site.about.heading)}</h2>
    </div>`
        : `<h2>${escapeHtml(site.about.heading)}</h2>`
    }
    ${renderAbout()}
  </div>
</section>

<section class="contact" id="contact">
  <div class="wrap contact-inner">
    <h2>${escapeHtml(site.contact.heading)}</h2>
    <p class="contact-sub">${escapeHtml(site.contact.sub)}</p>

    <div class="mail-row">
      <a class="mail" href="mailto:${escapeHtml(site.contact.email)}" data-email="${escapeHtml(site.contact.email)}">${escapeHtml(site.contact.email)}</a>
      <button class="copy" type="button" id="copyMail" data-copy-label="${escapeHtml(site.contact.copyLabel)}">${escapeHtml(site.contact.copyLabel)}</button>
    </div>

    <div class="cta">
${site.contact.socials
  .map((s) => {
    const external = s.external !== false && /^https?:\/\//.test(s.href);
    const target = external ? ' target="_blank" rel="noopener"' : '';
    const download = s.download
      ? ` download="${escapeHtml(s.download)}"`
      : '';
    return `      <a class="more" href="${escapeHtml(s.href)}"${target}${download}>${escapeHtml(s.label)}</a>`;
  })
  .join('\n')}
    </div>
  </div>
</section>
</main>`;
}

function wrapLayout({ head, nav, main, footer, afterFooter, moduleScript }) {
  return apply(readTemplate('layout.html'), {
    HEAD: head,
    NAV: nav,
    MAIN: main,
    FOOTER: footer,
    AFTER_FOOTER: afterFooter,
    MODULE_SCRIPT: moduleScript,
  });
}

function writePage(relPath, html) {
  const out = join(root, relPath);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, 'utf8');
  console.log(`generate-pages: wrote ${relPath}`);
}

function tileVariantForCaseStudy(slug) {
  const entry = workEntries.find((e) => e.kind === 'link' && e.slug === slug);
  if (entry?.kind !== 'link') {
    throw new Error(`No linked work entry for case study slug: ${slug}`);
  }
  return entry.tileVariant;
}

function viewTransitionNameForCaseStudy(slug) {
  const entry = workEntries.find((e) => e.kind === 'link' && e.slug === slug);
  return entry?.kind === 'link' ? entry.viewTransitionName : '';
}

// Case study intro lede is first paragraph of Problem section - already in sections; duplicate stack line only at top
function renderCaseStudyMain(study) {
  const sectionsHtml = renderCaseStudySections(study.sections);
  const nextHtml = renderNextProject(study.nextProject);
  const heroClass = `cs-hero--${tileVariantForCaseStudy(study.slug)}`;
  const vtName = viewTransitionNameForCaseStudy(study.slug);
  const vtAttr = vtName ? ` style="view-transition-name: ${vtName}"` : '';

  return `<main class="case-study">
  <header class="cs-hero ${heroClass}"${vtAttr}>
    <div class="wrap cs-hero-in">
      <h1>${escapeHtml(study.title)}</h1>
    </div>
  </header>
  <div class="wrap">
    <p class="case-intro lede">${study.introLede}</p>
    <p class="case-intro stack">${study.stackLine}</p>

    ${sectionsHtml}

    ${nextHtml}

  </div>
</main>`;
}

function generateHome() {
  const html = wrapLayout({
    head: renderHead({
      title: site.homeTitle,
      description: site.metaDescription,
      stylesheets: ['/src/styles/index.css', '/src/styles/view-transitions.css'],
    }),
    nav: renderHomeNav(),
    main: renderHomeMain(),
    footer: `<footer>\n${readPartial('footer-meta.html')
      .replace('{{COPYRIGHT}}', escapeHtml(site.footer.copyright))
      .replace('{{TAGLINE}}', escapeHtml(site.footer.tagline))}\n</footer>`,
    afterFooter: '',
    moduleScript: '<script type="module" src="/src/main.ts"></script>',
  });
  writePage('index.html', html);
}

function generateCaseStudy(study) {
  const footerLinks = [
    `<a class="more" href="../index.html" data-scroll-target="work">Back to work</a>`,
  ];
  if (study.githubUrl) {
    const label = study.slug === 'orderflow' ? 'View on GitHub' : 'Source on GitHub';
    footerLinks.push(
      `<a class="more" href="${study.githubUrl}" target="_blank" rel="noopener">${label}</a>`,
    );
  }
  for (const link of study.extraFooterLinks ?? []) {
    footerLinks.push(
      `<a class="more" href="${link.href}" target="_blank" rel="noopener">${escapeHtml(link.label)}</a>`,
    );
  }

  const footer = `<footer>
${apply(readPartial('footer-case-actions.html'), { CASE_LINKS: footerLinks.join('\n        ') })}
${readPartial('footer-meta.html')
  .replace('{{COPYRIGHT}}', escapeHtml(site.footer.copyright))
  .replace('{{TAGLINE}}', escapeHtml(site.footer.tagline))}
</footer>`;

  const html = wrapLayout({
    head: renderHead({
      title: site.titleTemplate(`${study.title} – Case study`),
      description: study.description,
      pagePath: `work/${study.slug}.html`,
      type: 'article',
      stylesheets: [
        '/src/styles/site.css',
        '/src/styles/case-study.css',
        '/src/styles/view-transitions.css',
      ],
    }),
    nav: renderCaseNav(),
    main: renderCaseStudyMain(study),
    footer,
    afterFooter: readPartial('lightbox.html'),
    moduleScript: '<script type="module" src="/src/case-study-lightbox.ts"></script>',
  });

  writePage(`work/${study.slug}.html`, html);
}

generateHome();
for (const study of allCaseStudies) {
  generateCaseStudy(study);
}

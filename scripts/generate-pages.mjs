import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from '../content/site.ts';
import { getLinkedWorkEntry, workEntries } from '../content/work.ts';
import { allCaseStudies } from '../content/case-studies/index.ts';
import {
  escapeHtml,
  renderCaseStudySections,
  renderFigures,
  renderNextProject,
} from './render-sections.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

/** Must match `base` in vite.config.ts */
const SITE_BASE = '/';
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

function renderCloudflareAnalytics() {
  const token = (site.cloudflareAnalyticsToken ?? '').trim();
  if (!/^[a-f0-9]+$/i.test(token)) {
    return '';
  }
  return `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${token}"}'></script>`;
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
    CLOUDFLARE_ANALYTICS: renderCloudflareAnalytics(),
  });
}

function renderHomeNav() {
  const items = site.nav
    .map((link) => `<li><a href="${link.href}">${escapeHtml(link.label)}</a></li>`)
    .join('\n      ');
  return apply(readPartial('nav.html'), {
    NAME_BLOCK: renderNavName(),
    NAV_ITEMS: items,
  });
}

/** The surname is hidden visually on phones (nav.css) so every link fits. */
function renderNavName() {
  const [first, ...rest] = site.name.split(' ');
  return `<b>${escapeHtml(first)}<span class="surname"> ${escapeHtml(rest.join(' '))}</span></b>`;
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
    NAME_BLOCK: `<a href="../index.html">${renderNavName()}</a>`,
    NAV_ITEMS: items,
  });
}

function renderMemoji(memoji, className, attrs = '') {
  return `<img class="memoji ${className}" src="${escapeHtml(memoji.src)}" alt="${escapeHtml(memoji.alt)}" width="${memoji.width}" height="${memoji.height}" decoding="async"${attrs}>`;
}

function renderPanelVisual(visual, { base = '', loading = 'lazy' } = {}) {
  if (visual.kind === 'image') {
    return `<div class="shot-frame"><img src="${base}${escapeHtml(visual.src)}" alt="${escapeHtml(visual.alt)}" width="${visual.width}" height="${visual.height}" loading="${loading}" decoding="async"></div>`;
  }
  if (visual.kind === 'rollback') {
    const item = (text, i, cls = '') =>
      `<li class="n${i + 1}${cls}"><span>${escapeHtml(text)}</span></li>`;
    return `<ol class="rollback" aria-label="${escapeHtml(visual.label)}">
          ${visual.steps.map((t, i) => item(t, i, i === 2 ? ' fail' : '')).join('')}
          ${visual.undo.map((t, i) => item(t, i + 3, ' undo')).join('')}
          <li class="note">${escapeHtml(visual.note)}</li>
        </ol>`;
  }
  if (visual.kind === 'drawing') {
    const svg = readFileSync(join(root, visual.svgPath), 'utf8').trim();
    return `<div class="drawing" role="img" aria-label="${escapeHtml(visual.alt)}">${svg}</div>`;
  }
  const bars = ({ total, missed }) =>
    Array.from({ length: total }, (_, i) => `<i${i >= total - missed ? ' class="miss"' : ''}></i>`).join('');
  return `<div class="tally">
          <p class="tally-top"><strong>${escapeHtml(visual.value)}</strong> <span>${escapeHtml(visual.label)}</span></p>
          ${visual.rows
            .map(
              (row) =>
                `<div class="tally-row"><p><span>${escapeHtml(row.label)}</span> <span>${escapeHtml(row.result)}</span></p><div class="bars" aria-hidden="true">${bars(row)}</div></div>`,
            )
            .join('\n          ')}
        </div>`;
}

function renderWorkPanels() {
  const panels = workEntries
    .filter((entry) => entry.kind === 'link')
    .map(({ slug, title, href, tileVariant, panel }) => {
      return `      <article class="panel panel--${panel.size} tone--${tileVariant}" data-vt="${slug}">
        <div class="panel-copy">
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(panel.line)}</p>
          <div class="panel-links">
            <a class="panel-main" href="${href}" data-work-tile="${slug}">Case study<span class="vh">: ${escapeHtml(title)}</span></a>
            <a class="panel-more more" href="${escapeHtml(panel.link.href)}" target="_blank" rel="noopener">${escapeHtml(panel.link.label)}<span class="vh"> for ${escapeHtml(title)}</span></a>
          </div>
        </div>
        ${renderPanelVisual(panel.visual)}
      </article>`;
    })
    .join('\n');
  return `<div class="panels">\n${panels}\n    </div>`;
}

function renderExperience() {
  const { heading, headline, figures, body } = site.experience;
  return `<section class="experience" id="experience">
  <div class="wrap">
    <h2>${escapeHtml(heading)}</h2>
    <p class="lead">${escapeHtml(headline)}</p>
    ${renderFigures(figures)}
    <p class="experience-body">${escapeHtml(body)}</p>
  </div>
</section>`;
}

function renderAbout() {
  const { heading, lead, skills, facts } = site.about;
  return `<section class="about" id="about">
  <div class="wrap">
    <h2>${escapeHtml(heading)}</h2>
    <p class="about-lead">${escapeHtml(lead)}</p>
  </div>
  <div class="shelf" data-shelf>
${skills
  .map(
    (row) => `    <div class="shelf-row">
      <ul>
${row
  .map(
    (s) =>
      `        <li><img src="home/skills/${s.icon}.svg" alt="${escapeHtml(s.name)}" width="116" height="116" fetchpriority="low" decoding="async"></li>`,
  )
  .join('\n')}
      </ul>
    </div>`,
  )
  .join('\n')}
  </div>
  <div class="wrap">
    <button class="shelf-toggle" type="button" aria-label="Pause the skill icons" data-shelf-toggle hidden></button>
    <div class="facts">
${facts
  .map(
    (f) => `      <div>
        <p class="fact-term">${escapeHtml(f.term)}</p>
        <h3>${escapeHtml(f.title)}</h3>
        <p>${escapeHtml(f.body)}</p>
      </div>`,
  )
  .join('\n')}
    </div>
  </div>
</section>`;
}

function renderContact() {
  const c = site.contact;
  return `<section class="contact" id="contact">
  <div class="wrap contact-inner">
    ${renderMemoji(c.memoji, 'contact-memoji', ' loading="lazy"')}
    <h2>${escapeHtml(c.heading)}</h2>
    <p class="contact-sub">${escapeHtml(c.sub)}</p>

    <div class="mail-row">
      <a class="mail" href="mailto:${escapeHtml(c.email)}" data-email="${escapeHtml(c.email)}">${escapeHtml(c.email)}</a>
      <button class="copy" type="button" id="copyMail" data-copy-label="${escapeHtml(c.copyLabel)}">${escapeHtml(c.copyLabel)}</button>
    </div>

    <div class="cta">
${c.socials
  .map(
    (s) =>
      `      <a class="more" href="${escapeHtml(s.href)}" target="_blank" rel="noopener">${escapeHtml(s.label)}</a>`,
  )
  .join('\n')}
      <a class="more" href="${escapeHtml(c.resume.href)}" download="${escapeHtml(c.resume.download)}">${escapeHtml(c.resume.label)}</a>
    </div>
  </div>
</section>`;
}

function renderHomeMain() {
  return `<main>
<section class="hero" id="top">
  <div class="wrap">
    ${renderMemoji(site.hero.memoji, 'hero-memoji', ' fetchpriority="high"')}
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

<section class="work" id="work">
  <div class="wrap">
    <h2>${escapeHtml(site.workSection.heading)}</h2>
    <p class="lead">${escapeHtml(site.workSection.lead)}</p>
    ${renderWorkPanels()}
  </div>
</section>

${renderExperience()}

${renderAbout()}

${renderContact()}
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
  const nextHtml = renderNextProject(
    study.nextProject,
    getLinkedWorkEntry(study.nextProject.slug).logoPath,
  );
  const heroClass = `tone--${tileVariantForCaseStudy(study.slug)}`;
  const vtName = viewTransitionNameForCaseStudy(study.slug);
  const { panel } = getLinkedWorkEntry(study.slug);
  const vtAttr = vtName ? ` style="view-transition-name: ${vtName}"` : '';

  const heroLinks = study.heroLinks
    .map(
      (link, i) =>
        `<a class="${i === 0 ? 'panel-main' : 'panel-more more'}" href="${escapeHtml(link.href)}" target="_blank" rel="noopener">${escapeHtml(link.label)}</a>`,
    )
    .join('\n          ');
  const stackIcons = study.stackIcons
    .map(
      (s) =>
        `<li><img src="../home/skills/${s.icon}.svg" alt="${escapeHtml(s.name)}" width="64" height="64" decoding="async"></li>`,
    )
    .join('\n        ');

  return `<main class="case-study ${heroClass}">
  <header class="cs-hero"${vtAttr}>
    <div class="wrap cs-hero-in">
      <div class="cs-hero-copy">
        <h1>${escapeHtml(study.title)}</h1>
        <p>${escapeHtml(panel.line)}</p>
        <div class="panel-links">
          ${heroLinks}
        </div>
      </div>
      ${renderPanelVisual(panel.visual, { base: '../', loading: 'eager' })}
    </div>
  </header>
  <div class="wrap">
    <section class="case-intro">
      <p class="lede">${study.introLede}</p>
      <ul class="stack-icons" aria-label="Main tools">
        ${stackIcons}
      </ul>
      <p class="stack">${study.stackLine}</p>
    </section>
  </div>

  ${sectionsHtml}

  <div class="wrap">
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
        '/src/styles/visuals.css',
        '/src/styles/experience.css',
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

# Content (copy & case studies)

Edit files here, then run `npm run dev` or `npm run build`. HTML under `index.html` and `work/*.html` is **generated** — do not edit those by hand.

| File | What to change |
|------|----------------|
| [`site.ts`](site.ts) | Name, nav, hero, experience figures, about (skill icon rows and facts), contact email/resume/socials, Memoji images, footer, optional `clarityProjectId` ([Microsoft Clarity](https://clarity.microsoft.com/)) |
| [`work.ts`](work.ts) | Home project panels in display order: `panel.line`, `size` (`wide`/`half`), `visual` (`image`, `drawing`, `rollback` or `tally`; also shown in the case-study hero), second `link`; `tileVariant` `t1`–`t4` sets the project colour on both the panel and its case-study hero |
| [`case-studies/index.ts`](case-studies/index.ts) | Registry of all case studies (`allCaseStudies`) and shared `collectPreferPngGalleryPaths` for the build |
| [`case-studies/orderflow.ts`](case-studies/orderflow.ts) | OrderFlow case study sections |
| [`case-studies/focusfleet.ts`](case-studies/focusfleet.ts) | FocusFleet case study sections |
| [`case-studies/fraud-call.ts`](case-studies/fraud-call.ts) | Fraud Detection case study sections |
| [`case-studies/folio.ts`](case-studies/folio.ts) | Folio journal case study sections |
| [`case-studies/*/assets/*.svg`](case-studies/) | `arch.svg`: diagram for a `figure` section. `logo.svg`: square tile beside the "Next project" link, set by `logoPath` in `work.ts`. Save as UTF-8 |

## Section types (case studies)

Sections in each case study file are a typed array:

| `type` | Fields |
|--------|--------|
| `prose` | `heading`, `paragraphs[]` (HTML allowed) |
| `figure` | `svgPath`, `caption` |
| `gallery` | `heading`, `rows[]` with `shots[]` and optional `layout: 'pair'`. Shot fields include `src`, dimensions, `alt`, `caption`, `ariaLabel`, optional layout/loading/fetchPriority, and optional **`preferPng: true`** (full-res PNG in gallery + lightbox; skips WebP in `optimize:images`) |
| `specs` | `rows[]` with `heading`, `body` |
| `results` | `heading`, `paragraphs[]`, optional `figures[]` (large `value` + `caption`; without them the heading is set large), `cta` (`label`, `href`) and `noteLine`. Shown as the full-width black band |
| `retro` | `heading`, `items[]` (HTML allowed) |

Each case study also sets `heroLinks` (the first is the filled button) and `stackIcons` (files in `public/home/skills/`), shown above the `stackLine` text.

Gallery shots live under `public/work/<slug>/`. Run `npm run optimize:images` (part of `prebuild`) to refresh WebP variants in `image-manifest.json` for shots without `preferPng`; `preferPng: true` shots stay PNG-only.

## Cloudflare Web Analytics

Set `cloudflareAnalyticsToken` in [`site.ts`](site.ts) to the token from Cloudflare > Web Analytics (the `token` value in its snippet). Page generation then adds the beacon script to every page. An empty or invalid token omits it.

## Microsoft Clarity

Set optional `clarityProjectId` in [`site.ts`](site.ts). At page generation, `scripts/generate-pages.mjs` injects the snippet from [`templates/partials/clarity.html`](../templates/partials/clarity.html) into the head partial when the ID is non-empty and alphanumeric. Override at build time with a non-empty `CLARITY_PROJECT_ID` env var (e.g. GitHub Actions secret). Invalid or empty IDs omit the script entirely.

## Adding a linked case study

1. Add PNGs under `public/work/<slug>/`.
2. Add `content/case-studies/<slug>.ts` + optional SVG assets.
3. Add a linked entry in `content/work.ts`.
4. Run `npm run generate:pages` (or `npm run dev`).

Nav, footer, lightbox, and home tile markup update automatically.

## Skill icons

The moving rows in About come from `about.skills` in [`site.ts`](site.ts): one array per row, each entry a `name` (alt text, and the label shown on hover or tap) and an `icon` (a file in [`public/home/skills/`](../public/home/skills/), without `.svg`). Each SVG is a full square tile, 100×100; CSS rounds the corners. Keep rows at about nine icons or more so the loop fills wide screens.

Logo artwork: [Devicon](https://github.com/devicons/devicon) (MIT), [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0) and [LobeHub Icons](https://github.com/lobehub/lobe-icons) (MIT) for LangChain and LlamaIndex. SQL, RAG, RL environments and the terminal are drawn for this site. Logos remain trademarks of their owners.

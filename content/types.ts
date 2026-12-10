export type NavLink = { label: string; href: string };

export type SiteConfig = {
  name: string;
  /** Absolute production URL with trailing slash; used for canonical and share (Open Graph) links. */
  url: string;
  /** Share card for link previews (LinkedIn, Slack, X). Path is relative to the site base. */
  ogImage: { path: string; alt: string; width: number; height: number };
  titleTemplate: (page: string) => string;
  homeTitle: string;
  metaDescription: string;
  nav: NavLink[];
  hero: {
    lines: [string, string];
    sub: string;
    ctaPrimary: { label: string; href: string };
    ctaSecondary: { label: string; href: string };
  };
  statement: string;
  workSection: { heading: string; lead: string };
  about: {
    heading: string;
    /** Optional headshot shown above the About heading. */
    portrait?: { src: string; alt: string; width: number; height: number };
    /** Accordion rows (Experience, Skills, Education, Community). */
    accordion: AboutAccordionRow[];
  };
  contact: {
    heading: string;
    sub: string;
    email: string;
    copyLabel: string;
    socials: { label: string; href: string; external?: boolean; download?: string }[];
  };
  footer: { copyright: string; tagline: string };
  /** Microsoft Clarity project ID (Setup → Get tracking code). Omit or leave empty to disable. */
  clarityProjectId?: string;
};

export type AboutAccordionRowBase = {
  /** Stable id for aria-controls / panel id (e.g. `exp`). */
  id: string;
  name: string;
  hint: string;
  /** When true, row starts expanded (Experience by default). */
  defaultOpen?: boolean;
};

export type AboutAccordionRow =
  | (AboutAccordionRowBase & {
      kind: 'experience';
      headline: string;
      figures: { value: string; caption: string }[];
      body: string;
    })
  | (AboutAccordionRowBase & {
      kind: 'skills';
      groups: { term: string; chips: string[] }[];
    })
  | (AboutAccordionRowBase & {
      kind: 'prose';
      headline: string;
      figureValue?: string;
      figureCaption?: string;
      body: string;
    });

export type WorkTileVariant = 't1' | 't2' | 't3' | 't4';

export type WalletColorway = 'c-graphite' | 'c-blue' | 'c-red' | 'c-titanium';

export type WorkWalletMeta = {
  listLine: string;
  cardDesc: string;
  tags: string[];
  categoryLabel: string;
  markLetter: string;
  colorway: WalletColorway;
  cardSuffix: string;
};

export type WorkEntry =
  | {
      kind: 'link';
      slug: string;
      title: string;
      blurb: string;
      href: string;
      tileVariant: WorkTileVariant;
      viewTransitionName: string;
      scrollTargetTile: string;
      wallet: WorkWalletMeta;
    }
  | {
      kind: 'static';
      title: string;
      blurb: string;
      tileVariant: WorkTileVariant;
      note: string;
    };

export type CaseStudyMeta = {
  slug: string;
  title: string;
  description: string;
  introLede: string;
  stackLine: string;
  githubUrl?: string;
  extraFooterLinks?: { label: string; href: string }[];
  nextProject: { slug: string; title: string; desc: string };
};

export type GalleryShot = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  ariaLabel: string;
  layout?: 'hero' | 'wide';
  fetchPriority?: 'high';
  loading?: 'lazy';
  /** When true: full PNG in gallery + lightbox; optimize-images skips WebP. Omit/false to use manifest WebP when available. */
  preferPng?: boolean;
};

export type CaseStudySection =
  | { type: 'prose'; heading: string; paragraphs: string[] }
  | { type: 'figure'; svgPath: string; caption: string }
  | {
      type: 'gallery';
      heading: string;
      rows: { layout?: 'pair'; shots: GalleryShot[] }[];
    }
  | { type: 'specs'; rows: { heading: string; body: string }[] }
  | {
      type: 'results';
      heading: string;
      metric: string;
      paragraphs: string[];
      noteLine?: string;
    }
  | { type: 'retro'; heading: string; items: string[] };

export type CaseStudyContent = CaseStudyMeta & { sections: CaseStudySection[] };

/** Static Memoji sticker (transparent). Path is relative to `public/`. */
export type MemojiImage = { src: string; alt: string; width: number; height: number };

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
    memoji: MemojiImage;
    lines: [string, string];
    sub: string;
    ctaPrimary: { label: string; href: string };
    ctaSecondary: { label: string; href: string };
  };
  workSection: { heading: string; lead: string };
  experience: {
    heading: string;
    headline: string;
    figures: Figure[];
    body: string;
  };
  about: {
    heading: string;
    lead: string;
    /** Rows of the moving icon shelf. `icon` is a file in public/home/skills/, without .svg. */
    skills: { name: string; icon: string }[][];
    facts: { term: string; title: string; body: string }[];
  };
  contact: {
    heading: string;
    sub: string;
    email: string;
    copyLabel: string;
    memoji: MemojiImage;
    resume: { label: string; href: string; download: string };
    socials: { label: string; href: string }[];
  };
  footer: { copyright: string; tagline: string };
  /** Microsoft Clarity project ID (Setup → Get tracking code). Omit or leave empty to disable. */
  clarityProjectId?: string;
  /** Cloudflare Web Analytics token. Omit or leave empty to disable. */
  cloudflareAnalyticsToken?: string;
};

export type WorkTileVariant = 't1' | 't2' | 't3' | 't4';

/** What fills a home project panel: a cropped screenshot, or a small drawing. Also shown in the case-study hero. */
export type WorkPanelVisual =
  | { kind: 'image'; src: string; alt: string; width: number; height: number }
  | { kind: 'rollback'; label: string; steps: [string, string, string]; undo: [string, string]; note: string }
  | { kind: 'drawing'; svgPath: string; alt: string }
  | {
      kind: 'tally';
      value: string;
      label: string;
      /** One bar per test item; the missed ones are drawn hollow. */
      rows: { label: string; result: string; total: number; missed: number }[];
    };

export type WorkPanel = {
  /** One plain sentence. */
  line: string;
  /** `wide` spans the grid; `half` sits beside its neighbour. */
  size: 'wide' | 'half';
  visual: WorkPanelVisual;
  link: { label: string; href: string };
};

export type WorkEntry =
  | {
      kind: 'link';
      slug: string;
      title: string;
      blurb: string;
      href: string;
      tileVariant: WorkTileVariant;
      /** Square SVG tile shown beside this project's "Next project" link. */
      logoPath: string;
      viewTransitionName: string;
      scrollTargetTile: string;
      panel: WorkPanel;
    }
  | {
      kind: 'static';
      title: string;
      blurb: string;
      tileVariant: WorkTileVariant;
      note: string;
    };

/** A large number with a short caption under it. */
export type Figure = { value: string; caption: string };

export type CaseStudyMeta = {
  slug: string;
  title: string;
  description: string;
  introLede: string;
  stackLine: string;
  /** Icon tiles above the stack line. `icon` is a file in public/home/skills/, without .svg. */
  stackIcons: { name: string; icon: string }[];
  /** Hero links: the first is the filled button. */
  heroLinks: { label: string; href: string }[];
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
      /** Large numbers. Without them, the heading itself is set large. */
      figures?: Figure[];
      cta?: { label: string; href: string };
      paragraphs: string[];
      noteLine?: string;
    }
  | { type: 'retro'; heading: string; items: string[] };

export type CaseStudyContent = CaseStudyMeta & { sections: CaseStudySection[] };

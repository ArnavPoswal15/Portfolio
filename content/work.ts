import type { WorkEntry } from './types';

export const workEntries: WorkEntry[] = [
  {
    kind: 'link',
    slug: 'orderflow',
    title: 'OrderFlow',
    blurb:
      'An order platform built as three independent services that coordinate through Kafka. If a payment fails, stock is released and the customer is refunded automatically.',
    href: 'work/orderflow.html',
    tileVariant: 't1',
    logoPath: 'content/case-studies/orderflow/assets/logo.svg',
    viewTransitionName: 'orderflow',
    scrollTargetTile: 'orderflow',
    panel: {
      line: 'When a payment fails, the order undoes itself. Three services, coordinating through Kafka.',
      size: 'wide',
      visual: {
        kind: 'rollback',
        label: 'How OrderFlow recovers from a failed payment',
        steps: ['Order placed', 'Stock reserved', 'Payment fails'],
        undo: ['Stock released', 'Customer refunded'],
        note: 'Rolled back automatically',
      },
      link: { label: 'GitHub', href: 'https://github.com/ArnavPoswal15/orderflow-platform' },
    },
  },
  {
    kind: 'link',
    slug: 'focusfleet',
    title: 'FocusFleet',
    blurb:
      'Driver fatigue from a live camera—MediaPipe geometry, debounced drowsy states, session logs—rebuilt from Gradio into Next.js + FastAPI. Try it on Hugging Face.',
    href: 'work/focusfleet.html',
    tileVariant: 't2',
    logoPath: 'content/case-studies/focusfleet/assets/logo.svg',
    viewTransitionName: 'focusfleet',
    scrollTargetTile: 'focusfleet',
    panel: {
      line: 'Watches a driver’s eyes, and knows a blink from sleep.',
      size: 'half',
      visual: {
        kind: 'drawing',
        svgPath: 'content/case-studies/focusfleet/assets/blink.svg',
        alt: 'Drawing of how FocusFleet reads eye openness: a blink dips below the threshold and recovers, while eyes shut for two seconds are marked drowsy',
      },
      link: {
        label: 'Live demo',
        href: 'https://huggingface.co/spaces/ArnavPoswal15/FocusFleet',
      },
    },
  },
  {
    kind: 'link',
    slug: 'folio',
    title: 'Folio',
    blurb:
      'A book-like journal—page curls, Apple Pencil ink, cross-device Firestore sync, and Groq-backed dictation. Live on Google AI Studio.',
    href: 'work/folio.html',
    tileVariant: 't4',
    logoPath: 'content/case-studies/folio/assets/logo.svg',
    viewTransitionName: 'folio',
    scrollTargetTile: 'folio',
    panel: {
      line: 'A journal that opens, and turns, like a real book.',
      size: 'half',
      visual: {
        kind: 'image',
        src: 'home/folio.webp',
        alt: 'Folio journal open to a handwritten entry on dark, dotted paper',
        width: 1300,
        height: 867,
      },
      link: { label: 'Open the app', href: 'https://folio-journal-book.ai.studio/' },
    },
  },
  {
    kind: 'link',
    slug: 'fraud-call',
    title: 'Fraud Detection',
    blurb:
      'A transformer-based system that reads context in text and speech to catch fraud. It reached about 95% accuracy on held-out call transcripts.',
    href: 'work/fraud-call.html',
    tileVariant: 't3',
    logoPath: 'content/case-studies/fraud-call/assets/logo.svg',
    viewTransitionName: 'fraud-call',
    scrollTargetTile: 'fraud-call',
    panel: {
      line: 'Reads a call transcript and decides whether it is a scam.',
      size: 'wide',
      visual: {
        kind: 'tally',
        value: '95%',
        label: 'accurate on 21 recordings it was never trained on',
        rows: [
          { label: 'Scam calls', result: '10 of 10 caught', total: 10, missed: 0 },
          { label: 'Normal calls', result: '10 of 11 cleared', total: 11, missed: 1 },
        ],
      },
      link: { label: 'GitHub', href: 'https://github.com/ArnavPoswal15/Fraud-Call-Detection' },
    },
  },
];

export type WorkTileId = 'orderflow' | 'focusfleet' | 'fraud-call' | 'folio';

export const linkedWorkSlugs: WorkTileId[] = [
  'orderflow',
  'focusfleet',
  'fraud-call',
  'folio',
];

export function getLinkedWorkEntry(slug: WorkTileId) {
  const entry = workEntries.find((e) => e.kind === 'link' && e.slug === slug);
  if (entry?.kind === 'link') return entry;
  throw new Error(`Missing work entry for slug: ${slug}`);
}

export function caseStudyPrefetchHrefs(): string[] {
  return workEntries
    .filter((e): e is Extract<WorkEntry, { kind: 'link' }> => e.kind === 'link')
    .map((e) => e.href);
}
import { initAboutAccordion } from './about-accordion';
import { initAnimations } from './animations';
import { initHeroParticles } from './hero-particles';
import { initInteractions } from './interactions';
import { initPrefetch } from './prefetch';
import { initCopyEmail } from './ui/copy-email';
import { initWorkWallet } from './work-wallet';

document.querySelectorAll('[data-split]').forEach((el) => {
  const words = (el.textContent ?? '').trim().split(/\s+/).filter(Boolean);
  const frag = document.createDocumentFragment();
  words.forEach((word, i) => {
    if (i > 0) frag.append(' ');
    const span = document.createElement('span');
    span.className = 'w';
    span.textContent = word;
    frag.append(span);
  });
  el.replaceChildren(frag);
});

initInteractions();
initAboutAccordion();
initWorkWallet();
initAnimations();
initHeroParticles();
initPrefetch();
initCopyEmail();

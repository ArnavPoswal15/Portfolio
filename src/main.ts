import { initAboutAccordion } from './about-accordion';
import { initAnimations } from './animations';
import { initHeroParticles } from './hero-particles';
import { initInteractions } from './interactions';
import { initPrefetch } from './prefetch';
import { initCopyEmail } from './ui/copy-email';
import { initWorkWallet } from './work-wallet';

document.querySelectorAll('[data-split]').forEach((el) => {
  const text = el.textContent?.trim() ?? '';
  el.innerHTML = text
    .split(/\s+/)
    .map((w) => `<span class="w">${w}</span>`)
    .join(' ');
});

initInteractions();
initAboutAccordion();
initWorkWallet();
initAnimations();
initHeroParticles();
initPrefetch();
initCopyEmail();

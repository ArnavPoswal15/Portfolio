/** Independent expand/collapse for About accordion rows. */
export function initAboutAccordion(): void {
  const heads = document.querySelectorAll<HTMLButtonElement>('.about .acc-head');
  if (!heads.length) return;

  heads.forEach((btn) => {
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
    });
  });
}

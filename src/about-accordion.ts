/** Independent expand/collapse for About accordion rows. Closed panels are `inert` so screen readers skip them. */
export function initAboutAccordion(): void {
  const heads = document.querySelectorAll<HTMLButtonElement>('.about .acc-head');
  if (!heads.length) return;

  heads.forEach((btn) => {
    const panelId = btn.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;

    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      if (panel) panel.inert = !open;
    });
  });
}

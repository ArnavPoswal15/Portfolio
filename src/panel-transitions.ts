/**
 * The home page's one signature motion: the project panel you open grows into the
 * matching case-study hero (same colour, same `view-transition-name`).
 * Only the opened panel is named, so the others don't float above the transition.
 */
export function initPanelTransitions(): void {
  const panels = document.querySelectorAll<HTMLElement>('.panel[data-vt]');

  panels.forEach((panel) => {
    panel.querySelector('a[data-work-tile]')?.addEventListener('click', () => {
      panels.forEach((other) => {
        other.style.viewTransitionName = other === panel ? (panel.dataset.vt ?? '') : '';
      });
    });
  });

  // Restored from the back/forward cache: drop the name so the next click starts clean.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) panels.forEach((panel) => (panel.style.viewTransitionName = ''));
  });
}

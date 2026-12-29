const COPIES = 4;

/** Turns the About skill rows into endless loops and wires the pause button. */
export function initSkillsShelf(): void {
  const shelf = document.querySelector<HTMLElement>('[data-shelf]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-shelf-toggle]');
  if (!shelf || !toggle) return;

  shelf.querySelectorAll('.shelf-row').forEach((row) => {
    const list = row.querySelector('ul');
    if (!list) return;
    for (let i = 1; i < COPIES; i++) {
      const copy = list.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      row.append(copy);
    }
  });
  shelf.classList.add('is-moving');

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const paused = shelf.classList.toggle('is-paused');
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play the skill icons' : 'Pause the skill icons');
  });
}

/** Usual tooltip wait before the first label; after that, neighbouring icons answer at once. */
const DWELL_MS = 500;
/** Long enough to cross the gap between two icons without the label blinking. */
const GRACE_MS = 140;
/** How long a tapped label stays on a touch screen. */
const TOUCH_MS = 2000;
const EDGE = 8;
const NAV_HEIGHT = 52;

/**
 * Names the skill icons on hover or tap, like labels in the macOS Dock.
 * The row being read holds still. Screen readers already get each name from the image alt.
 */
export function initSkillLabels(): void {
  const shelf = document.querySelector<HTMLElement>('[data-shelf]');
  if (!shelf) return;

  const label = document.createElement('div');
  label.className = 'skill-label';
  label.setAttribute('aria-hidden', 'true');
  document.body.append(label);

  let timer = 0;
  let heldRow: Element | null = null;
  let x = 0;
  let y = 0;
  let touch = false;

  const isOpen = (): boolean => label.classList.contains('is-open');

  const holdRow = (row: Element | null): void => {
    if (row === heldRow) return;
    heldRow?.classList.remove('is-held');
    row?.classList.add('is-held');
    heldRow = row;
  };

  const hide = (): void => {
    window.clearTimeout(timer);
    label.classList.remove('is-open');
    holdRow(null);
  };

  const show = (icon: Element | null | undefined): void => {
    window.clearTimeout(timer);
    const name = icon?.querySelector('img')?.alt;
    if (!icon || !name) {
      hide();
      return;
    }
    holdRow(icon.closest('.shelf-row'));
    label.textContent = name;

    // Point at the part of the icon that shows; the shelf clips icons at its ends.
    const box = icon.getBoundingClientRect();
    const clip = shelf.getBoundingClientRect();
    const middle = (Math.max(box.left, clip.left) + Math.min(box.right, clip.right)) / 2;
    const { offsetWidth: width, offsetHeight: height } = label;
    const furthest = document.documentElement.clientWidth - width - EDGE;
    const left = Math.max(EDGE, Math.min(middle - width / 2, furthest));
    const above = box.top - height - 12;
    const below = above < NAV_HEIGHT;

    label.classList.toggle('is-below', below);
    label.style.left = `${left}px`;
    label.style.top = `${below ? box.bottom + 12 : above}px`;
    label.style.setProperty('--tail', `${middle - left}px`);
    label.classList.add('is-open');
  };

  shelf.addEventListener('pointermove', (event) => {
    x = event.clientX;
    y = event.clientY;
  });

  shelf.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    const icon = (event.target as Element).closest('li');
    if (!icon) return;
    x = event.clientX;
    y = event.clientY;
    window.clearTimeout(timer);
    if (isOpen()) {
      show(icon);
      return;
    }
    // The row keeps moving while we wait, so name whichever icon ends up under the cursor.
    timer = window.setTimeout(() => {
      const target = document.elementFromPoint(x, y)?.closest('li');
      show(target && shelf.contains(target) ? target : null);
    }, DWELL_MS);
  });

  shelf.addEventListener('pointerout', (event) => {
    if (event.pointerType === 'touch') return;
    const next = event.relatedTarget;
    if (next instanceof Element && shelf.contains(next) && next.closest('li')) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(hide, GRACE_MS);
  });

  document.addEventListener('pointerdown', (event) => {
    touch = event.pointerType === 'touch';
    if (isOpen() && !shelf.contains(event.target as Node)) hide();
  });

  shelf.addEventListener('click', (event) => {
    if (!touch) return;
    show((event.target as Element).closest('li'));
    if (isOpen()) timer = window.setTimeout(hide, TOUCH_MS);
  });

  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('resize', hide);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
}

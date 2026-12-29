/** Saved light/dark choice. Until there is one, the site follows the device setting. */
export const THEME_KEY = 'portfolio:theme';

type Theme = 'light' | 'dark';

/** Used when storage is blocked, so the switch still works on the current page. */
let unsavedChoice: Theme | null = null;

function chosenTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* storage blocked */
  }
  return unsavedChoice;
}

function currentTheme(): Theme {
  return (
    chosenTheme() ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );
}

/** Runs in <head> (page-bootstrap) before first paint, then again whenever the theme can change. */
export function applyTheme(): void {
  document.documentElement.dataset.theme = currentTheme();
}

function chooseTheme(theme: Theme): void {
  unsavedChoice = null;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    unsavedChoice = theme;
  }
}

/** Short crossfade; instant when unsupported or when reduced motion is on. */
function withFade(update: () => void): void {
  const instant =
    !('startViewTransition' in document) ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (instant) {
    update();
    return;
  }
  const root = document.documentElement;
  root.classList.add('theme-switching');
  const transition = document.startViewTransition(update);
  transition.ready.catch(() => {});
  void transition.finished.catch(() => {}).then(() => root.classList.remove('theme-switching'));
}

export function initThemeToggle(): void {
  const button = document.querySelector<HTMLButtonElement>('.theme-toggle');

  const refresh = (): void => {
    applyTheme();
    button?.setAttribute(
      'aria-label',
      currentTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
    );
  };

  refresh();
  button?.addEventListener('click', () => {
    chooseTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    withFade(refresh);
  });

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refresh);
  // Another tab changed it, or browser Back restored a page from before the change.
  window.addEventListener('storage', refresh);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refresh();
  });
}

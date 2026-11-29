/**
 * Hero headline disintegration: the cursor shatters the headline into 1px particles
 * that drift and spring back. The real DOM text is never altered; a transparent canvas
 * on top only covers the pixels that broke off and draws them as particles.
 */

// Tuning
const RADIUS = 44; // css px around the cursor that shatters
const FORCE = 6; // outward push at the cursor centre
const SPRING = 0.038; // pull back to the letter once the hold time ends
const DRAG = 0.96; // per-frame velocity kept while drifting
const DAMP = 0.86; // per-frame velocity kept while springing home
const POINTER_DECAY = 0.8; // per-frame decay of cursor velocity influence
const HOLD_MIN = 0.25; // seconds a particle drifts before heading home
const HOLD_RANGE = 0.7;
const HEAT_DECAY = 1.5; // ember colour fades at this rate per second
const HEAT_COLOR = '#e4572e';
const HEAT_THRESHOLD = 0.45;
const ALPHA_MIN = 40; // coverage (0-255) above which a pixel becomes a particle
const SETTLE_POS = 0.3;
const SETTLE_VEL = 0.05;
const MIN_INTRO_MS = 1900; // wait for the headline mask animation to finish
const RESIZE_DEBOUNCE_MS = 150;
const IDLE = -1e4; // cursor position when absent

const R2 = RADIUS * RADIUS;

interface Word {
  text: string;
  color: string;
  font: string;
  letterSpacing: string;
  x: number;
  y: number;
  baseline: number;
}

interface Field {
  w: number;
  h: number;
  count: number;
  hx: Int16Array; // home x/y
  hy: Int16Array;
  hc: Uint8Array; // colour index
  grid: Int32Array; // pixel -> particle id, or -1
  colors: string[];
}

/** Read each word's real rendered box so wrapping, centring and tracking match the DOM exactly. */
function measureWords(h1: HTMLElement, scale: number): Word[] {
  const hr = h1.getBoundingClientRect();
  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) return [];
  const range = document.createRange();
  const words: Word[] = [];

  h1.querySelectorAll<HTMLElement>('.line>span').forEach((span) => {
    const node = span.firstChild;
    if (node?.nodeType !== Node.TEXT_NODE) return;
    const cs = getComputedStyle(span);
    const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    probe.font = font;
    const m = probe.measureText('Hg');
    const asc = m.fontBoundingBoxAscent;
    const desc = m.fontBoundingBoxDescent;
    const letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;

    for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const r = range.getClientRects()[0];
      if (!r) continue;
      const h = r.height / scale;
      words.push({
        text: match[0],
        color: cs.color,
        font,
        letterSpacing,
        x: (r.left - hr.left) / scale,
        y: (r.top - hr.top) / scale,
        baseline: asc && desc ? (h * asc) / (asc + desc) : h * 0.8,
      });
    }
  });
  return words;
}

function parseRgb(color: string): number[] {
  return (color.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number);
}

/** Rasterise the words, then turn every covered css pixel into a particle home. */
function sampleField(base: HTMLCanvasElement, words: Word[], w: number, h: number, dpr: number): Field {
  const bg = base.getContext('2d', { willReadFrequently: true });
  if (!bg) throw new Error('2d context unavailable');
  bg.setTransform(dpr, 0, 0, dpr, 0, 0);
  bg.clearRect(0, 0, w, h);
  bg.textBaseline = 'alphabetic';

  const colors = [...new Set(words.map((l) => l.color))];
  const rgb = colors.map(parseRgb);
  for (const l of words) {
    bg.font = l.font;
    if ('letterSpacing' in bg) (bg as unknown as { letterSpacing: string }).letterSpacing = l.letterSpacing;
    bg.fillStyle = l.color;
    bg.fillText(l.text, l.x, l.y + l.baseline);
  }

  const bw = base.width;
  const bh = base.height;
  const data = bg.getImageData(0, 0, bw, bh).data;
  const grid = new Int32Array(w * h).fill(-1);
  const xs: number[] = [];
  const ys: number[] = [];
  const cs: number[] = [];

  for (let y = 0; y < h; y++) {
    const row = Math.min(Math.round(y * dpr), bh - 1) * bw;
    for (let x = 0; x < w; x++) {
      const o = (row + Math.min(Math.round(x * dpr), bw - 1)) * 4;
      if (data[o + 3] <= ALPHA_MIN) continue;
      let best = 0;
      let bestDist = Infinity;
      rgb.forEach(([r, g, b], ci) => {
        const d = (data[o] - r) ** 2 + (data[o + 1] - g) ** 2 + (data[o + 2] - b) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = ci;
        }
      });
      grid[y * w + x] = xs.length;
      xs.push(x);
      ys.push(y);
      cs.push(best);
    }
  }

  return {
    w,
    h,
    count: xs.length,
    hx: Int16Array.from(xs),
    hy: Int16Array.from(ys),
    hc: Uint8Array.from(cs),
    grid,
    colors,
  };
}

export function initHeroParticles(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const h1 = document.querySelector<HTMLElement>('.hero h1');
  if (!h1) return;
  const headline: HTMLElement = h1;
  const hero = headline.closest('.hero') ?? document.body;

  const startedAt = performance.now();
  let state: 'idle' | 'building' | 'ready' = 'idle';

  let cv: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let base: HTMLCanvasElement | null = null;
  let dpr = 1;
  let scale = 1; // css transform scale of the hero (scroll-linked), so pointer maths stays in layout px
  let f: Field;

  // Per-particle simulation state; `active` holds only particles currently displaced.
  let slot: Int32Array; // particle -> index in `active`, or -1
  let active: number[] = [];
  let px: Float32Array, py: Float32Array, vx: Float32Array, vy: Float32Array;
  let hold: Float32Array, heat: Float32Array, seedA: Float32Array, seedB: Float32Array;

  let mx = IDLE;
  let my = IDLE;
  let pvx = 0;
  let pvy = 0;
  let running = false;
  let last = 0;
  let bgColor = '#000';

  function build(): void {
    scale = headline.offsetWidth ? headline.getBoundingClientRect().width / headline.offsetWidth : 1;
    const words = measureWords(headline, scale);
    if (!words.length) return;

    const w = Math.ceil(headline.offsetWidth);
    const h = Math.ceil(headline.offsetHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (!cv || !base) {
      cv = document.createElement('canvas');
      cv.className = 'hero-particles';
      cv.setAttribute('aria-hidden', 'true');
      headline.appendChild(cv);
      ctx = cv.getContext('2d');
      base = document.createElement('canvas');
    }
    cv.width = base.width = Math.round(w * dpr);
    cv.height = base.height = Math.round(h * dpr);
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;

    f = sampleField(base, words, w, h, dpr);
    const n = f.count;
    slot = new Int32Array(n).fill(-1);
    px = new Float32Array(n);
    py = new Float32Array(n);
    vx = new Float32Array(n);
    vy = new Float32Array(n);
    hold = new Float32Array(n);
    heat = new Float32Array(n);
    seedA = Float32Array.from({ length: n }, Math.random);
    seedB = Float32Array.from({ length: n }, Math.random);
    active = [];
    state = 'ready';
  }

  function activate(i: number): void {
    slot[i] = active.length;
    active.push(i);
    px[i] = f.hx[i];
    py[i] = f.hy[i];
    vx[i] = vy[i] = 0;
  }

  function release(i: number): void {
    const s = slot[i];
    const tail = active[active.length - 1];
    active[s] = tail;
    slot[tail] = s;
    active.pop();
    slot[i] = -1;
  }

  /** Wake every particle inside the cursor radius. */
  function wakeNearCursor(): void {
    const x0 = Math.max(0, Math.floor(mx - RADIUS));
    const x1 = Math.min(f.w - 1, Math.ceil(mx + RADIUS));
    const y0 = Math.max(0, Math.floor(my - RADIUS));
    const y1 = Math.min(f.h - 1, Math.ceil(my + RADIUS));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = f.grid[y * f.w + x];
        if (i < 0 || slot[i] >= 0) continue;
        const dx = x - mx;
        const dy = y - my;
        if (dx * dx + dy * dy < R2) activate(i);
      }
    }
  }

  function step(dt: number): void {
    const s = dt * 60;
    const drag = DRAG ** s;
    const damp = DAMP ** s;

    for (let k = active.length - 1; k >= 0; k--) {
      const i = active[k];
      const dx = px[i] - mx;
      const dy = py[i] - my;
      const d2 = dx * dx + dy * dy;

      if (d2 < R2) {
        // cursor shatters the particle
        const d = Math.sqrt(d2) || 1;
        const fall = 1 - d / RADIUS;
        const a = FORCE * fall * (0.35 + seedA[i]) * 0.5 * s;
        vx[i] += (dx / d) * a + (Math.random() - 0.5) * a * 0.8 + pvx * 0.05 * fall;
        vy[i] += (dy / d) * a + (Math.random() - 0.5) * a * 0.8 + pvy * 0.05 * fall;
        hold[i] = HOLD_MIN + seedB[i] * HOLD_RANGE;
        heat[i] = 1;
      }

      if (hold[i] > 0) {
        // drifting as dust, no pull home yet
        hold[i] -= dt;
        vx[i] = vx[i] * drag + (Math.random() - 0.5) * 0.25 * s;
        vy[i] = vy[i] * drag + (Math.random() - 0.5) * 0.25 * s - 0.02 * s;
      } else {
        // spring back into the letter
        vx[i] = (vx[i] + (f.hx[i] - px[i]) * SPRING * s) * damp;
        vy[i] = (vy[i] + (f.hy[i] - py[i]) * SPRING * s) * damp;
      }

      px[i] += vx[i] * s;
      py[i] += vy[i] * s;
      heat[i] = Math.max(0, heat[i] - dt * HEAT_DECAY);

      const settled =
        hold[i] <= 0 &&
        d2 >= R2 &&
        Math.abs(px[i] - f.hx[i]) < SETTLE_POS &&
        Math.abs(py[i] - f.hy[i]) < SETTLE_POS &&
        Math.abs(vx[i]) < SETTLE_VEL &&
        Math.abs(vy[i]) < SETTLE_VEL;
      if (settled) release(i);
    }
  }

  function render(): void {
    if (!ctx || !cv) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // The DOM text stays; paint the hero background over the pixels that broke off.
    ctx.fillStyle = bgColor;
    for (const i of active) ctx.fillRect(f.hx[i] - 1, f.hy[i] - 1, 3, 3);

    let fill = '';
    for (const i of active) {
      const ox = px[i] - f.hx[i];
      const oy = py[i] - f.hy[i];
      const away = Math.min(Math.hypot(ox, oy) / (RADIUS * 1.2), 1);
      const color = heat[i] > HEAT_THRESHOLD ? HEAT_COLOR : f.colors[f.hc[i]];
      if (color !== fill) {
        ctx.fillStyle = color;
        fill = color;
      }
      ctx.globalAlpha = 1 - 0.75 * away;
      ctx.fillRect(px[i], py[i], 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function frame(dt: number): void {
    pvx *= POINTER_DECAY ** (dt * 60);
    pvy *= POINTER_DECAY ** (dt * 60);
    if (mx > IDLE / 10) wakeNearCursor();
    step(dt);
    render();
  }

  function loop(now: number): void {
    frame(Math.min((now - last) / 1000, 0.05));
    last = now;
    if (active.length || mx > IDLE / 10) requestAnimationFrame(loop);
    else running = false;
  }

  function kick(): void {
    if (running) return;
    running = true;
    last = performance.now();
    bgColor = getComputedStyle(hero).backgroundColor; // re-read so theme changes apply
    requestAnimationFrame(loop);
  }

  function ensureBuilt(): void {
    if (state !== 'idle' || performance.now() - startedAt < MIN_INTRO_MS) return;
    state = 'building';
    const run = () => build();
    if (document.fonts?.ready) document.fonts.ready.then(run, run);
    else run();
  }

  function track(e: PointerEvent): void {
    ensureBuilt();
    if (state !== 'ready') return;
    const r = headline.getBoundingClientRect();
    mx = (e.clientX - r.left) / scale;
    my = (e.clientY - r.top) / scale;
    pvx = e.movementX || 0;
    pvy = e.movementY || 0;
    kick();
  }

  const leave = () => {
    mx = my = IDLE;
  };

  headline.addEventListener('pointermove', track);
  headline.addEventListener('pointerdown', track);
  headline.addEventListener('pointerleave', leave);
  headline.addEventListener('pointercancel', leave);
  headline.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') leave();
  });

  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (state === 'ready') build();
    }, RESIZE_DEBOUNCE_MS);
  });
}

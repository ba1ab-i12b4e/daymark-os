/* ==========================================================================
   graphics.js: the Dashboard's small drawings (SVG).
     bezel(pct, animate)  the compass-style ring that fills as XP builds
     ring(pct)            a small progress ring for goals
     weekChart(days)      seven bars, one per day
   ========================================================================== */

const NS = 'http://www.w3.org/2000/svg';

function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const c of children) if (c) node.append(c);
  return node;
}

const TICKS = 72;

/* 72 tick marks around a circle, like a compass or watch bezel. The first
   `pct`% light up in the accent colour, clockwise from the top. */
export function bezel(pct, animate) {
  const lit = Math.round((Math.max(0, Math.min(100, pct)) / 100) * TICKS);
  const ticks = [];
  for (let i = 0; i < TICKS; i++) {
    const major = i % 6 === 0;
    const angle = (i * 360) / TICKS;
    const tick = svg('line', {
      x1: 110, y1: major ? 14 : 18, x2: 110, y2: 6,
      transform: `rotate(${angle} 110 110)`,
      class: `bezel__tick${major ? ' is-major' : ''}${i < lit ? ' is-lit' : ''}`,
      style: `--i: ${i}`,
    });
    ticks.push(tick);
  }
  return svg('svg', { viewBox: '0 0 220 220', class: `bezel${animate ? ' bezel--animate' : ''}`, 'aria-hidden': 'true', focusable: 'false' },
    svg('circle', { cx: 110, cy: 110, r: 80, class: 'bezel__disc' }), ...ticks);
}

export function ring(pct) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return svg('svg', { viewBox: '0 0 48 48', class: 'ring', role: 'img', 'aria-label': `${pct}% complete` },
    svg('circle', { cx: 24, cy: 24, r, class: 'ring__track' }),
    svg('circle', { cx: 24, cy: 24, r, class: 'ring__fill', 'stroke-dasharray': `${(c * pct) / 100} ${c}`, transform: 'rotate(-90 24 24)' }));
}

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/* days = [{ date: 'YYYY-MM-DD', earned: number }] oldest first. */
export function weekChart(days) {
  const max = Math.max(10, ...days.map((d) => d.earned));
  const bars = days.map((d, i) => {
    const h = Math.round((d.earned / max) * 70);
    const x = 8 + i * 38;
    const letter = LETTERS[new Date(d.date + 'T12:00:00').getDay()];
    const last = i === days.length - 1;
    return svg('g', { class: `chart__col${last ? ' is-today' : ''}` },
      svg('rect', { x, y: 12, width: 26, height: 70, rx: 8, class: 'chart__slot' }),
      d.earned > 0 ? svg('rect', { x, y: 82 - Math.max(h, 6), width: 26, height: Math.max(h, 6), rx: 8, class: 'chart__bar' }) : null,
      (() => { const t = svg('text', { x: x + 13, y: 100, 'text-anchor': 'middle', class: 'chart__label' }); t.textContent = letter; return t; })(),
      d.earned > 0 ? (() => { const t = svg('text', { x: x + 13, y: 8, 'text-anchor': 'middle', class: 'chart__value' }); t.textContent = String(d.earned); return t; })() : null);
  });
  return svg('svg', { viewBox: '0 0 280 108', class: 'chart', role: 'img', 'aria-label': `XP earned each day for the last 7 days: ${days.map((d) => d.earned).join(', ')}` }, ...bars);
}

/* Big ring with the percentage in the middle (Life progress). */
export function lifeRing(pct) {
  const r = 54, c = 2 * Math.PI * r;
  const wrap = document.createElement('div');
  wrap.className = 'lifering';
  wrap.append(svg('svg', { viewBox: '0 0 130 130', class: 'lifering__svg', role: 'img', 'aria-label': `Overall progress ${pct}%` },
    svg('circle', { cx: 65, cy: 65, r, class: 'lifering__track' }),
    svg('circle', { cx: 65, cy: 65, r, class: 'lifering__fill', 'stroke-dasharray': `${(c * pct) / 100} ${c}`, transform: 'rotate(-90 65 65)' })));
  const label = document.createElement('div');
  label.className = 'lifering__label';
  label.textContent = `${pct}%`;
  wrap.append(label);
  return wrap;
}

/* Focus emblem for Today's focus: rings and an arrowhead. */
export function emblem() {
  return svg('svg', { viewBox: '0 0 120 120', class: 'emblem', 'aria-hidden': 'true', focusable: 'false' },
    svg('circle', { cx: 60, cy: 60, r: 54, class: 'emblem__ring emblem__ring--outer' }),
    svg('circle', { cx: 60, cy: 60, r: 42, class: 'emblem__ring' }),
    svg('path', { d: 'M60 30 L84 82 L60 70 L36 82 Z', class: 'emblem__arrow' }));
}

/* Compass star for the daily line card. */
export function compass() {
  return svg('svg', { viewBox: '0 0 100 100', class: 'compass', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { d: 'M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42 Z', class: 'compass__star' }),
    svg('path', { d: 'M50 22 L54 46 L78 50 L54 54 L50 78 L46 54 L22 50 L46 46 Z', class: 'compass__inner' }));
}

/* ==========================================================================
   ui/float-layout.js: "Free-form" mode. Cards float: put them anywhere, let
   them overlap, resize them (keeping their shape) and minimise them to icons.

   Switch it on from Edit layout > Free-form (screens listed in ROUTES; the
   Dashboard first). Switching it off brings back the normal grid. Your
   positions are kept, so you can switch back.

   Saved in the setting layout.float:
     { dashboard: { on: true, tiles: { life: { x, y, w, h, z, m } } } }
   x, y, w, h are fractions of the screen width (so everything scales together
   on any screen). z = which card is in front. m = minimised.

   Events you can send (for buttons now, voice later), with `events.emit`:
     layout:minimise { key }     layout:restore { key }
     layout:minimise-all         layout:restore-all
   Under 700px wide, cards stack as usual (free-form needs room).
   ========================================================================== */

import { el } from '../core/utils.js';
import { icon, hasIcon } from './icons.js';

const AUTO = 'auto';                                   // find the element holding most cards by itself
const ROUTES = {                                      // screen id -> the element holding the cards
  dashboard: '.dash-grid',
  finance: AUTO, career: AUTO, projects: AUTO, habits: AUTO, goals: AUTO, progression: AUTO, claude: AUTO,
};
const TILE = '.card, [data-widget], .fin-sum';
const WIDE = 700;                                     // narrower than this: no free-form
const MIN_W = 0.14; const MIN_H = 0.08;
const ICONS = { life: 'goals', today: 'tasks', assistant: 'claude', upcoming: 'tasks', stats: 'stats', hero: 'progression', quote: 'star', habits: 'habits', controls: 'settings', money: 'finance', career: 'career', goals: 'goals', pledges: 'progression', week: 'stats' };
const LEFTOVER = ['layout-grid', 'layout-host', 'is-sorting'];
const TILE_LEFTOVER = ['is-movable', 'is-dragging', 'is-tile', 'is-layout-hidden', 'has-custom-size'];

export function mountFloatLayout({ view, router, settings, events }) {
  let applying = false;
  let dragging = false;

  const route = () => router.currentId() || '';
  const supported = () => route() in ROUTES;
  const rawTiles = (host) => [...host.children].filter((c) => c.matches && c.matches(TILE) && !c.classList.contains('layout-bar'));
  /* The element holding the cards: fixed for the Dashboard, otherwise the one with the most cards. */
  function findHost() {
    const rule = ROUTES[route()];
    if (rule !== AUTO) return view.querySelector(rule);
    let best = null; let bestN = 1;
    for (const node of view.querySelectorAll('*')) {
      if (node.parentElement && node.parentElement.closest(TILE)) continue;
      const n = rawTiles(node).length;
      if (n > bestN) { best = node; bestN = n; }
    }
    return best;
  }
  const hostEl = () => (supported() ? findHost() : null);
  const labelOf = (t) => (t.dataset.widget || t.dataset.layoutKey
    || t.querySelector('h2, h3, .card__title, .fin-sum__label')?.textContent || t.firstElementChild?.textContent || 'card').trim().replace(/\s+/g, ' ').slice(0, 40);
  /* Gives each card a steady key (its name; a second one with the same name gets #2). */
  function tilesOf(host) {
    const list = rawTiles(host); const seen = {};
    for (const t of list) {
      const base = labelOf(t) || 'card';
      seen[base] = (seen[base] || 0) + 1;
      t.dataset.fk = seen[base] > 1 ? `${base}#${seen[base]}` : base;
      t.dataset.fname = (t.querySelector('h2, h3, .card__title')?.textContent || base).trim();   // what you would say out loud
    }
    return list;
  }
  const key = (t) => t.dataset.fk || t.dataset.widget || labelOf(t);
  const nameOf = (t) => (t.querySelector('h2, .card__title')?.textContent || key(t)).trim();

  /* ---------- Saved state ---------- */
  const all = () => settings.get('layout.float') || {};
  const cfg = (id = route()) => all()[id] || { on: false, tiles: {} };
  const isOn = () => supported() && cfg().on && window.innerWidth >= WIDE;
  async function writeCfg(next, id = route()) { await settings.set('layout.float', { ...all(), [id]: next }); }
  async function patch(k, change) {
    const c = cfg(); const tiles = { ...c.tiles }; const t = { ...(tiles[k] || { x: 0, y: 0, w: 0.3, h: 0.2 }), ...change };
    for (const f of ['x', 'y', 'w', 'h']) t[f] = Math.round(Math.max(0, t[f]) * 10000) / 10000;
    for (const f of Object.keys(t)) if (t[f] === undefined || t[f] === false) delete t[f];
    tiles[k] = t; await writeCfg({ ...c, tiles });
  }
  const topZ = () => Math.max(0, ...Object.values(cfg().tiles).map((t) => t.z || 0));

  /* ---------- Switching on and off ---------- */
  function stripEditor(host) {
    LEFTOVER.forEach((c) => host.classList.remove(c));
    host.style.removeProperty('--lg-col'); host.style.removeProperty('--lg-row');
    for (const t of tilesOf(host)) {
      TILE_LEFTOVER.forEach((c) => t.classList.remove(c));
      ['--ls', '--wiggle-delay'].forEach((p) => t.style.removeProperty(p));
      t.style.removeProperty('min-height'); t.style.transform = '';
      t.querySelectorAll(':scope > .layout-handle, :scope > .layout-eye, :scope > .layout-reset, :scope > .layout-resize').forEach((n) => n.remove());
    }
  }

  /* Remember where every card is right now, so switching on changes nothing visually. */
  function captureNative(host) {
    const hr = host.getBoundingClientRect(); const W = hr.width || 1;
    const tiles = { ...cfg().tiles };
    tilesOf(host).forEach((t, i) => {
      const r = t.getBoundingClientRect();
      if (!r.width) { tiles[key(t)] = { ...(tiles[key(t)] || { x: 0, y: 0, w: 0.3, h: 0.2 }), m: true, z: i + 1 }; return; }
      const f = (n) => Math.round(Math.max(0, n) * 10000) / 10000;
      tiles[key(t)] = { x: f((r.left - hr.left) / W), y: f((r.top - hr.top) / W), w: f(r.width / W), h: f(r.height / W), z: i + 1 };
    });
    return tiles;
  }

  async function setFloat(on) {
    if (!supported()) return;
    const host = hostEl();
    if (on) {
      if (window.innerWidth < WIDE) return;
      const tiles = host ? captureNative(host) : cfg().tiles;
      await writeCfg({ on: true, tiles });
    } else {
      await writeCfg({ ...cfg(), on: false });
    }
    refresh();
    events.emit('layout:float', { on });
  }

  /* ---------- Drawing ---------- */
  const dock = el('div', { class: 'float-dock', role: 'toolbar', 'aria-label': 'Hidden cards', hidden: true });
  document.body.append(dock);

  function drawDock(host) {
    const mins = host ? tilesOf(host).filter((t) => (cfg().tiles[key(t)] || {}).m) : [];
    countHidden(mins.length);
    if (settings.get('layout.dock') !== 'show') { dock.hidden = true; dock.replaceChildren(); return; }
    dock.hidden = !mins.length;
    dock.replaceChildren(...mins.map((t) => el('button', { type: 'button', class: 'float-dock__btn', title: nameOf(t), 'aria-label': `Open ${nameOf(t)}`, onclick: () => restore(key(t)) },
      icon(hasIcon(ICONS[key(t)]) ? ICONS[key(t)] : 'layout', 22), el('span', { class: 'float-dock__label', text: nameOf(t) }))),
      ...(mins.length > 1 ? [el('button', { type: 'button', class: 'float-dock__all', onclick: () => restoreAll() }, 'Open all')] : []));
  }

  function place(t, c, W) {
    t.style.left = `${c.x * W}px`; t.style.top = `${c.y * W}px`;
    t.style.width = `${c.w * W}px`; t.style.height = `${c.h * W}px`;
    t.style.zIndex = String(c.z || 1);
  }

  function ensureControls(t) {
    if (t.querySelector(':scope > .float-min')) return;
    const k = key(t);
    const min = el('button', { type: 'button', class: 'float-min', title: 'Hide this card', 'aria-label': `Hide ${nameOf(t)}`, onclick: (e) => { e.stopPropagation(); minimise(k); } }, icon('minimise', 18));
    const grip = el('button', { type: 'button', class: 'float-grip', title: 'Drag to move', 'aria-label': `Move ${nameOf(t)}. Drag, or use the arrow keys.` }, icon('grip', 18));
    grip.addEventListener('pointerdown', (e) => startMove(e, t));
    grip.addEventListener('keydown', (e) => nudge(e, t));
    const rs = el('button', { type: 'button', class: 'float-resize', title: 'Drag to resize (hold Shift to change the shape)', 'aria-label': `Resize ${nameOf(t)}. Drag the corner.` }, icon('resize', 18));
    rs.addEventListener('pointerdown', (e) => startResize(e, t));
    rs.addEventListener('keydown', (e) => nudge(e, t, true));
    t.append(grip, min, rs);
    t.addEventListener('pointerdown', () => front(t), true);
  }

  function release(host) {
    if (!host.dataset.float) return;
    delete host.dataset.float; host.classList.remove('float-canvas');
    host.style.removeProperty('height');
    for (const t of tilesOf(host)) {
      t.classList.remove('float-tile', 'is-float-min');
      ['left', 'top', 'width', 'height', 'z-index'].forEach((p) => t.style.removeProperty(p));
      t.querySelectorAll(':scope > .float-min, :scope > .float-grip, :scope > .float-resize').forEach((n) => n.remove());
    }
    document.body.removeAttribute('data-float-active');
  }

  function sweep() {
    if (applying || dragging) return;
    applying = true;
    try {
      const host = hostEl();
      if (!host) { drawDock(null); document.body.removeAttribute('data-float-active'); return; }
      if (!isOn()) { release(host); drawDock(null); updateToggle(); return; }
      if (!host.dataset.float) { stripEditor(host); host.dataset.float = 'on'; host.classList.add('float-canvas'); }
      document.body.setAttribute('data-float-active', '1');
      const W = host.clientWidth || 1;
      const c = cfg(); let tiles = c.tiles; let added = false;
      let bottom = Math.max(0, ...Object.values(tiles).filter((t) => !t.m).map((t) => t.y + t.h));
      for (const t of tilesOf(host)) {
        const k = key(t);
        if (!tiles[k]) { tiles = { ...tiles, [k]: { x: 0.02, y: bottom + 0.02, w: 0.3, h: 0.2, z: topZ() + 1 } }; bottom += 0.22; added = true; }
        const e = tiles[k];
        t.classList.add('float-tile');
        t.classList.toggle('is-float-min', !!e.m);
        place(t, e, W);
        ensureControls(t);
      }
      const extent = Math.max(0.5, ...tilesOf(host).filter((t) => !(tiles[key(t)] || {}).m).map((t) => tiles[key(t)].y + tiles[key(t)].h));
      host.style.height = `${Math.round((extent + 0.06) * W)}px`;
      drawDock(host);
      updateToggle();
      if (added) writeCfg({ ...c, tiles });
    } finally { applying = false; }
  }
  function refresh() { events.emit('layout:refresh'); sweep(); }

  /* ---------- Front, minimise, restore ---------- */
  function front(t) {
    const k = key(t); const z = topZ();
    if ((cfg().tiles[k] || {}).z === z && z > 0) return;
    t.style.zIndex = String(z + 1);
    patch(k, { z: z + 1 });
  }
  /* Hidden cards get "sucked away" into the bottom-left corner and pop back out when called. */
  const calm = () => document.documentElement.getAttribute('data-motion') === 'reduced'
    || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function aim(t) {   // how far the card has to travel to reach the corner
    const r = t.getBoundingClientRect();
    const nav = document.body.hasAttribute('data-nav-hidden') ? 0 : (document.querySelector('.nav')?.getBoundingClientRect().width || 0);
    const tx = Math.min(80, window.innerWidth / 4) + (window.innerWidth >= 900 ? nav : 0); const ty = window.innerHeight - 60;
    t.style.setProperty('--sx', `${Math.round(tx - (r.left + r.width / 2))}px`);
    t.style.setProperty('--sy', `${Math.round(ty - (r.top + r.height / 2))}px`);
  }
  function play(t, cls) {
    return new Promise((resolve) => {
      if (calm()) { resolve(); return; }
      aim(t); t.classList.add(cls);
      const done = () => { t.classList.remove(cls); resolve(); };
      t.addEventListener('animationend', done, { once: true });
      setTimeout(done, 900);
    });
  }
  async function minimise(k) {
    if (!isOn()) return;
    const t = tilesOf(hostEl() || document.createElement('div')).find((x) => key(x) === k);
    if (t) { dragging = true; await play(t, 'is-sucking'); dragging = false; }
    await patch(k, { m: true }); sweep(); events.emit('layout:minimised', { key: k });
  }
  async function restore(k) {
    if (!isOn()) return;
    await patch(k, { m: false, z: topZ() + 1 }); sweep();
    const t = tilesOf(hostEl() || document.createElement('div')).find((x) => key(x) === k);
    if (t) play(t, 'is-popping');
    events.emit('layout:restored', { key: k });
  }
  async function setAll(m) {
    if (!isOn()) return; const host = hostEl(); if (!host) return;
    const list = tilesOf(host).filter((t) => ((cfg().tiles[key(t)] || {}).m || false) !== m);
    if (m) { dragging = true; await Promise.all(list.map((t) => play(t, 'is-sucking'))); dragging = false; }
    const c = cfg(); const tiles = { ...c.tiles };
    tilesOf(host).forEach((t, i) => { if (tiles[key(t)]) tiles[key(t)] = { ...tiles[key(t)], m: m || undefined, z: m ? tiles[key(t)].z : topZ() + 1 + i }; });
    await writeCfg({ ...c, tiles }); sweep();
    if (!m) tilesOf(host).filter((t) => list.includes(t)).forEach((t) => play(t, 'is-popping'));
  }
  const restoreAll = () => setAll(false);
  events.on('layout:stamp', () => { const h = hostEl(); if (h) tilesOf(h); });   // gives every card its spoken name (used by voice)
  events.on('layout:float-on', () => { if (!isOn()) setFloat(true); });
  events.on('layout:float-off', () => { if (isOn()) setFloat(false); });
  events.on('layout:minimise', ({ key: k } = {}) => k && minimise(k));
  events.on('layout:restore', ({ key: k } = {}) => k && restore(k));
  events.on('layout:minimise-all', () => setAll(true));
  events.on('layout:restore-all', () => setAll(false));

  /* ---------- Moving and resizing ---------- */
  function canvasW() { return (hostEl() || {}).clientWidth || 1; }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function startMove(e, t) {
    if (e.button && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    dragging = true; front(t);
    const k = key(t); const W = canvasW(); const c0 = { ...cfg().tiles[k] };
    const p = { x: e.clientX, y: e.clientY }; const s0 = { x: e.clientX, y: e.clientY, sx: window.scrollX, sy: window.scrollY };
    let cur = { x: c0.x, y: c0.y }; let raf = 0;
    t.classList.add('is-floating-drag');
    const apply = () => {
      const dx = p.x - s0.x + (window.scrollX - s0.sx); const dy = p.y - s0.y + (window.scrollY - s0.sy);
      cur = { x: clamp(c0.x + dx / W, 0, Math.max(0, 1 - c0.w)), y: Math.max(0, c0.y + dy / W) };
      t.style.left = `${cur.x * W}px`; t.style.top = `${cur.y * W}px`;
    };
    const move = (ev) => { p.x = ev.clientX; p.y = ev.clientY; apply(); };
    const loop = () => {
      const edge = 90;
      if (p.y < edge) window.scrollBy(0, -14); else if (p.y > window.innerHeight - edge) window.scrollBy(0, 14);
      if (p.y < edge || p.y > window.innerHeight - edge) apply();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const block = (ev) => ev.preventDefault();
    document.addEventListener('touchmove', block, { passive: false });
    window.addEventListener('pointermove', move);
    const end = async () => {
      cancelAnimationFrame(raf); document.removeEventListener('touchmove', block);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      t.classList.remove('is-floating-drag'); dragging = false;
      await patch(k, { x: cur.x, y: cur.y }); sweep();
    };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  }

  function startResize(e, t) {
    if (e.button && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    dragging = true; front(t);
    const k = key(t); const W = canvasW(); const c0 = { ...cfg().tiles[k] }; const ratio = c0.h / c0.w;
    const s0 = { x: e.clientX, y: e.clientY };
    let cur = { w: c0.w, h: c0.h };
    t.classList.add('is-floating-drag');
    const move = (ev) => {
      const w = clamp(c0.w + (ev.clientX - s0.x) / W, MIN_W, Math.max(MIN_W, 1 - c0.x));
      const h = ev.shiftKey ? Math.max(MIN_H, c0.h + (ev.clientY - s0.y) / W) : Math.max(MIN_H, w * ratio);
      cur = { w, h };
      t.style.width = `${w * W}px`; t.style.height = `${h * W}px`;
    };
    window.addEventListener('pointermove', move);
    const end = async () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      t.classList.remove('is-floating-drag'); dragging = false;
      await patch(k, cur); sweep();
    };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  }

  /* Arrow keys on the grip move a card by 2%; on the corner they resize it (keeping its shape). */
  async function nudge(e, t, resize = false) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const k = key(t); const c = cfg().tiles[k]; const step = 0.02;
    if (resize) {
      const w = clamp(c.w + (d[0] || d[1]) * step, MIN_W, Math.max(MIN_W, 1 - c.x));
      await patch(k, { w, h: Math.max(MIN_H, w * (c.h / c.w)) });
    } else {
      await patch(k, { x: clamp(c.x + d[0] * step, 0, Math.max(0, 1 - c.w)), y: Math.max(0, c.y + d[1] * step) });
    }
    sweep(); t.querySelector(resize ? ':scope > .float-resize' : ':scope > .float-grip')?.focus();
  }

  /* ---------- The Free-form button (inside the Edit layout bar) ---------- */
  const toggleBtn = el('button', { type: 'button', class: 'btn btn--sm', onclick: () => setFloat(!isOn()) });
  const bar = document.querySelector('.layout-bar');
  const backBtn = el('button', { type: 'button', class: 'btn btn--sm', hidden: true, onclick: () => restoreAll() }, 'Bring back hidden cards');
  if (bar) { bar.insertBefore(toggleBtn, bar.querySelector('.layout-bar__text')?.nextSibling || bar.firstChild); bar.insertBefore(backBtn, toggleBtn.nextSibling); }
  function countHidden(n) { backBtn.hidden = !n; backBtn.textContent = `Bring back hidden cards (${n})`; }
  function updateToggle() {
    const ok = supported() && window.innerWidth >= WIDE && (isOn() || !!hostEl());
    toggleBtn.hidden = !ok;
    toggleBtn.textContent = isOn() ? 'Free-form: on' : 'Free-form: off';
    toggleBtn.setAttribute('aria-pressed', String(isOn()));
    const hint = document.querySelector('.layout-bar__text');
    if (hint) hint.textContent = isOn() ? 'Grip: move. Dash: hide. Corner: resize.' : 'Grip: move. Eye: hide. Corner: resize.';
    toggleBtn.title = 'Let cards float anywhere, overlap, resize and minimise to icons';
  }

  /* Reset page puts the screen back to the standard layout. */
  events.on('layout:reset', async ({ route: id }) => { if (id in ROUTES && cfg(id).on) await writeCfg({ on: false, tiles: {} }, id); sweep(); });
  events.on('route:changed', () => { updateToggle(); queueMicrotask(sweep); });

  let queued = false;
  if (typeof MutationObserver === 'function') new MutationObserver(() => {
    if (queued || applying || dragging) return;
    queued = true; queueMicrotask(() => { queued = false; sweep(); });
  }).observe(view, { childList: true, subtree: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (!applying && !dragging) sweep(); }).observe(view);
  window.addEventListener('resize', () => { if (!dragging) sweep(); });
  events.on('settings:changed', ({ path }) => { if (path === 'layout.float' || path === 'app.hideMenu' || path === 'layout.dock') sweep(); });
  updateToggle(); sweep();
}

/* ==========================================================================
   ui/layout-editor.js: "Edit layout" mode for every screen.

   Tap Edit layout, drag the grip on any card to move it (or use the arrow keys
   on the grip), tap Done. Like rearranging apps on a phone.

   How it works (all generic, so new modules get it for free):
   - A "tile" is a card-like box: .card, [data-widget] or .fin-sum.
   - A "host" is any element with 2 or more tiles directly inside it.
   - Each tile gets a key (its heading text, or data-layout-key), and the order
     of keys is saved per screen in the setting layout.orders.
   - A watcher re-applies the saved order whenever a module redraws itself.
   - The Dashboard keeps using its own setting (dashboard.order).
   Nothing here touches your data, only the order of cards on screen.
   ========================================================================== */

import { el } from '../core/utils.js';
import { icon } from './icons.js';

const TILE = '.card, [data-widget], .fin-sum';
const MAX_SAVED = 300;

export function mountLayoutEditor({ view, router, settings, events }) {
  let editing = false;
  let dragging = false;
  let applying = false;

  /* ---------- Finding tiles and hosts ---------- */
  const tilesOf = (host) => [...host.children].filter((c) => c.matches(TILE) && !c.classList.contains('layout-bar'));

  function hostsIn(root) {
    const found = [];
    for (const node of root.querySelectorAll('*')) {
      if (tilesOf(node).length >= 2 && !node.closest(TILE) && !node.closest('[data-float]')) found.push(node);
    }
    return found;
  }

  function labelOf(tile) {
    const t = tile.dataset.layoutKey || tile.dataset.widget
      || tile.querySelector('.card__title, h2, h3, .fin-sum__label')?.textContent
      || tile.firstElementChild?.textContent || '';
    return t.trim().replace(/\s+/g, ' ').slice(0, 40);
  }

  const EDIT_CLASSES = ['layout-host', 'is-sorting', 'layout-grid', 'motion-in'];   // classes that come and go must not change a card group's name
  const signature = (h) => h.dataset.layoutHost
    || (h.className.toString().trim().split(/\s+/).filter((c) => c && !EDIT_CLASSES.includes(c)).slice(0, 2).join('.') || h.tagName.toLowerCase());

  function describe(host) {
    const route = router.currentId() || 'home';
    const sig = signature(host);
    const same = hostsIn(view).filter((h) => signature(h) === sig);
    return `${route}|${sig}:${Math.max(0, same.indexOf(host))}`;
  }

  function stamp(host) {
    const seen = {};
    for (const tile of tilesOf(host)) {
      const base = labelOf(tile) || 'card';
      seen[base] = (seen[base] || 0) + 1;
      tile.dataset.lk = seen[base] > 1 ? `${base}#${seen[base]}` : base;
    }
  }

  const isDashboardHost = (host) => tilesOf(host).every((t) => t.dataset.widget);

  /* ---------- Saved orders ---------- */
  const entries = () => settings.get('layout.orders') || [];
  const savedFor = (id) => (entries().find((e) => e.host === id) || {}).keys || [];

  const entryFor = (id) => entries().find((e) => e.host === id) || null;
  const sizeOf = (id, key) => ((entryFor(id) || {}).tiles || {})[key] || {};

  /* Write one host's entry: the keys (order) and the per-card sizes / hidden flags. */
  async function writeEntry(host, change) {
    const id = describe(host);
    const old = entryFor(id) || { host: id, keys: [], tiles: {} };
    const keys = tilesOf(host).map((t) => t.dataset.lk);
    const entry = { host: id, keys: [...keys, ...old.keys.filter((k) => !keys.includes(k))].slice(0, 60), tiles: { ...(old.tiles || {}) } };
    if (change) change(entry);
    for (const k of Object.keys(entry.tiles)) if (!Object.keys(entry.tiles[k]).length) delete entry.tiles[k];
    const rest = entries().filter((e) => e.host !== id);
    await settings.set('layout.orders', [entry, ...rest].slice(0, MAX_SAVED));
  }

  async function saveOrder(host) {
    if (isDashboardHost(host)) {
      const keys = tilesOf(host).map((t) => t.dataset.lk);
      const old = settings.get('dashboard.order') || [];
      await settings.set('dashboard.order', [...keys, ...old.filter((k) => !keys.includes(k))]);
      return;
    }
    await writeEntry(host);
  }

  async function patchTile(host, key, patch) {
    await writeEntry(host, (entry) => {
      const t = { ...(entry.tiles[key] || {}), ...patch };
      for (const f of Object.keys(t)) if (t[f] === undefined || t[f] === false || t[f] === null) delete t[f];
      entry.tiles[key] = t;
    });
  }

  /* Sizes and hiding. A host is turned into a 12-column grid only while it has
     custom sizes or hidden cards (or while you are editing), so untouched screens look exactly as before. */
  const nativeSpans = new Map();   // host id -> { key: span } measured before we took over the layout
  const FULL = 12;

  function adopt(host, id, entry) {
    const tiles = tilesOf(host);
    if (!host.classList.contains('layout-grid')) {
      const hw = host.clientWidth || 1;
      const mem = nativeSpans.get(id) || {};
      for (const t of tiles) if (!(t.dataset.lk in mem)) mem[t.dataset.lk] = Math.min(FULL, Math.max(1, Math.round((t.getBoundingClientRect().width / hw) * FULL)));
      nativeSpans.set(id, mem);
      const cs = getComputedStyle(host);
      const gap = (v) => (v && v !== 'normal' ? v : '0px');
      host.style.setProperty('--lg-col', gap(cs.columnGap));
      host.style.setProperty('--lg-row', gap(cs.rowGap));
      host.classList.add('layout-grid');
    }
    const mem = nativeSpans.get(id) || {};
    for (const t of tiles) {
      const k = t.dataset.lk; const c = ((entry && entry.tiles) || {})[k] || {};
      t.classList.add('is-tile');
      t.style.setProperty('--ls', String(c.s || mem[k] || FULL));
      if (c.h) t.style.minHeight = `${c.h}px`; else t.style.removeProperty('min-height');
      t.classList.toggle('is-layout-hidden', !!c.x);
    }
  }

  function release(host) {
    if (!host.classList.contains('layout-grid')) return;
    host.classList.remove('layout-grid');
    host.style.removeProperty('--lg-col'); host.style.removeProperty('--lg-row');
    for (const t of tilesOf(host)) { t.classList.remove('is-tile', 'is-layout-hidden'); t.style.removeProperty('--ls'); t.style.removeProperty('min-height'); }
  }

  function applyTo(host) {
    stamp(host);
    const id = describe(host);
    const entry = entryFor(id);
    const custom = entry && Object.keys(entry.tiles || {}).length > 0;
    if (custom || editing) adopt(host, id, entry); else release(host);
    if (isDashboardHost(host)) return;
    const saved = savedFor(id);
    if (!saved.length) return;
    const tiles = tilesOf(host);
    const rank = (t) => saved.indexOf(t.dataset.lk);
    const known = tiles.filter((t) => rank(t) >= 0).sort((a, b) => rank(a) - rank(b));
    const children = [...host.children];
    let k = 0;
    const next = children.map((c) => (tiles.includes(c) && rank(c) >= 0 ? known[k++] : c));
    if (next.every((c, i) => c === children[i])) return;
    host.append(...next);
  }

  function sweep() {
    if (dragging || applying) return;
    applying = true;
    try {
      for (const host of hostsIn(view)) applyTo(host);
      if (editing) decorate();
    } finally { applying = false; }
  }

  /* ---------- Edit mode decoration ---------- */
  function decorate() {
    for (const host of hostsIn(view)) {
      host.classList.add('layout-host');
      stamp(host);
      const hostId = describe(host);
      tilesOf(host).forEach((tile, i) => {
        tile.classList.add('is-movable');
        tile.style.setProperty('--wiggle-delay', `${(i % 5) * -0.07}s`);
        if (!tile.querySelector(':scope > .layout-handle')) tile.append(makeHandle(tile, host), makeEye(tile, host), makeReset(tile, host), makeResize(tile, host));
        const c = sizeOf(hostId, tile.dataset.lk);
        tile.classList.toggle('has-custom-size', !!(c.s || c.h));
      });
    }
  }

  function undecorate() {
    view.querySelectorAll('.layout-handle, .layout-eye, .layout-reset, .layout-resize').forEach((n) => n.remove());
    view.querySelectorAll('.has-custom-size').forEach((n) => n.classList.remove('has-custom-size'));
    view.querySelectorAll('.is-movable').forEach((n) => { n.classList.remove('is-movable', 'is-dragging'); n.style.removeProperty('--wiggle-delay'); });
    view.querySelectorAll('.layout-host').forEach((n) => n.classList.remove('layout-host', 'is-sorting'));
  }

  function makeHandle(tile, host) {
    const handle = el('button', { type: 'button', class: 'layout-handle', 'aria-label': `Move ${tile.dataset.lk || 'card'}. Drag, or use the arrow keys.`, title: 'Drag to move' }, icon('grip', 18));
    handle.addEventListener('pointerdown', (e) => startDrag(e, tile, host, handle));
    handle.addEventListener('keydown', (e) => {
      const back = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
      const fwd = e.key === 'ArrowDown' || e.key === 'ArrowRight';
      if (!back && !fwd) return;
      e.preventDefault();
      const list = tilesOf(host); const i = list.indexOf(tile);
      const other = list[i + (fwd ? 1 : -1)];
      if (!other) return;
      flip(host, () => (fwd ? other.after(tile) : other.before(tile)), tile);
      saveOrder(host);
      handle.focus();
    });
    return handle;
  }

  function makeEye(tile, host) {
    const b = el('button', { type: 'button', class: 'layout-eye', title: 'Hide or show this card' }, icon('eye', 18));
    const sync = () => { const hidden = tile.classList.contains('is-layout-hidden'); b.setAttribute('aria-label', `${hidden ? 'Show' : 'Hide'} ${tile.dataset.lk || 'card'}`); b.setAttribute('aria-pressed', String(hidden)); b.replaceChildren(icon(hidden ? 'eyeoff' : 'eye', 18)); };
    sync();
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const hide = !tile.classList.contains('is-layout-hidden');
      tile.classList.toggle('is-layout-hidden', hide); sync();
      await patchTile(host, tile.dataset.lk, { x: hide });
    });
    return b;
  }

  function makeReset(tile, host) {
    const b = el('button', { type: 'button', class: 'layout-reset', title: 'Back to the normal size', 'aria-label': 'Reset size' }, icon('undo', 18));
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      tile.classList.remove('has-custom-size');
      await patchTile(host, tile.dataset.lk, { s: null, h: null });
      applyTo(host); decorate();
    });
    return b;
  }

  /* Drag the corner: width snaps to the 12-column grid (3 to 12), height is free in steps of 10px. */
  function makeResize(tile, host) {
    const b = el('button', { type: 'button', class: 'layout-resize', title: 'Drag to resize', 'aria-label': `Resize ${tile.dataset.lk || 'card'}. Drag the corner.` }, icon('resize', 18));
    b.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      dragging = true;
      const hr = host.getBoundingClientRect(); const tr = tile.getBoundingClientRect();
      const col = hr.width / FULL;
      const startCol = Math.max(0, Math.round((tr.left - hr.left) / col));
      const maxSpan = Math.max(3, FULL - startCol);
      const start = { x: e.clientX, y: e.clientY, w: tr.width, h: tr.height };
      let span = Number(tile.style.getPropertyValue('--ls')) || FULL; let height = null;
      tile.classList.add('is-resizing');
      const move = (ev) => {
        span = Math.min(maxSpan, Math.max(3, Math.round((start.w + ev.clientX - start.x) / col)));
        height = Math.max(80, Math.round((start.h + ev.clientY - start.y) / 10) * 10);
        tile.style.setProperty('--ls', String(span)); tile.style.minHeight = `${height}px`;
      };
      const end = async () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
        tile.classList.remove('is-resizing'); dragging = false;
        tile.classList.add('has-custom-size');
        await patchTile(host, tile.dataset.lk, { s: span, h: height });
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    });
    return b;
  }

  /* ---------- Moving with animation (FLIP) ---------- */
  function flip(host, change, skip) {
    const tiles = tilesOf(host).filter((t) => t !== skip);
    const before = new Map(tiles.map((t) => [t, t.getBoundingClientRect()]));
    applying = true; change(); applying = false;
    for (const t of tiles) {
      const a = before.get(t); const b = t.getBoundingClientRect();
      const dx = a.left - b.left; const dy = a.top - b.top;
      if (!dx && !dy) continue;
      t.style.transition = 'none'; t.style.transform = `translate(${dx}px, ${dy}px)`;
      requestAnimationFrame(() => { t.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)'; t.style.transform = ''; });
      setTimeout(() => { t.style.transition = ''; }, 260);
    }
  }

  /* ---------- Dragging ---------- */
  function startDrag(e, tile, host, handle) {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    const r0 = tile.getBoundingClientRect();
    const grab = { x: e.clientX - r0.left, y: e.clientY - r0.top };
    const p = { x: e.clientX, y: e.clientY };
    let lastSwap = 0; let raf = 0;
    tile.classList.add('is-dragging'); host.classList.add('is-sorting');

    const place = () => {
      tile.style.transition = 'none'; tile.style.transform = 'none';
      const r = tile.getBoundingClientRect();
      tile.style.transform = `translate(${p.x - grab.x - r.left}px, ${p.y - grab.y - r.top}px) scale(1.02)`;
    };
    place();

    const move = (ev) => {
      p.x = ev.clientX; p.y = ev.clientY;
      place();
      const now = performance.now();
      if (now - lastSwap < 140) return;
      const over = tilesOf(host).find((t) => {
        if (t === tile) return false;
        const r = t.getBoundingClientRect();
        return p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom;
      });
      if (!over) return;
      const list = tilesOf(host);
      const after = list.indexOf(over) > list.indexOf(tile);
      flip(host, () => (after ? over.after(tile) : over.before(tile)), tile);
      lastSwap = now; place();
    };

    const scrollLoop = () => {
      const edge = 90; const speed = 14;
      if (p.y < edge) window.scrollBy(0, -speed); else if (p.y > window.innerHeight - edge) window.scrollBy(0, speed);
      if (p.y < edge || p.y > window.innerHeight - edge) place();
      raf = requestAnimationFrame(scrollLoop);
    };
    raf = requestAnimationFrame(scrollLoop);

    const block = (ev) => ev.preventDefault();
    document.addEventListener('touchmove', block, { passive: false });
    window.addEventListener('pointermove', move);
    const end = async () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('touchmove', block);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      tile.style.transition = 'transform .18s ease'; tile.style.transform = '';
      setTimeout(() => { tile.style.transition = ''; tile.classList.remove('is-dragging'); host.classList.remove('is-sorting'); }, 200);
      dragging = false;
      await saveOrder(host);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  /* ---------- The button and the bar ---------- */
  const startBtn = el('button', { type: 'button', class: 'layout-fab', onclick: () => setEditing(true) }, icon('layout', 18), el('span', { text: 'Edit layout' }));
  const resetBtn = el('button', { type: 'button', class: 'btn btn--sm', onclick: () => resetPage() }, 'Reset page');
  const doneBtn = el('button', { type: 'button', class: 'btn btn--primary btn--sm', onclick: () => setEditing(false) }, 'Done');
  const bar = el('div', { class: 'layout-bar', role: 'region', 'aria-label': 'Layout editing', hidden: true },
    el('span', { class: 'layout-bar__text', text: 'Grip: move. Eye: hide. Corner: resize.' }), resetBtn, doneBtn);
  document.body.append(startBtn, bar);

  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('layout-editing', on);
    startBtn.hidden = on; bar.hidden = !on;
    if (on) { sweep(); decorate(); } else { undecorate(); sweep(); }
    events.emit('layout:editing', { on });
  }

  async function resetPage() {
    const route = router.currentId() || 'home';
    const hosts = hostsIn(view);
    if (hosts.some(isDashboardHost)) await settings.set('dashboard.order', []);
    await settings.set('layout.orders', entries().filter((e) => !e.host.startsWith(`${route}|`)));
    events.emit('layout:reset', { route });
    router.refresh();   // redraw the screen so its own default order comes back
  }

  /* The free-form (floating) mode owns its screen while it is on; when it switches, tidy up and redraw. */
  events.on('layout:refresh', () => {
    view.querySelectorAll('.layout-grid').forEach(release);
    undecorate(); sweep();
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && editing && !dragging) setEditing(false); });

  /* Re-apply saved orders whenever a screen (re)draws. */
  let queued = false;
  if (typeof MutationObserver === 'function') new MutationObserver(() => {
    if (queued || dragging || applying) return;
    queued = true;
    queueMicrotask(() => { queued = false; sweep(); });
  }).observe(view, { childList: true, subtree: true });
  sweep();
}

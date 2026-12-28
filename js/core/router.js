/* ==========================================================================
   router.js: navigation
   Each module has an address like  #/habits . Changing the address shows
   that module's screen. Works with the back button and offline, with no
   server settings needed (the part after # never leaves the device).
   ========================================================================== */

import { APP } from './config.js';
import { on, emit } from './events.js';
import { get } from './registry.js';
import { el } from './utils.js';
import * as settings from './settings.js';

let view = null;       // the element screens are drawn into
let context = null;    // shared info handed to every module
let current = null;    // registry entry currently on screen

export function start(container, ctx) {
  view = container;
  context = ctx;
  window.addEventListener('hashchange', resolve);
  on('registry:changed', () => {
    // If the screen you are on was just switched off, go home.
    if (current && !current.enabled) navigate(homeRoute());
  });
  resolve();
}

/* The screen Daymark opens on: the one chosen in Settings, if it is switched on. */
export function homeRoute() {
  const chosen = settings.get('app.startModule');
  const entry = chosen && get(chosen);
  return entry && entry.enabled ? chosen : APP.defaultRoute;
}

export function navigate(id) {
  window.location.hash = `#/${id}`;
}

/* Draw the current screen again (used after resetting its layout). */
export function refresh() { resolve(); }

export function currentId() {
  return current ? current.meta.id : null;
}

function idFromHash() {
  const id = window.location.hash.replace(/^#\/?/, '').split('/')[0];
  return id || homeRoute();
}

function resolve() {
  const id = idFromHash();
  const entry = get(id);

  // Unknown or switched-off address: go to the default screen.
  if (!entry || !entry.enabled) {
    const home = homeRoute();
    if (id !== home) { navigate(home); return; }
    if (!entry) { showMessage('Start screen not found', `No module called "${id}" is installed.`); return; }
  }

  // Tell the old screen it is being left.
  if (current && current.mod && typeof current.mod.destroy === 'function') {
    try { current.mod.destroy(); } catch (err) { console.error('[router] destroy failed', err); }
  }

  current = entry;
  view.replaceChildren();

  if (entry.status === 'failed') {
    showMessage(`${entry.meta.name} could not load`, String(entry.error && entry.error.message || 'Unknown error'));
  } else {
    try {
      entry.mod.render(view, { ...context, meta: entry.meta });
    } catch (err) {
      console.error(`[router] "${id}" failed to draw`, err);
      showMessage(`${entry.meta.name} hit a problem`, String(err.message || err));
    }
  }

  window.scrollTo(0, 0);
  emit('route:changed', { id: entry.meta.id });
}

function showMessage(title, text) {
  view.replaceChildren(
    el('div', { class: 'page' },
      el('section', { class: 'card' },
        el('h2', { class: 'card__title', text: title }),
        el('p', { text }))));
}

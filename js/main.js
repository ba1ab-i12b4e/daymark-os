/* ==========================================================================
   main.js: the starting point. Boots the app.
   Order: set up navigation -> load modules -> start the router.
   ========================================================================== */

import { APP } from './core/config.js';
import * as events from './core/events.js';
import * as registry from './core/registry.js';
import * as router from './core/router.js';
import { el } from './core/utils.js';
import { mountNav } from './ui/nav.js';

async function boot() {
  const ctx = { app: APP, events, registry, router };

  mountNav(document.getElementById('navList'));
  await registry.loadAll(ctx);
  router.start(document.getElementById('view'), ctx);
}

boot().catch((err) => {
  console.error('[main] start-up failed', err);
  document.getElementById('view').replaceChildren(
    el('div', { class: 'page' },
      el('section', { class: 'card' },
        el('h2', { class: 'card__title', text: 'Daymark could not start' }),
        el('p', { text: String(err && err.message || err) }))));
});

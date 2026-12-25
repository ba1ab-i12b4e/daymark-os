/* ==========================================================================
   ui/pwa-banners.js: the offline notice and the "new version ready" banner
   ========================================================================== */

import { el } from '../core/utils.js';
import * as pwa from '../core/pwa.js';
import { on } from '../core/events.js';
import { toast } from './toast.js';

export function mountPwaBanners(statusHost, updateHost) {
  let dismissed = false;     // "Later" hides the update banner until the next visit

  function draw() {
    const state = pwa.getState();

    statusHost.replaceChildren(state.online ? '' : el('div', { class: 'banner banner--offline', role: 'status' },
      'You are offline. Everything saved on this device is still available.'));

    if (!state.updateReady || dismissed) { updateHost.replaceChildren(); return; }
    updateHost.replaceChildren(
      el('div', { class: 'banner', role: 'status' },
        el('span', { text: 'A new version of Daymark is ready.' }),
        el('button', { class: 'btn btn--sm', text: 'Update now', onclick: () => pwa.applyUpdate() }),
        el('button', { class: 'btn btn--sm', text: 'Later', onclick: () => { dismissed = true; draw(); } })));
  }

  on('pwa:status', draw);
  on('pwa:offline-ready', () => toast('Daymark is ready to work offline.'));
  draw();
}

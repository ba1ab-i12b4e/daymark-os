/* ==========================================================================
   settings/app-card.js: the "App and offline" card on the Settings screen
   Shows whether the app is saved for offline use, its versions, and lets you
   install it and check for updates.
   ========================================================================== */

import { el } from '../../core/utils.js';
import * as pwa from '../../core/pwa.js';
import { on } from '../../core/events.js';
import { toast } from '../../ui/toast.js';

export function appCard(ctx) {
  const body = el('div', { class: 'stack' }, el('p', { class: 'muted', text: 'Checking…' }));
  let checkMessage = '';
  let stopListening = null;

  const row = (label, value, badge) => el('div', { class: 'row row--between' },
    el('span', { text: label }),
    badge || el('span', { class: 'muted', text: value }));
  const badge = (kind, text) => el('span', { class: kind ? `badge badge--${kind}` : 'badge', text });

  async function draw() {
    const state = pwa.getState();
    const worker = await pwa.getWorkerStatus();
    const rows = [];

    rows.push(row('Connection', '', state.online ? badge('success', 'Online') : badge('warning', 'Offline')));

    if (!state.supported || !state.secure) {
      rows.push(row('Offline use', '', badge('danger', 'Not available')));
      rows.push(el('p', { class: 'muted', text: !state.secure
        ? 'Offline use needs a secure (https) address.'
        : 'This browser does not support offline apps.' }));
    } else if (state.installError) {
      rows.push(row('Offline use', '', badge('danger', 'Not ready')));
      rows.push(el('p', { class: 'muted', text: state.installError }));
    } else if (state.controlled && worker) {
      const complete = worker.cached === worker.expected;
      rows.push(row('Offline use', '', complete ? badge('success', 'Ready') : badge('warning', 'Incomplete')));
      rows.push(row('Files saved on this device', `${worker.cached} of ${worker.expected}`));
      if (!complete) {
        rows.push(el('p', { class: 'muted', text: `Missing: ${worker.missing.join(', ')}. Reload the page while online to try again.` }));
      }
    } else {
      rows.push(row('Offline use', '', badge('warning', 'Setting up')));
      rows.push(el('p', { class: 'muted', text: 'The first online visit saves the app on this device. Reload the page once it has finished.' }));
    }

    rows.push(row('App version', ctx.app.version));
    if (worker) {
      rows.push(row('Saved copy version', worker.version));
      if (worker.version !== ctx.app.version) {
        rows.push(el('p', { class: 'badge badge--warning', text: 'The saved copy and the app have different version numbers. Update service-worker.js and config.js together.' }));
      }
    }

    rows.push(row('Installed as an app', '', state.standalone ? badge('success', 'Yes') : badge('', 'No')));
    if (!state.standalone) {
      if (state.canInstall) {
        rows.push(el('div', { class: 'row' },
          el('button', { class: 'btn btn--sm btn--primary', text: 'Install Daymark', onclick: () => pwa.promptInstall() })));
      } else if (pwa.isIOS()) {
        rows.push(el('p', { class: 'muted', text: 'To install on iPad or iPhone: open this page in Safari, tap the Share button, then choose "Add to Home Screen".' }));
      } else {
        rows.push(el('p', { class: 'muted', text: 'To install on a computer: use the install icon in the address bar of Chrome or Edge.' }));
      }
    }

    rows.push(el('div', { class: 'row' },
      el('button', {
        class: 'btn btn--sm',
        text: 'Check for updates',
        onclick: async (event) => {
          event.target.disabled = true;
          checkMessage = 'Checking…';
          draw();
          const ready = await pwa.checkForUpdate();
          checkMessage = ready ? 'A new version is ready. Use the banner at the top to update.' : (pwa.getState().online ? 'You have the latest version.' : 'You are offline, so updates cannot be checked.');
          if (ready) toast('A new version is ready.');
          draw();
        },
      })));
    if (checkMessage) rows.push(el('p', { class: 'muted', role: 'status', text: checkMessage }));

    body.replaceChildren(...rows);
  }

  draw();
  stopListening = on('pwa:status', () => { if (body.isConnected) draw(); else if (stopListening) stopListening(); });

  return el('section', { class: 'card' },
    el('h2', { class: 'card__title', text: 'App and offline' }),
    body);
}

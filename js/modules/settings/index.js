/* Settings module. Stage 4: module on/off switches (now saved) and a storage status card. */

import { el } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';

function formatBytes(n) {
  if (n === null || n === undefined) return 'unknown';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export default {
  render(container, ctx) {
    /* ---- Module switches ---- */
    const list = el('div', { class: 'stack' });

    function control(entry) {
      if (entry.status === 'failed') return el('span', { class: 'badge badge--danger', text: 'Failed' });
      if (entry.meta.required) return el('span', { class: 'badge', text: 'Always on' });
      return el('button', {
        class: 'btn btn--sm' + (entry.enabled ? ' btn--primary' : ''),
        'aria-pressed': String(entry.enabled),
        text: entry.enabled ? 'On' : 'Off',
        onclick: () => { ctx.registry.setEnabled(entry.meta.id, !entry.enabled); draw(); },
      });
    }

    function draw() {
      list.replaceChildren(...ctx.registry.getAll().map((entry) =>
        el('div', { class: 'row row--between' },
          el('div', {},
            el('strong', { text: entry.meta.name }),
            el('p', { class: 'muted', text: entry.meta.description })),
          control(entry))));
    }
    draw();

    /* ---- Storage status (filled in once the browser answers) ---- */
    const storageBody = el('div', { class: 'stack' }, el('p', { class: 'muted', text: 'Checking…' }));

    async function drawStorage() {
      const info = await ctx.db.info();
      const saving = ctx.settings.status();
      const row = (label, value, badge) => el('div', { class: 'row row--between' },
        el('span', { text: label }),
        badge || el('span', { class: 'muted', text: value }));

      const rows = [];
      if (info.ok) {
        rows.push(row('Database', '', el('span', { class: 'badge badge--success', text: 'Working' })));
        rows.push(row('Database version', String(info.version)));
        rows.push(row('Data stores', String(info.stores.length)));
        rows.push(row('Space used', formatBytes(info.usage)));
        rows.push(row('Protected from clean-up', '',
          info.persisted === true
            ? el('span', { class: 'badge badge--success', text: 'Yes' })
            : el('span', { class: 'badge badge--warning', text: info.persisted === false ? 'Not yet' : 'Unknown' })));
      } else {
        rows.push(row('Database', '', el('span', { class: 'badge badge--danger', text: 'Unavailable' })));
        rows.push(el('p', { text: info.error }));
      }
      if (!saving.saving) {
        rows.push(el('p', { class: 'muted', text: `Changes cannot be saved right now: ${saving.error}` }));
      }
      if (info.ok && info.persisted !== true) {
        rows.push(el('p', { class: 'faint', text: 'Tip: after installing Daymark to your Home Screen, the browser is far less likely to clear your data. Backups (coming soon) are the real safety net.' }));
      }
      storageBody.replaceChildren(...rows);
    }
    drawStorage();

    container.replaceChildren(pageWrap(
      pageHeader('Settings', 'Choose which modules appear in the navigation.'),
      el('div', { class: 'grid' },
        el('section', { class: 'card span-2' },
          el('h2', { class: 'card__title', text: 'Modules' }),
          list,
          el('p', { class: 'faint', text: 'Your choices are saved on this device.' })),
        el('section', { class: 'card' },
          el('h2', { class: 'card__title', text: 'Storage' }),
          storageBody))));
  },
};

/* ==========================================================================
   settings/data-cards.js: the extra cards for Backup and restore and for Storage.
   - exportCard: back up only some areas, or export spreadsheets (CSV)
   - storedCard: what is stored, with record counts
   - eraseCard: erase chosen areas (typed confirmation)
   ========================================================================== */

import { el } from '../../core/utils.js';
import { openFormDialog } from '../../ui/form-dialog.js';
import { toast } from '../../ui/toast.js';
import * as backup from '../../core/backup.js';
import * as tools from '../../core/data-tools.js';
import * as pwa from '../../core/pwa.js';

function checkboxes(areas, selected) {
  return areas.map((a) => el('label', { class: 'row' },
    el('input', { type: 'checkbox', checked: selected.has(a.id), onchange: (e) => { if (e.target.checked) selected.add(a.id); else selected.delete(a.id); } }),
    el('span', { text: a.label })));
}

export function exportCard(ctx) {
  const chosen = new Set(tools.partialAreas().map((a) => a.id));
  const msg = el('p', { class: 'muted', role: 'status' });
  return el('section', { class: 'card' },
    el('h2', { class: 'card__title', text: 'Export part of your data' }),
    el('p', { class: 'muted', text: 'Make a backup file with only the areas you tick. You can restore it later like any backup. Only the ticked areas are replaced.' }),
    el('div', { class: 'stack' }, ...checkboxes(tools.partialAreas(), chosen)),
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--primary', text: 'Download selected', onclick: async () => {
      if (!chosen.size) { msg.textContent = 'Tick at least one area.'; return; }
      const data = await tools.buildPartialBackup([...chosen]);
      const records = Object.values(data.stores).reduce((n, l) => n + l.length, 0);
      backup.hooks.saveFile(backup.backupFilename().replace('.json', '-partial.json'), JSON.stringify(data, null, 2));
      msg.textContent = `Saved ${records} records from ${Object.keys(data.stores).length} data stores.`;
      toast('Partial backup downloaded');
    } })),
    msg,
    el('h3', { class: 'detail-group', text: 'Spreadsheet exports (CSV)' }),
    el('p', { class: 'muted', text: 'Open these in Excel, Numbers or Google Sheets. They are for reading and analysis, not for restoring.' }),
    el('div', { class: 'row' }, ...tools.CSV_EXPORTS.map((x) => el('button', { type: 'button', class: 'btn btn--sm', text: x.label, onclick: async () => {
      const text = await x.build();
      const p = (n) => String(n).padStart(2, '0'); const d = new Date();
      tools.saveText(`${x.file}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.csv`, text);
      toast(`${x.label} exported`);
    } }))),
    el('p', { class: 'faint', text: 'Exports contain personal data. Keep them private.' }));
}

export function storedCard(ctx) {
  const body = el('div', { class: 'stack' }, el('p', { class: 'muted', text: 'Counting…' }));
  const draw = async () => {
    const counts = await tools.storeCounts();
    const total = counts.reduce((n, c) => n + c.count, 0);
    body.replaceChildren(...counts.map((c) => el('div', { class: 'row row--between' }, el('span', { text: c.name }), el('span', { class: 'muted', text: String(c.count) }))),
      el('div', { class: 'row row--between' }, el('strong', { text: 'Total records' }), el('strong', { text: String(total) })));
  };
  draw();
  const stop = ctx.events.on('data:erased', () => { if (body.isConnected) draw(); else stop(); });
  return el('section', { class: 'card' },
    el('h2', { class: 'card__title', text: 'What is stored' }),
    el('p', { class: 'muted', text: 'The number of records in each part of the database on this device.' }),
    body,
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'btn btn--sm', text: 'Refresh', onclick: draw }),
      el('button', { type: 'button', class: 'btn btn--sm', text: 'Ask browser to protect my data', onclick: async () => {
        const ok = await ctx.db.requestPersistence();
        toast(ok === true ? 'Your data is now protected from clean-up.' : 'The browser did not agree yet. Installing Daymark to the Home Screen helps.');
      } })));
}

export function eraseCard(ctx) {
  const chosen = new Set();
  const areas = tools.partialAreas();
  return el('section', { class: 'card' },
    el('h2', { class: 'card__title', text: 'Erase data' }),
    el('p', { class: 'muted', text: 'Permanently delete the areas you tick from this device. Download a backup first if you might want them back. Nothing on GitHub or anywhere else is affected.' }),
    el('div', { class: 'stack' }, ...checkboxes(areas, chosen)),
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--sm btn--danger', text: 'Erase selected…', onclick: () => {
      if (!chosen.size) { toast('Tick at least one area first.'); return; }
      const names = areas.filter((a) => chosen.has(a.id)).map((a) => a.label);
      const input = el('input', { class: 'input', type: 'text', autocomplete: 'off', placeholder: 'Type ERASE' });
      openFormDialog({
        title: 'Erase this data?', submitLabel: 'Erase for good',
        content: el('div', { class: 'stack' },
          el('p', { text: `This will permanently delete: ${names.join('; ')}.` }),
          el('p', { class: 'badge badge--warning', text: 'This cannot be undone.' }),
          el('p', { class: 'muted', text: 'Type ERASE to confirm.' }), input),
        onSave: async () => {
          if (input.value.trim() !== 'ERASE') throw new Error('Type ERASE (capital letters) to confirm.');
          await tools.eraseAreas([...chosen]);
          toast('Erased. Reloading…');
          setTimeout(() => backup.hooks.reload(), 900);
        },
      });
    } })),
    el('p', { class: 'faint', text: 'Choose "Settings and About you" to also reset your preferences and personal details.' }));
}

/* ---------- App tools (used on the App and offline sub-screen) ---------- */

export function appToolsCard(ctx) {
  const msg = el('p', { class: 'muted', role: 'status' });
  return el('section', { class: 'card' },
    el('h2', { class: 'card__title', text: 'Keep it healthy' }),
    el('p', { class: 'muted', text: 'Tools for when something looks out of date or does not work offline. None of them touch your data.' }),
    el('div', { class: 'stack' },
      el('div', { class: 'field' },
        el('button', { type: 'button', class: 'btn btn--sm', text: 'Refresh the offline copy', onclick: async (e) => {
          e.target.disabled = true; msg.textContent = 'Clearing saved app files…';
          try {
            const regs = (await navigator.serviceWorker?.getRegistrations?.()) || [];
            for (const r of regs) await r.unregister();
            for (const k of (await caches?.keys?.()) || []) await caches.delete(k);
            msg.textContent = 'Done. Reloading and saving the app again…';
            setTimeout(() => backup.hooks.reload(), 700);
          } catch (err) { msg.textContent = `Could not refresh: ${err.message || err}`; e.target.disabled = false; }
        } }),
        el('span', { class: 'faint', text: 'Deletes the saved app files and downloads them again. Needs an internet connection. Your data is not touched.' })),
      el('div', { class: 'field' },
        el('button', { type: 'button', class: 'btn btn--sm', text: 'Copy diagnostics', onclick: async () => {
          const info = await ctx.db.info(); const counts = await tools.storeCounts(); const worker = await pwa.getWorkerStatus();
          const text = tools.diagnosticsText({ app: ctx.app, pwa: pwa.getState(), worker, info, counts });
          try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied. Paste it into your chat with Claude if something is wrong.'; } catch (err) { msg.textContent = text; }
        } }),
        el('span', { class: 'faint', text: 'Version, storage and browser details. No personal data. Handy for asking for help.' }))),
    msg);
}

/* ---------- Storage status (moved here from the old single Settings screen) ---------- */

import { formatBytes, infoRow, badge } from './bits.js';

export function storageStatusCard(ctx) {
  const body = el('div', { class: 'stack' }, el('p', { class: 'muted', text: 'Checking\u2026' }));
  (async () => {
    const info = await ctx.db.info();
    const saving = ctx.settings.status();
    const rows = [];
    if (info.ok) {
      rows.push(infoRow('Database', '', badge('success', 'Working')));
      rows.push(infoRow('Database version', String(info.version)));
      rows.push(infoRow('Data stores', String(info.stores.length)));
      rows.push(infoRow('Space used', formatBytes(info.usage)));
      rows.push(infoRow('Space available to Daymark', formatBytes(info.quota)));
      rows.push(infoRow('Protected from clean-up', '', info.persisted === true ? badge('success', 'Yes') : badge('warning', info.persisted === false ? 'Not yet' : 'Unknown')));
    } else {
      rows.push(infoRow('Database', '', badge('danger', 'Unavailable')));
      rows.push(el('p', { text: info.error }));
    }
    if (!saving.saving) rows.push(el('p', { class: 'muted', text: `Changes cannot be saved right now: ${saving.error}` }));
    if (info.ok && info.persisted !== true) rows.push(el('p', { class: 'faint', text: 'Tip: after installing Daymark to your Home Screen, the browser is far less likely to clear your data. Backups are the real safety net.' }));
    body.replaceChildren(...rows);
  })();
  return el('section', { class: 'card' }, el('h2', { class: 'card__title', text: 'Storage status' }), body);
}

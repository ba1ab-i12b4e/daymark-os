/* ==========================================================================
   settings/sync-card.js: "Sync between devices" card (0.19.0)
   Two buttons: save a sync file, and merge a sync file from another device.
   ========================================================================== */

import { el } from '../../core/utils.js';
import * as backup from '../../core/backup.js';
import * as sync from '../../core/sync.js';
import { toast } from '../../ui/toast.js';

const label = (n) => n.charAt(0).toUpperCase() + n.slice(1);
const when = (iso) => { if (!iso) return 'never'; const d = new Date(iso); return Number.isNaN(d.getTime()) ? 'unknown' : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }); };
const readFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error || new Error('The file could not be read.')); r.readAsText(file); });

export function syncCard(ctx) {
  const { settings } = ctx;
  const status = el('div', { class: 'stack' });
  const message = el('div', { class: 'stack', 'aria-live': 'polite' });
  const dialog = el('dialog', { class: 'modal', 'aria-labelledby': 'syncTitle' });
  const fileInput = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'aria-label': 'Choose a sync file' });
  const nameInput = el('input', { class: 'input', type: 'text', maxlength: '20', 'aria-label': 'This device name', value: settings.get('sync.deviceName') || sync.guessDeviceName() });

  const say = (kind, ...lines) => message.replaceChildren(...lines.map((t) => el('p', { class: kind === 'error' ? 'badge badge--danger' : 'muted', text: t })));
  const row = (a, b) => el('div', { class: 'row row--between' }, el('span', { text: a }), el('span', { class: 'muted', text: b }));

  async function draw() {
    const info = await sync.getInfo();
    status.replaceChildren(
      row('Last sync file saved', when(info.lastSavedAt)),
      row('Last merge', info.lastMergedAt ? `${when(info.lastMergedAt)} from ${info.lastMergedFrom} (${info.lastMergedChanges} change${info.lastMergedChanges === 1 ? '' : 's'})` : 'never'));
  }

  async function deviceName() {
    const v = nameInput.value.trim().slice(0, 20) || sync.guessDeviceName();
    if (v !== settings.get('sync.deviceName')) await settings.set('sync.deviceName', v);
    return v;
  }

  async function onSave() {
    try {
      const done = await sync.saveSyncFile(await deviceName());
      toast(`Sync file saved (${done.records} records).`);
      say('info', 'Put the file in your OneDrive (or iCloud Drive), then open it on your other device with "Merge from a sync file". Never put it on GitHub.');
      draw();
    } catch (err) { console.error('[sync] save failed', err); say('error', 'The sync file could not be created: ' + (err.message || err)); }
  }

  async function onFile() {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    say('info', 'Checking the file…');
    let result;
    try { result = await sync.inspect(await readFile(file)); }
    catch (err) { say('error', 'The file could not be read: ' + (err.message || err)); return; }
    if (!result.ok) { say('error', 'This file cannot be merged. Nothing was changed.', ...result.errors); return; }
    message.replaceChildren();
    openConfirm(result);
  }

  const close = () => { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); };

  function openConfirm(result) {
    const { plan } = result;
    const rows = Object.entries(plan.summary).filter(([, s]) => s.added || s.updated || s.removed || s.keptYours)
      .map(([name, s]) => el('div', { class: 'row row--between' }, el('span', { text: label(name) }),
        el('span', { class: 'muted', text: [s.added && `${s.added} new`, s.updated && `${s.updated} updated`, s.removed && `${s.removed} removed`, s.keptYours && `${s.keptYours} kept yours`].filter(Boolean).join(', ') })));
    const nothing = plan.changes === 0;
    dialog.replaceChildren(
      el('h2', { class: 'modal__title', id: 'syncTitle', text: nothing ? 'Already in sync' : 'Merge this file?' }),
      el('div', { class: 'stack' },
        el('p', { text: `Saved on ${when(result.exportedAt)}${result.device ? ` from ${result.device}` : ''}.` }),
        nothing ? el('p', { class: 'muted', text: 'This device already has everything in the file. Nothing needs to change.' })
          : el('div', { class: 'stack' }, ...rows),
        nothing ? null : el('p', { class: 'muted', text: 'Nothing is replaced wholesale: new things are added, and when both devices changed the same thing, the newest copy wins. Settings and looks are not touched.' }),
        nothing ? null : el('p', { class: 'muted', text: 'A copy of your current data is kept first, so you can undo this under Backup and restore.' }),
        ...result.warnings.map((w) => el('p', { class: 'faint', text: w }))),
      el('div', { class: 'modal__actions' },
        el('button', { class: 'btn', text: nothing ? 'Close' : 'Cancel', onclick: close }),
        nothing ? null : el('button', { class: 'btn btn--primary', text: 'Merge', onclick: async (e) => {
          e.target.disabled = true;
          try { await sync.applyMerge(result); close(); toast('Merged. Reloading…'); setTimeout(() => backup.hooks.reload(), 1200); }
          catch (err) { close(); console.error('[sync] merge failed', err); say('error', 'The merge failed and your data was not changed: ' + (err.message || err)); }
        } })));
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }

  fileInput.addEventListener('change', onFile);
  nameInput.addEventListener('change', deviceName);
  draw();

  return el('section', { class: 'card span-2' },
    el('h2', { class: 'card__title', text: 'Sync between devices' }),
    el('div', { class: 'stack' },
      el('p', { class: 'muted', text: 'Keep your PC, iPad and iPhone matching. Save a sync file on one device, then merge it on the other. Both ways work, and nothing is overwritten.' }),
      el('label', { class: 'field' }, el('span', { class: 'field__label', text: 'This device is called' }), nameInput),
      status,
      el('div', { class: 'row' },
        el('button', { class: 'btn btn--primary', text: 'Save sync file', onclick: onSave }),
        el('button', { class: 'btn', text: 'Merge from a sync file…', onclick: () => fileInput.click() }),
        fileInput),
      message,
      el('p', { class: 'faint', text: 'Keep your devices\' clocks on automatic time. Deleting something on one device removes it on the other at the next merge. Settings and looks stay separate on each device.' })),
    dialog);
}

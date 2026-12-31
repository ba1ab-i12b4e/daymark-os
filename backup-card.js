/* ==========================================================================
   settings/backup-card.js: the Backup and restore card on the Settings screen
   ========================================================================== */

import { el } from '../../core/utils.js';
import * as backup from '../../core/backup.js';
import { toast } from '../../ui/toast.js';

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('The file could not be read.'));
    reader.readAsText(file);
  });
}

function formatDate(iso) {
  if (!iso) return 'never';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'unknown' : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

const label = (name) => name.charAt(0).toUpperCase() + name.slice(1);

export function backupCard(ctx) {
  const { settings } = ctx;

  const statusBody = el('div', { class: 'stack' });
  const messageBox = el('div', { class: 'stack', 'aria-live': 'polite' });
  const reminderBody = el('div', { class: 'field' });
  const undoBody = el('div', { class: 'stack' });

  const fileInput = el('input', {
    type: 'file',
    accept: 'application/json,.json',
    hidden: true,
    'aria-label': 'Choose a backup file',
  });

  const dialog = el('dialog', { class: 'modal', 'aria-labelledby': 'restoreTitle' });

  /* ---------- Status ---------- */
  async function drawStatus() {
    const info = await backup.getInfo();
    const row = (name, value) => el('div', { class: 'row row--between' },
      el('span', { text: name }), el('span', { class: 'muted', text: value }));
    statusBody.replaceChildren(...[
      row('Last backup', formatDate(info.lastBackupAt)),
      row('Records in last backup', info.lastBackupRecords === undefined ? '-' : String(info.lastBackupRecords)),
      info.lastRestoreAt ? row('Last restore', formatDate(info.lastRestoreAt)) : null].filter(Boolean));
  }

  /* ---------- Messages ---------- */
  function showMessages(kind, lines) {
    messageBox.replaceChildren(...lines.map((text) =>
      el('p', { class: kind === 'error' ? 'badge badge--danger' : 'muted', text })));
  }

  /* ---------- Reminder choice ---------- */
  function drawReminder() {
    const current = settings.get('backup.reminderDays');
    const options = [
      { value: 0, text: 'Never' }, { value: 3, text: '3 days' }, { value: 7, text: '7 days' },
      { value: 14, text: '14 days' }, { value: 30, text: '30 days' },
    ];
    reminderBody.replaceChildren(
      el('span', { class: 'field__label', text: 'Remind me to back up after' }),
      el('div', { class: 'row' }, ...options.map((o) =>
        el('button', {
          class: 'btn btn--sm' + (o.value === current ? ' btn--primary' : ''),
          'aria-pressed': String(o.value === current),
          text: o.text,
          onclick: async () => { await settings.set('backup.reminderDays', o.value); drawReminder(); },
        }))));
  }

  /* ---------- Undo ---------- */
  async function drawUndo() {
    const undo = await backup.getUndo();
    if (!undo) { undoBody.replaceChildren(); return; }
    undoBody.replaceChildren(
      el('p', { class: 'muted', text: `A copy of your data from before the last restore (${formatDate(undo.savedAt)}) is kept.` }),
      el('div', { class: 'row' },
        el('button', {
          class: 'btn btn--sm btn--danger',
          text: 'Undo last restore',
          onclick: async () => {
            try {
              await backup.undoRestore();
              toast('Restore undone. Reloading…');
              setTimeout(() => backup.hooks.reload(), 1200);
            } catch (err) {
              showMessages('error', [err.message || 'Undo failed.']);
            }
          },
        })));
  }

  /* ---------- Download ---------- */
  async function onDownload() {
    try {
      const done = await backup.download();
      toast(`Backup saved (${done.records} records).`);
      showMessages('info', ['Keep the file somewhere safe, such as the Files app, iCloud Drive or a USB stick. Never put it on GitHub.']);
      drawStatus();
    } catch (err) {
      console.error('[backup] download failed', err);
      showMessages('error', ['The backup could not be created: ' + (err.message || err)]);
    }
  }

  /* ---------- Restore ---------- */
  async function onFileChosen() {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    showMessages('info', ['Checking the file…']);

    let inspection;
    try {
      inspection = await backup.inspectFile(await readFile(file));
    } catch (err) {
      showMessages('error', ['The file could not be read: ' + (err.message || err)]);
      return;
    }

    if (!inspection.ok) {
      showMessages('error', ['This backup cannot be restored. Nothing was changed.', ...inspection.errors]);
      return;
    }
    messageBox.replaceChildren();
    openConfirm(inspection);
  }

  function closeDialog() {
    if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open');
  }

  function openConfirm(inspection) {
    const rows = Object.entries(inspection.stores).map(([name, count]) =>
      el('div', { class: 'row row--between' },
        el('span', { text: label(name) }),
        el('span', { class: 'muted', text: `${count} record${count === 1 ? '' : 's'}` })));

    dialog.replaceChildren(
      el('h2', { class: 'modal__title', id: 'restoreTitle', text: 'Restore this backup?' }),
      el('div', { class: 'stack' },
        el('p', { text: `Made on ${formatDate(inspection.exportedAt)}${inspection.appVersion ? ` (version ${inspection.appVersion})` : ''}.` }),
        el('div', { class: 'stack' }, ...rows),
        el('p', { class: 'badge badge--warning', text: 'This replaces the matching data on this device with the data in the file.' }),
        el('p', { class: 'muted', text: 'A copy of your current data is kept first, so you can undo this.' }),
        ...inspection.warnings.map((w) => el('p', { class: 'faint', text: w }))),
      el('div', { class: 'modal__actions' },
        el('button', { class: 'btn', text: 'Cancel', onclick: closeDialog }),
        el('button', {
          class: 'btn btn--primary',
          text: 'Restore',
          onclick: async (event) => {
            event.target.disabled = true;
            try {
              await backup.restore(inspection);
              closeDialog();
              toast('Restore complete. Reloading…');
              setTimeout(() => backup.hooks.reload(), 1200);
            } catch (err) {
              closeDialog();
              console.error('[backup] restore failed', err);
              showMessages('error', ['The restore failed and your data was not changed: ' + (err.message || err)]);
            }
          },
        })));

    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }

  fileInput.addEventListener('change', onFileChosen);

  drawStatus();
  drawReminder();
  drawUndo();

  return el('section', { class: 'card span-2' },
    el('h2', { class: 'card__title', text: 'Backup and restore' }),
    el('div', { class: 'stack' },
      el('p', { class: 'muted', text: 'Your data is stored only on this device. A backup file is your safety net, and the way to move your data to another device.' }),
      statusBody,
      el('div', { class: 'row' },
        el('button', { class: 'btn btn--primary', text: 'Download backup', onclick: onDownload }),
        el('button', { class: 'btn', text: 'Restore from file…', onclick: () => fileInput.click() }),
        fileInput),
      messageBox,
      reminderBody,
      undoBody,
      el('p', { class: 'faint', text: 'Backup files contain your personal data. Keep them private and never upload them to GitHub.' })),
    dialog);
}

/* ==========================================================================
   ui/backup-reminder.js: the "please back up" banner at the top of the app
   Shows only when a backup is due (see reminderStatus in core/backup.js),
   disappears after a backup, and can be postponed until tomorrow.
   ========================================================================== */

import { el } from '../core/utils.js';
import * as backup from '../core/backup.js';
import { on } from '../core/events.js';
import { toast } from './toast.js';

export function mountBackupReminder(host) {
  async function refresh() {
    let status;
    try { status = await backup.reminderStatus(); } catch (err) { status = { due: false }; }

    if (!status.due) { host.replaceChildren(); return; }

    const message = status.never
      ? 'You have not backed up your data yet.'
      : `Your last backup was ${status.daysSince} days ago.`;

    host.replaceChildren(
      el('div', { class: 'banner', role: 'status' },
        el('span', { text: message }),
        el('button', {
          class: 'btn btn--sm',
          text: 'Back up now',
          onclick: async () => {
            try {
              const done = await backup.download();
              toast(`Backup saved (${done.records} records).`);
            } catch (err) {
              toast('The backup could not be created.');
              console.error('[backup-reminder]', err);
            }
          },
        }),
        el('button', {
          class: 'btn btn--sm',
          text: 'Remind me tomorrow',
          onclick: async () => { await backup.snooze(1); refresh(); },
        })));
  }

  on('backup:done', refresh);
  on('backup:restored', refresh);
  on('settings:changed', ({ path }) => { if (path === 'backup.reminderDays') refresh(); });
  return refresh();
}

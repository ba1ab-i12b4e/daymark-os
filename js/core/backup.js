/* ==========================================================================
   backup.js: export, import, validation and backup reminders
   Your data lives only on this device, so a backup file is your safety net
   and the way to move data between devices.

   The backup is a plain JSON file:
     { app: 'daymark-os', format: 1, exportedAt, appVersion, dbVersion,
       stores: { settings: [ ...records ], habits: [ ...records ] } }

   Safety rules
   - Nothing is changed until the whole file has been checked.
   - A restore is ALL OR NOTHING (one database transaction).
   - Before every restore, a copy of your current data is kept so you can undo.
   - The 'meta' store (bookkeeping) is never exported or overwritten by a restore.
   - Stores in the file that this version does not know are skipped, not lost
     (they stay in the file you keep).
   ========================================================================== */

import * as db from './db.js';
import * as settings from './settings.js';
import { APP } from './config.js';
import { LATEST_VERSION } from './migrations.js';
import { emit } from './events.js';

export const FORMAT = 1;                      // version of the backup file layout
export const MAX_BYTES = 50 * 1024 * 1024;    // refuse files over 50 MB
const DAY = 24 * 60 * 60 * 1000;
const NOT_BACKED_UP = ['meta'];               // bookkeeping stays on the device

/* Replaceable by tests, and the one place the browser download happens. */
export const hooks = {
  saveFile(filename, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  reload() { window.location.reload(); },
};

/* ---------- Export ---------- */

export async function buildBackup() {
  const stores = await db.exportAll(NOT_BACKED_UP);
  return {
    app: 'daymark-os',
    format: FORMAT,
    appVersion: APP.version,
    dbVersion: LATEST_VERSION,
    exportedAt: new Date().toISOString(),
    note: 'Daymark OS backup. This file contains personal data. Keep it private and never upload it to a public place such as GitHub.',
    stores,
  };
}

export function backupFilename(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `daymark-backup-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

export async function download() {
  const backup = await buildBackup();
  const records = Object.values(backup.stores).reduce((sum, list) => sum + list.length, 0);
  hooks.saveFile(backupFilename(), JSON.stringify(backup, null, 2));
  await updateMeta({ lastBackupAt: backup.exportedAt, lastBackupRecords: records, snoozedUntil: null });
  emit('backup:done', { records });
  return { records, filename: backupFilename() };
}

/* ---------- Validation (pure: no database access) ---------- */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/* True if any object inside has a key called __proto__, or nesting is absurdly deep. */
function isUnsafe(value, depth = 0) {
  if (depth > 40) return true;
  if (Array.isArray(value)) return value.some((v) => isUnsafe(v, depth + 1));
  if (isObject(value)) {
    return Object.keys(value).some((k) => k === '__proto__' || isUnsafe(value[k], depth + 1));
  }
  return false;
}

/* schemaOfDevice: { storeName: keyPath } for the stores this device has. */
export function validateBackup(text, schemaOfDevice) {
  const result = { ok: false, errors: [], warnings: [], skipped: [], stores: {}, data: {}, exportedAt: null, appVersion: null };
  const fail = (message) => { result.errors.push(message); return result; };

  if (typeof text !== 'string' || text.length === 0) return fail('The file is empty.');
  if (text.length > MAX_BYTES) return fail('The file is too large to be a Daymark backup.');

  let parsed;
  try { parsed = JSON.parse(text); } catch (err) { return fail('This is not a readable backup file (it is not valid JSON).'); }

  if (!isObject(parsed) || parsed.app !== 'daymark-os') return fail('This file is not a Daymark OS backup.');
  if (typeof parsed.format !== 'number' || parsed.format < 1) return fail('The backup file has no valid format number.');
  if (parsed.format > FORMAT) return fail('This backup was made by a newer version of Daymark. Update the app first, then try again.');
  if (!isObject(parsed.stores)) return fail('The backup file contains no data section.');

  result.exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null;
  result.appVersion = typeof parsed.appVersion === 'string' ? parsed.appVersion : null;
  if (typeof parsed.dbVersion === 'number' && parsed.dbVersion > LATEST_VERSION) {
    result.warnings.push('This backup comes from a newer database version. Data this version does not know about is skipped.');
  }

  for (const [name, records] of Object.entries(parsed.stores)) {
    if (name === 'meta') { result.skipped.push(name); continue; }
    if (!Object.prototype.hasOwnProperty.call(schemaOfDevice, name)) { result.skipped.push(name); continue; }

    const keyPath = schemaOfDevice[name];
    if (typeof keyPath !== 'string') { result.errors.push(`"${name}" cannot be restored because it has no key field.`); continue; }
    if (!Array.isArray(records)) { result.errors.push(`"${name}" is damaged (its records are not a list).`); continue; }

    const seen = new Set();
    let problem = null;
    for (let i = 0; i < records.length && !problem; i++) {
      const record = records[i];
      if (!isObject(record)) { problem = `record ${i + 1} is not an object`; break; }
      const key = record[keyPath];
      if (typeof key !== 'string' && typeof key !== 'number') { problem = `record ${i + 1} has no "${keyPath}" value`; break; }
      if (seen.has(key)) { problem = `two records share the same "${keyPath}" (${key})`; break; }
      seen.add(key);
      if (isUnsafe(record)) { problem = `record ${i + 1} contains unsafe content`; break; }
    }
    if (problem) { result.errors.push(`"${name}" is damaged: ${problem}.`); continue; }

    result.stores[name] = records.length;
    result.data[name] = records;
  }

  if (result.errors.length === 0 && Object.keys(result.stores).length === 0) {
    result.errors.push('The file has no data this version of Daymark can restore.');
  }
  if (result.skipped.length > 0) {
    result.warnings.push(`Skipped data this version does not use: ${result.skipped.join(', ')}.`);
  }
  result.ok = result.errors.length === 0;
  return result;
}

/* Reads a file the user picked and checks it. Changes nothing. */
export async function inspectFile(text) {
  const schemaOfDevice = await db.schema(NOT_BACKED_UP);
  return validateBackup(text, schemaOfDevice);
}

/* ---------- Restore and undo ---------- */

/* Takes a result from inspectFile(). Keeps a safety copy, then replaces the data. */
export async function restore(inspection) {
  if (!inspection || !inspection.ok) throw new Error('This backup did not pass the checks, so nothing was restored.');

  const before = await db.exportAll(NOT_BACKED_UP);
  await db.put('meta', { key: 'preRestore', savedAt: new Date().toISOString(), appVersion: APP.version, stores: before });

  await db.replaceStores(inspection.data);                 // all or nothing
  await updateMeta({ lastRestoreAt: new Date().toISOString() });
  emit('backup:restored', { stores: inspection.stores });
  return inspection.stores;
}

export async function getUndo() {
  const record = await db.get('meta', 'preRestore');
  return record ? { savedAt: record.savedAt } : null;
}

export async function undoRestore() {
  const record = await db.get('meta', 'preRestore');
  if (!record) throw new Error('There is nothing to undo.');
  await db.replaceStores(record.stores);
  await db.remove('meta', 'preRestore');
  emit('backup:restored', { stores: {} });
}

/* ---------- Bookkeeping and reminders ---------- */

async function updateMeta(patch) {
  const current = (await db.get('meta', 'backup')) || { key: 'backup' };
  await db.put('meta', { ...current, ...patch, key: 'backup' });
}

export async function getInfo() {
  return (await db.get('meta', 'backup')) || {};
}

/* Is there any user data worth protecting? */
async function hasData() {
  const names = Object.keys(await db.schema(NOT_BACKED_UP));
  for (const name of names) if ((await db.count(name)) > 0) return true;
  return false;
}

/* Decides whether to show the "please back up" reminder. */
export async function reminderStatus(now = Date.now()) {
  const days = settings.get('backup.reminderDays');
  if (!days) return { due: false };
  if (!(await hasData())) return { due: false };

  const info = await getInfo();
  if (info.snoozedUntil && now < Date.parse(info.snoozedUntil)) return { due: false };

  const app = await db.get('meta', 'app');
  const reference = info.lastBackupAt || (app && app.firstRun);
  const since = reference ? Date.parse(reference) : NaN;
  if (Number.isNaN(since)) return { due: false };

  const daysSince = Math.floor((now - since) / DAY);
  return { due: daysSince >= days, daysSince, never: !info.lastBackupAt };
}

export async function snooze(days = 1) {
  await updateMeta({ snoozedUntil: new Date(Date.now() + days * DAY).toISOString() });
}

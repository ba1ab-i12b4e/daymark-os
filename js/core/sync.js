/* ==========================================================================
   core/sync.js: smart merge between devices (0.19.0)

   How it works, in plain words
   - "Save sync file" makes a normal Daymark backup file plus a list of what you deleted.
   - "Merge from file" reads such a file from another device and combines it with this device:
       * things that exist on only one device are added to the other
       * a thing changed on both: the most recently changed copy wins
       * a thing you deleted on one device is deleted on the other (unless it was changed after)
   - Nothing is ever replaced wholesale. A copy of your data is kept first, so you can undo.
   - Settings (themes, layout, About you) are NOT merged: each device keeps its own look.

   Known limits: it compares the clocks of your devices (keep them on automatic time);
   ticking a habit OFF on one device is not carried over (the tick on the other device stays).
   ========================================================================== */

import * as db from './db.js';
import * as backup from './backup.js';
import { APP } from './config.js';
import { emit } from './events.js';

const SKIP = ['meta', 'settings'];

/* ---------- Pure merge planning (no database access) ---------- */

const stamp = (r) => (r && typeof r._u === 'number' ? r._u : 0);
const sameData = (a, b) => {
  const strip = ({ _u, ...rest }) => rest;
  return JSON.stringify(sortKeys(strip(a))) === JSON.stringify(sortKeys(strip(b)));
};
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

/* local / incoming: { store: [records] }, tombs: { store: { key: ms } }, keyPaths: { store: 'id' } */
export function planMerge({ local, incoming, localTombs = {}, incomingTombs = {}, keyPaths }) {
  const puts = {}; const dels = {}; const summary = {};
  for (const store of Object.keys(incoming)) {
    if (SKIP.includes(store) || !keyPaths[store]) continue;
    const kp = keyPaths[store];
    const L = new Map((local[store] || []).map((r) => [String(r[kp]), r]));
    const I = new Map((incoming[store] || []).map((r) => [String(r[kp]), r]));
    const s = { added: 0, updated: 0, removed: 0, same: 0, keptYours: 0 };
    const lt = localTombs[store] || {}; const it = incomingTombs[store] || {};
    for (const key of new Set([...L.keys(), ...I.keys(), ...Object.keys(it)])) {
      const l = L.get(key); const i = I.get(key);
      const tomb = Math.max(lt[key] || 0, it[key] || 0);
      if (l && i) {
        if (tomb > Math.max(stamp(l), stamp(i))) { (dels[store] = dels[store] || []).push(l[kp]); s.removed++; continue; }
        if (sameData(l, i)) { s.same++; continue; }
        if (stamp(i) > stamp(l)) { (puts[store] = puts[store] || []).push(i); s.updated++; }
        else { s.keptYours++; }
      } else if (i && !l) {
        if (tomb && tomb >= stamp(i)) { s.same++; continue; }   // you deleted it here after it last changed there
        (puts[store] = puts[store] || []).push(i); s.added++;
      } else if (l && !i) {
        if (it[key] && it[key] > stamp(l)) { (dels[store] = dels[store] || []).push(l[kp]); s.removed++; }
        else s.same++;
      }
    }
    summary[store] = s;
  }
  const total = { added: 0, updated: 0, removed: 0, keptYours: 0 };
  for (const s of Object.values(summary)) for (const k of Object.keys(total)) total[k] += s[k];
  return { puts, dels, summary, total, changes: total.added + total.updated + total.removed };
}

export function mergeTombstones(a = {}, b = {}) {
  const out = {};
  for (const src of [a, b]) for (const [store, keys] of Object.entries(src || {})) for (const [k, t] of Object.entries(keys || {})) {
    const cur = (out[store] = out[store] || {});
    cur[k] = Math.max(cur[k] || 0, Number(t) || 0);
  }
  return out;
}

/* ---------- Device name ---------- */

export function guessDeviceName(ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) {
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'PC';
  if (/Mac/.test(ua)) return 'Mac';
  return 'This device';
}
const safeName = (s) => String(s || '').trim().replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 20) || 'device';

/* ---------- File ---------- */

export const syncFilename = (deviceName, date = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `daymark-sync-${safeName(deviceName).replace(/\s+/g, '-')}-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}.json`;
};

export async function buildSyncFile(deviceName) {
  const file = await backup.buildBackup();
  delete file.stores.settings;
  return { ...file, sync: true, device: safeName(deviceName), tombstones: await db.getTombstones(),
    note: 'Daymark OS sync file. It contains personal data. Keep it private and never upload it to a public place such as GitHub.' };
}

export async function saveSyncFile(deviceName) {
  const file = await buildSyncFile(deviceName);
  const records = Object.values(file.stores).reduce((n, l) => n + l.length, 0);
  backup.hooks.saveFile(syncFilename(deviceName), JSON.stringify(file, null, 2));
  await setInfo({ lastSavedAt: file.exportedAt, lastSavedRecords: records });
  return { records };
}

/* Reads a sync file or an ordinary backup. Changes nothing. */
export async function inspect(text) {
  const inspection = await backup.inspectFile(text);
  if (!inspection.ok) return { ok: false, errors: inspection.errors };
  let tombstones = {};
  try { tombstones = JSON.parse(text).tombstones || {}; } catch (e) { /* inspectFile already parsed it */ }
  const keyPaths = await db.schema(['meta']);
  const local = await db.exportAll(['meta', 'settings']);
  const plan = planMerge({ local, incoming: inspection.data, localTombs: await db.getTombstones(), incomingTombs: tombstones, keyPaths });
  const device = (() => { try { return JSON.parse(text).device || null; } catch (e) { return null; } })();
  return { ok: true, plan, tombstones, exportedAt: inspection.exportedAt, device, appVersion: inspection.appVersion, warnings: inspection.warnings };
}

/* Applies a plan in ONE transaction after keeping a safety copy (the same undo as Restore). */
export async function applyMerge(inspection) {
  if (!inspection || !inspection.ok) throw new Error('This file did not pass the checks, so nothing was merged.');
  const { plan } = inspection;
  const before = await db.exportAll(['meta']);
  await db.put('meta', { key: 'preRestore', savedAt: new Date().toISOString(), appVersion: APP.version, stores: before });

  const names = [...new Set([...Object.keys(plan.puts), ...Object.keys(plan.dels)])];
  if (names.length) {
    const database = await db.open();
    await new Promise((resolve, reject) => {
      const tx = database.transaction(names, 'readwrite');
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('The merge was cancelled and nothing was changed'));
      try {
        for (const [name, list] of Object.entries(plan.puts)) for (const r of list) tx.objectStore(name).put(r);   // keeps the other device's _u stamp
        for (const [name, keys] of Object.entries(plan.dels)) for (const k of keys) tx.objectStore(name).delete(k);
      } catch (err) { try { tx.abort(); } catch (e) { /* done */ } reject(err); }
    });
  }
  await db.saveTombstones(mergeTombstones(await db.getTombstones(), inspection.tombstones));
  await setInfo({ lastMergedAt: new Date().toISOString(), lastMergedFrom: inspection.device || 'another device', lastMergedChanges: plan.changes });
  emit('backup:restored', { stores: {} });   // tells screens to reload their data
  return plan;
}

/* ---------- Bookkeeping ---------- */

export async function getInfo() { return (await db.get('meta', 'sync')) || {}; }
async function setInfo(patch) { await db.put('meta', { ...(await getInfo()), ...patch, key: 'sync' }); }
export async function getDeviceName(settings) { return settings.get('sync.deviceName') || guessDeviceName(); }

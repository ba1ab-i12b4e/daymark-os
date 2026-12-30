/* ==========================================================================
   db.js: the only file that talks to IndexedDB
   Everything else asks this file to save or load. Usage:

     import * as db from '../../core/db.js';
     await db.put('habits', { id: 'h1', name: 'Walk' });   // save (add or replace)
     const one  = await db.get('habits', 'h1');            // load one
     const all  = await db.getAll('habits');               // load all
     await db.remove('habits', 'h1');                      // delete one record

   A store (like 'habits') must first be created by an entry in migrations.js.
   ========================================================================== */

import { migrations, LATEST_VERSION, checkMigrations } from './migrations.js';

const DB_NAME = 'daymark';
let opening = null;          // the in-progress or finished open() promise

/* ---------- Opening and upgrading ---------- */

export function open() {
  if (opening) return opening;

  opening = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser does not allow saving data (IndexedDB is unavailable). Private browsing can cause this.'));
      return;
    }

    let request;
    try {
      checkMigrations();
      request = indexedDB.open(DB_NAME, LATEST_VERSION);
    } catch (err) {
      reject(err);
      return;
    }

    request.onupgradeneeded = (event) => {
      const database = request.result;
      const tx = request.transaction;
      try {
        for (const migration of migrations) {
          if (migration.version > event.oldVersion) {
            migration.up(database, tx);
          }
        }
      } catch (err) {
        console.error('[db] migration failed, upgrade cancelled, old data is untouched', err);
        tx.abort();   // cancels the whole upgrade
      }
    };

    request.onsuccess = () => {
      const database = request.result;
      // If another tab needs to upgrade, step aside so it is not blocked.
      database.onversionchange = () => { database.close(); opening = null; };
      resolve(database);
    };

    request.onerror = () => {
      const err = request.error;
      if (err && err.name === 'VersionError') {
        reject(new Error('Your saved data was made by a newer version of Daymark. Refresh the page to load the latest version.'));
      } else {
        reject(err || new Error('The database could not be opened'));
      }
    };

    request.onblocked = () => {
      console.warn('[db] upgrade is waiting for other Daymark tabs to close');
    };
  });

  opening.catch(() => { opening = null; });   // allow a retry after a failure
  return opening;
}

/* ---------- Basic operations ---------- */

function asPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function read(storeName, action) {
  const database = await open();
  const tx = database.transaction(storeName, 'readonly');
  return asPromise(action(tx.objectStore(storeName)));
}

/* Writes resolve only once the browser has fully committed the change. */
async function write(storeName, action) {
  const database = await open();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('The save was cancelled'));
    const request = action(tx.objectStore(storeName));
    request.onsuccess = () => { result = request.result; };
  });
}

export const get = (store, key) => read(store, (s) => s.get(key));
export const getAll = (store) => read(store, (s) => s.getAll());
export const count = (store) => read(store, (s) => s.count());
/* Sync support (0.19.0). Every saved record gets a hidden "_u" stamp (when it last changed) and every
   deleted record leaves a small note (a "tombstone"). Together they let two devices merge without
   bringing back things you deleted. Settings and bookkeeping are never stamped. */
const UNSYNCED = ['meta', 'settings'];
const TOMBSTONE_KEY = 'tombstones';
const TOMBSTONE_MAX = 3000;
const TOMBSTONE_DAYS = 120;

export const put = (store, value) => write(store, (s) => s.put(
  !UNSYNCED.includes(store) && value && typeof value === 'object' && !Array.isArray(value) ? { ...value, _u: Date.now() } : value));

export async function remove(store, key) {
  await write(store, (s) => s.delete(key));
  if (UNSYNCED.includes(store)) return;
  try { await noteDeleted(store, key, Date.now()); } catch (err) { console.warn('[db] could not note a deletion', err); }
}

/* Tombstones: { store: { key: deletedAtMs } }, kept in the meta store and trimmed so they stay small. */
export async function getTombstones() {
  const rec = await get('meta', TOMBSTONE_KEY);
  return (rec && rec.items) || {};
}
export function trimTombstones(items, now = Date.now()) {
  const cutoff = now - TOMBSTONE_DAYS * 86400000;
  const flat = [];
  for (const [store, keys] of Object.entries(items || {})) for (const [k, t] of Object.entries(keys)) if (t >= cutoff) flat.push([store, k, t]);
  flat.sort((a, b) => b[2] - a[2]);
  const out = {};
  for (const [store, k, t] of flat.slice(0, TOMBSTONE_MAX)) (out[store] = out[store] || {})[k] = t;
  return out;
}
export async function saveTombstones(items) {
  await write('meta', (s) => s.put({ key: TOMBSTONE_KEY, items: trimTombstones(items) }));
}
async function noteDeleted(store, key, at) {
  const items = await getTombstones();
  (items[store] = items[store] || {})[String(key)] = at;
  await saveTombstones(items);
}

/* Empties one store. Reserved for restoring a backup. Never used on updates. */
export const clear = (store) => write(store, (s) => s.clear());

/* ---------- Whole-database operations (used by backup and restore) ---------- */

/* Which stores exist and what each one's key field is: { settings: 'key', ... } */
export async function schema(exclude = []) {
  const database = await open();
  const names = [...database.objectStoreNames].filter((n) => !exclude.includes(n));
  const out = {};
  if (names.length === 0) return out;
  const tx = database.transaction(names, 'readonly');
  for (const name of names) out[name] = tx.objectStore(name).keyPath;
  return out;
}

/* Reads every record of the chosen stores in ONE transaction, so the copy is consistent. */
export async function exportAll(exclude = []) {
  const database = await open();
  const names = [...database.objectStoreNames].filter((n) => !exclude.includes(n));
  const result = {};
  if (names.length === 0) return result;
  const tx = database.transaction(names, 'readonly');
  await Promise.all(names.map(async (name) => {
    result[name] = await asPromise(tx.objectStore(name).getAll());
  }));
  return result;
}

/* Replaces the contents of the given stores with the given records, ALL OR NOTHING.
   If anything fails, the browser cancels the whole transaction and the old data stays.
   data looks like { settings: [record, ...], habits: [...] }. Stores not listed are untouched. */
export async function replaceStores(data) {
  const database = await open();
  const names = Object.keys(data);
  if (names.length === 0) return {};
  return new Promise((resolve, reject) => {
    let tx;
    try {
      tx = database.transaction(names, 'readwrite');
    } catch (err) {
      reject(err);
      return;
    }
    const counts = {};
    tx.oncomplete = () => resolve(counts);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('The restore was cancelled and nothing was changed'));
    try {
      for (const name of names) {
        const store = tx.objectStore(name);
        store.clear();
        for (const record of data[name]) store.put(record);
        counts[name] = data[name].length;
      }
    } catch (err) {
      try { tx.abort(); } catch (e) { /* already finished */ }
      reject(err);
    }
  });
}

/* ---------- Information for the Settings screen ---------- */

export async function info() {
  const result = { ok: false, error: null, version: null, stores: [], persisted: null, usage: null, quota: null };
  try {
    const database = await open();
    result.ok = true;
    result.version = database.version;
    result.stores = [...database.objectStoreNames];
  } catch (err) {
    result.error = err.message || String(err);
  }
  try {
    if (navigator.storage) {
      if (navigator.storage.persisted) result.persisted = await navigator.storage.persisted();
      if (navigator.storage.estimate) {
        const estimate = await navigator.storage.estimate();
        result.usage = estimate.usage ?? null;
        result.quota = estimate.quota ?? null;
      }
    }
  } catch (err) { /* optional information, ignore */ }
  return result;
}

/* Asks the browser not to clear our data when space is low (best effort). */
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch (err) { /* ignore */ }
  return false;
}

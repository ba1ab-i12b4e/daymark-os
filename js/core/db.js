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
export const put = (store, value) => write(store, (s) => s.put(value));
export const remove = (store, key) => write(store, (s) => s.delete(key));

/* Empties one store. Reserved for restoring a backup. Never used on updates. */
export const clear = (store) => write(store, (s) => s.clear());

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

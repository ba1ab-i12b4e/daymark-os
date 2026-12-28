/* ==========================================================================
   migrations.js: safe database upgrades
   The database has a version number. When the app needs new storage, you ADD
   one entry to the END of the list below. Browsers run only the entries the
   device has not seen yet, in order, so existing data is never touched.

   GOLDEN RULES (so your data is never lost)
   1. Never edit or delete an old entry. Only add new ones at the end.
   2. Version numbers go 1, 2, 3 ... with no gaps.
   3. A migration may CREATE stores and indexes, and may rewrite records.
      It must NEVER delete a store or clear records.
   4. If a migration throws an error, the browser cancels the whole upgrade
      and the old data stays exactly as it was.

   Example of a future entry (adds a store for transactions):
     { version: 5, description: 'Add transactions store',
       up(db) { createStore(db, 'transactions', { keyPath: 'id' }); } },
   ========================================================================== */

export const migrations = [
  {
    version: 1,
    description: 'Create the settings and meta stores',
    up(db) {
      // settings: user preferences. meta: bookkeeping (first run, versions, backups).
      createStore(db, 'settings', { keyPath: 'key' });
      createStore(db, 'meta', { keyPath: 'key' });
    },
  },
  {
    version: 2,
    description: 'Add the habits and checkins stores',
    up(db) {
      // habits: one record per habit. checkins: one record per habit per ticked day.
      createStore(db, 'habits', { keyPath: 'id' });
      createStore(db, 'checkins', { keyPath: 'id' });
    },
  },
  {
    version: 3,
    description: 'Add the goals, milestones and tasks stores',
    up(db) {
      createStore(db, 'goals', { keyPath: 'id' });
      createStore(db, 'milestones', { keyPath: 'id' });
      createStore(db, 'tasks', { keyPath: 'id' });
    },
  },
  {
    version: 4,
    description: 'Add the xp, pledges and achievements stores',
    up(db) {
      // xp: the history of every XP gain or loss. pledges: promises with a stake.
      createStore(db, 'xp', { keyPath: 'id' });
      createStore(db, 'pledges', { keyPath: 'id' });
      createStore(db, 'achievements', { keyPath: 'id' });
    },
  },
  {
    version: 5,
    description: 'Add the transactions, budgets and savings goals stores',
    up(db) {
      // transactions: money in, money out, money set aside. budgets: a monthly amount per category.
      createStore(db, 'transactions', { keyPath: 'id' });
      createStore(db, 'budgets', { keyPath: 'category' });
      createStore(db, 'savingsgoals', { keyPath: 'id' });
    },
  },
  {
    version: 6,
    description: 'Add the career stores',
    up(db) {
      // applications, contacts, skills (certificates), careerdocs (notes about documents), interviewqs (practice questions)
      createStore(db, 'applications', { keyPath: 'id' });
      createStore(db, 'contacts', { keyPath: 'id' });
      createStore(db, 'skills', { keyPath: 'id' });
      createStore(db, 'careerdocs', { keyPath: 'id' });
      createStore(db, 'interviewqs', { keyPath: 'id' });
    },
  },
  {
    version: 7,
    description: 'Add the projects store',
    up(db) {
      // projects; their milestones and tasks stay in the existing stores and carry a projectId
      createStore(db, 'projects', { keyPath: 'id' });
    },
  },
  {
    version: 8,
    description: 'Add the assistant notes store',
    up(db) {
      // assistnotes: replies from Claude that you chose to keep
      createStore(db, 'assistnotes', { keyPath: 'id' });
    },
  },
];

export const LATEST_VERSION = migrations[migrations.length - 1].version;

/* Creates a store only if it does not exist yet (extra safety). */
export function createStore(db, name, options) {
  if (db.objectStoreNames.contains(name)) return null;
  return db.createObjectStore(name, options);
}

/* Checks the list is well formed. Called by db.js before upgrading. */
export function checkMigrations() {
  migrations.forEach((m, i) => {
    if (m.version !== i + 1) {
      throw new Error(`Migration numbers must go 1, 2, 3 with no gaps (found ${m.version} at position ${i + 1})`);
    }
    if (typeof m.up !== 'function') throw new Error(`Migration ${m.version} has no up() function`);
  });
}

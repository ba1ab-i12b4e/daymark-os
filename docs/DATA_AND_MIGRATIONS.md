# Data storage and migrations

## Where data lives
All personal data is stored in **IndexedDB** inside your browser, on your device only. Nothing is sent anywhere and nothing is stored in this repository.

- Database name: `daymark`
- Version number: `LATEST_VERSION` in `js/core/migrations.js`
- Stores (like folders): `settings` (preferences) and `meta` (first-run date, versions). Modules add their own stores in later stages.

## Rules for the code
- Only `js/core/db.js` talks to IndexedDB. Everything else calls `db.get`, `db.getAll`, `db.put`, `db.remove`.
- Preferences go through `js/core/settings.js`, never straight to `db.js`.
- App updates replace the app files only. The database is separate, so an update never deletes your data.

## Adding a store for a new module (a migration)
1. Open `js/core/migrations.js`.
2. Add one entry at the END of the `migrations` list, with the next version number:

   ```js
   { version: 2, description: 'Add habits store',
     up(db) { createStore(db, 'habits', { keyPath: 'id' }); } },
   ```
3. Upload the file. The next time the app opens, the browser upgrades the database and keeps all existing records.

Never edit or delete an old entry, and never delete a store or its records in a migration. If a migration fails, the browser cancels the upgrade and the old data stays untouched.

## Adding a setting
1. Add it, with its default value, to `DEFAULT_SETTINGS` in `js/core/config.js`.
2. If only certain values are allowed, add a rule to `RULES` in `js/core/settings.js`.
3. Old saved data keeps working. Missing settings take their default.

## Browser clean-up warning
Safari can clear a website's data if the site is not used for about a week, unless it is installed to the Home Screen. The app asks the browser to protect its data, but **regular JSON backups are the real safety net** (built in a later stage).

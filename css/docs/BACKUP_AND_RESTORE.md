# Backup and restore

## Why backups matter
Your data is stored only inside the browser on each device (IndexedDB). Safari can clear a website's data if it is not used for about a week (installing to the Home Screen helps), and a lost or reset device takes the data with it. A backup file is your safety net, and the way to move data between your PC, iPad and phone.

## Making a backup
Settings → **Backup and restore** → **Download backup**. A file called `daymark-backup-YYYY-MM-DD.json` is saved.
- On a PC it goes to your Downloads folder.
- On an iPad or iPhone, Safari asks where to save it. Choose **Files** (iCloud Drive or On My iPad).

Keep copies somewhere safe. **Never upload a backup to GitHub.** The `.gitignore` blocks `daymark-backup*.json` as a second line of defence.

## Restoring
Settings → **Restore from file…** → choose the backup file.
1. The file is checked first. If anything is wrong, you get a message and **nothing is changed**.
2. A summary shows the date, version and number of records.
3. Press **Restore**. A copy of your current data is kept, then the data is replaced all in one step (all or nothing). The app reloads.
4. Changed your mind? **Undo last restore** puts your previous data back.

A restore replaces the data in the stores found in the file. Stores that are not in the file are left alone.

## Moving data between devices
1. Download a backup on the first device.
2. Send the file to the second device (iCloud Drive, email to yourself, USB).
3. Restore it there. This replaces that device's data, so back up the second device first if it has data you want to keep.

## Reminders
A banner appears if you have data and have not backed up for the chosen number of days (default 7). Choose 3, 7, 14, 30 days or never in the same card. "Remind me tomorrow" postpones it for a day.

## What is checked on import
- The file must be valid JSON made by Daymark OS.
- It must not come from a newer file format than this version understands.
- Every record must be an object with its key field, with no duplicate keys.
- Records with unsafe content are rejected.
- Data for stores this version does not have is skipped, not lost (it stays in your file).
- Files over 50 MB are refused.

## For developers
- Logic is in `js/core/backup.js`. Database-wide operations (`schema`, `exportAll`, `replaceStores`) are in `js/core/db.js`.
- **Every store a module creates must use a `keyPath`** (see `migrations.js`), otherwise it cannot be backed up or restored.
- The `meta` store is bookkeeping and is never exported.
- Backup file layout version: `FORMAT` in `backup.js`. If the layout ever changes, raise it and keep reading older formats.

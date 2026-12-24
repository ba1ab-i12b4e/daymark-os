# Changelog

## 0.0.6 - Foundation, stage 6: backup and restore
- Added JSON backup download and restore (`js/core/backup.js`, Settings → Backup and restore).
- Backup files are fully validated before anything is changed. Restore is all or nothing.
- A copy of current data is kept before every restore, with an Undo button.
- Added backup reminders (banner at the top of the app) with a choice of 3, 7, 14, 30 days or never, and "Remind me tomorrow".
- Added whole-database functions to `db.js` and a reusable toast message (`js/ui/toast.js`).
- Added `docs/BACKUP_AND_RESTORE.md`.

## 0.0.5 - Foundation, stage 5: appearance settings
- Theme engine: theme, accent colour (presets and custom), text size, font style, card style and spacing, applied live and saved.
- Settings has an Appearance card. Saved theme paints instantly on the next visit.

## 0.0.4 - Foundation, stage 4: data storage
- Added the IndexedDB layer, safe upgrade system and saved, validated settings.
- Module on/off choices survive reloads. Added a Storage card in Settings.

## 0.0.3 - Foundation, stage 3: core JavaScript
- Added configuration, event bus, module registry, router, navigation and all eight module screens.
- `index.html` became the real app shell. The Stage 2 preview moved to `design-preview.html`.

## 0.0.2 - Foundation, stage 2: CSS foundation
- Added design tokens, dark and light themes, six accent presets, base styles, responsive layout and reusable components.

## 0.0.1 - Foundation, stage 1
- Created the project skeleton: folders, README, CHANGELOG, .gitignore.
- Added a minimal index.html to confirm GitHub Pages hosting works.

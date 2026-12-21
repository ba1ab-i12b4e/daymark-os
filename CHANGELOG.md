# Changelog

## 0.0.4 - Foundation, stage 4: data storage
- Added the IndexedDB layer (`js/core/db.js`) and safe upgrade system (`js/core/migrations.js`).
- Added saved, validated user settings (`js/core/settings.js`) with defaults in `js/core/config.js`.
- Module on/off choices now survive reloads.
- Added a Storage card in Settings (database status, space used, protection from clean-up).
- The app asks the browser to protect its data from automatic clean-up.
- Added `docs/DATA_AND_MIGRATIONS.md`.

## 0.0.3 - Foundation, stage 3: core JavaScript
- Added configuration, event bus, module registry, router, navigation and all eight module screens.
- `index.html` became the real app shell. The Stage 2 preview moved to `design-preview.html`.

## 0.0.2 - Foundation, stage 2: CSS foundation
- Added design tokens, dark and light themes, six accent presets, base styles, responsive layout and reusable components.

## 0.0.1 - Foundation, stage 1
- Created the project skeleton: folders, README, CHANGELOG, .gitignore.
- Added a minimal index.html to confirm GitHub Pages hosting works.

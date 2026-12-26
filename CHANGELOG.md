# Changelog

## 0.1.0 - Foundation complete (stage 8)
- Phase 1 finished: architecture, storage, themes, backup and offline are all in place and tested.
- Rewrote `docs/ARCHITECTURE.md` to match the finished app (folders, start-up sequence, module contract, events, data).
- Added `docs/TESTING.md` (testing checklist) and `docs/ROADMAP.md` (status, Phase 2 plan, known limitations).
- Updated the README. Version raised to 0.1.0 in `config.js` and `service-worker.js`.

## 0.0.7 - Foundation, stage 7: PWA and offline
- Added the web app manifest and app icons, so Daymark can be installed to the Home Screen or desktop.
- Added the service worker (`service-worker.js`): saves every app file on the device so the app opens without internet. Installs all or nothing and never touches saved data.
- Added update handling: a "new version is ready" banner with Update now / Later. Updates never apply without the user's choice.
- Added an online/offline bar, an offline fallback page (`offline.html`) and a "ready to work offline" message.
- Added the App and offline card in Settings (offline status, files saved, versions, install help, check for updates, version-mismatch and missing-file warnings).
- Added `docs/PWA_AND_OFFLINE.md` and updated the README.

## 0.0.6 - Foundation, stage 6: backup and restore
- JSON backup download and validated, all-or-nothing restore with Undo, plus backup reminders.

## 0.0.5 - Foundation, stage 5: appearance settings
- Theme engine: theme, accent colour (presets and custom), text size, font style, card style and spacing, applied live and saved.

## 0.0.4 - Foundation, stage 4: data storage
- IndexedDB layer, safe upgrade system and saved, validated settings.

## 0.0.3 - Foundation, stage 3: core JavaScript
- Configuration, event bus, module registry, router, navigation and all eight module screens.

## 0.0.2 - Foundation, stage 2: CSS foundation
- Design tokens, dark and light themes, six accent presets, base styles, responsive layout and reusable components.

## 0.0.1 - Foundation, stage 1
- Project skeleton, README, CHANGELOG, .gitignore and a first index.html.

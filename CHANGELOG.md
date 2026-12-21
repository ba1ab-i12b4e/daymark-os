# Changelog

## 0.0.3 - Foundation, stage 3: core JavaScript
- Added the central configuration (`js/core/config.js`): app version and module list.
- Added the event bus (`js/core/events.js`), module registry (`js/core/registry.js`) and router (`js/core/router.js`).
- Added the starting point (`js/main.js`) and shared helpers (`js/core/utils.js`).
- Added navigation built automatically from the registry (`js/ui/nav.js`) and shared page pieces (`js/ui/page.js`).
- Added all eight modules as installed screens. Dashboard shows foundation status; Settings has module on/off switches; the others show "Not built yet".
- `index.html` is now the real app shell. The Stage 2 preview moved to `design-preview.html`.

## 0.0.2 - Foundation, stage 2: CSS foundation
- Added design tokens, dark and light themes, six accent presets, base styles, responsive layout and reusable components.
- Replaced `index.html` with a temporary design preview page for testing the CSS.

## 0.0.1 - Foundation, stage 1
- Created the project skeleton: folders, README, CHANGELOG, .gitignore.
- Added a minimal index.html to confirm GitHub Pages hosting works.

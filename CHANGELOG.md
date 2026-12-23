# Changelog

## 0.0.5 - Foundation, stage 5: appearance settings
- Added the theme engine (`js/core/theme.js`): theme, accent colour (presets and custom), text size, font style, card style and spacing are applied live and restored at start-up.
- Settings now has an Appearance card with controls for all of these and a reset button.
- Custom accent colours automatically get readable text colours.
- The saved theme is painted instantly on the next visit (no dark flash for light-theme users).
- The browser bar colour follows the theme.
- Added `docs/CUSTOMISATION.md`.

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

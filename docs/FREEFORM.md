# Free-form cards and hiding the menu

## Free-form (Dashboard and most screens)
Edit layout, then **Free-form**. Each card floats on a canvas.
- **Move:** drag the round grip (top right of each card in Edit layout), or focus it and use the arrow keys.
- **Overlap:** allowed. The card you touch comes to the front.
- **Resize:** drag the corner. The card keeps its shape. Hold **Shift** (PC) to change the shape. Arrow keys on the corner also resize.
- **Hide:** the dash button on each card sucks it away out of sight (no icon). **Bring back hidden cards** in the Edit layout bar returns them. For a dock of icons instead, set Settings → Appearance → Hidden cards. Voice later: `layout:minimise`, `layout:restore`.
- **Off:** Free-form: off returns to the standard grid and keeps your positions. **Reset page** clears them.

Positions are saved as fractions of the screen width in the setting `layout.float` (`{ dashboard: { on, tiles: { key: { x, y, w, h, z, m } } } }`), so they scale on any screen and are included in backups. Under 700px wide, cards stack as usual.

## Hide the menu
The arrow on the menu hides it; the round button bottom-left shows it again. Saved in `app.hideMenu`.

## Events (for buttons now, voice later)
Send with `events.emit(name, payload)`:
`layout:minimise {key}`, `layout:restore {key}`, `layout:minimise-all`, `layout:restore-all`, `layout:nav-hide`, `layout:nav-show`, `layout:nav-toggle`. A card's key is its `data-widget` id (for example `life`, `money`, `career`). Announced back: `layout:minimised`, `layout:restored`, `layout:float {on}`.

## Adding another screen
In `js/ui/float-layout.js`, add the screen id to `ROUTES`: use a CSS selector for the element that holds its cards, or `AUTO` to let Daymark find the element with the most cards. A card is any `.card`, `.fin-sum` or `[data-widget]`; its saved key is its `data-widget`, `data-layout-key` or heading text. Since 0.15.0 every module screen with cards is listed.

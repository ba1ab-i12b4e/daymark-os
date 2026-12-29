# Customisation guide

## Moving cards (Edit layout)
Tap **Edit layout** (bottom right) on any screen. Drag the round grip to move a card, tap the eye to hide or show it, and drag the corner arrow to resize it (width snaps to a 12-column grid, height is free). Tap **Done** when finished. **Reset page** restores the defaults (and brings back hidden cards). Saved in the setting `layout.orders` (Dashboard: `dashboard.order`). For developers: a "tile" is any `.card`, `[data-widget]` or `.fin-sum`; two or more tiles inside one element make it movable. Give a card `data-layout-key` if its heading changes, and a container `data-layout-host` to name it. See `js/ui/layout-editor.js`.

## What the user can change (Settings → Appearance)
| Setting | Choices | Saved as |
|---|---|---|
| Style | Glass, HUD, Classic | `appearance.style` |
| Theme | Dark, Light | `appearance.theme` |
| Accent colour | Six presets or any custom colour | `appearance.accent` |
| Text size | Small, Normal, Large, Extra large | `appearance.fontScale` |
| Font style | System, Serif, Monospace | `appearance.font` |
| Card style | Raised, Flat, Outline | `appearance.cards` |
| Spacing | Comfortable, Compact | `appearance.density` |

**Glass** (default) is frosted panels over a tinted backdrop; **Classic** is the flat look. Card style only affects Classic. To retune Glass, edit the variables at the top of `css/glass.css` (blur strength, panel brightness, corner radius, backdrop colours). Glass falls back to solid panels where blur is unsupported or the device asks for reduced transparency.

**HUD** is the futuristic console look (`css/hud.css`, variables at its top); pair it with the Cyan accent. Like Glass, it is removed completely by choosing another Style.

Everything applies instantly, is saved on the device and is restored at the next start.

## How it works
`js/core/theme.js` reads the saved settings and writes them onto the `<html>` element as attributes (`data-theme`, `data-accent`, `data-font`, `data-cards`) and CSS variables (`--font-scale`, `--density`). The stylesheets in `css/` react to those. Nothing in a module needs to know about themes: modules use the shared classes and variables, so they follow the user's choices automatically.

## Changing the look of the whole app (for you, the developer)
- **Colours:** `css/themes.css`. Edit the dark or light values, or add a new accent preset there.
- **Sizes, spacing, rounding, animation speed:** `css/tokens.css`.
- **Buttons, cards, fields:** `css/components.css`.

## Adding a new accent preset
1. In `css/themes.css`, copy one `[data-accent="..."]` line and change the name and colours.
2. In `js/core/theme.js`, add the name and colour to `ACCENT_PRESETS`.
3. In `js/core/settings.js`, add the name to the `appearance.accent` rule.

## Adding a new appearance setting
1. Add the default to `DEFAULT_SETTINGS.appearance` in `js/core/config.js`.
2. Add a rule for allowed values in `js/core/settings.js`.
3. Apply it in `apply()` in `js/core/theme.js`.
4. Add a control in `js/modules/settings/index.js`.
5. Add the matching CSS.

## Rules for modules
- Use CSS variables (`var(--accent)`, `var(--surface)`, `var(--space-4)`) instead of fixed colours or sizes.
- Never write colours directly into a module's code.

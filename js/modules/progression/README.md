# progression (Progress)

XP, levels, pledges and achievements. See `docs/PROGRESS.md`.

| File | Job |
|---|---|
| `index.js` | The module: starts the listeners, shows the tabs |
| `progress-logic.js` | The rules (levels, ranks, caps, pledges, achievements). No screens, no storage |
| `progress-data.js` | The only file that reads and writes the database |
| `listeners.js` | Turns events from other modules into XP |
| `overview-view.js` | Overview, Achievements and History tabs |
| `pledges-view.js` | Pledges tab and pop-ups |
| `rules-view.js` | Rules tab |

Styles: `css/progress.css`. Stores: `xp`, `pledges`, `achievements` (database version 4). Rule numbers live in settings under `progress`.

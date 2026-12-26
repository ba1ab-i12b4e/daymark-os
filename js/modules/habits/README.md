# habits

Habit tracking. See `docs/HABITS.md` for how it works.

| File | Job |
|---|---|
| `index.js` | The module: loads data, switches tabs, saves ticks, sends events |
| `habits-logic.js` | The rules (weekly targets, weeks, validation). No screens, no storage |
| `habits-data.js` | The only file that reads and writes the database |
| `today-view.js` | The Today tab |
| `week-view.js` | The Week tab |
| `edit-form.js` | The add / edit / delete pop-up |

Styles: `css/habits.css`. Stores: `habits`, `checkins` (database version 2).

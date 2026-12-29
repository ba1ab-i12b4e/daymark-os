# goals

Goals, milestones and tasks. See `docs/GOALS.md`.

| File | Job |
|---|---|
| `index.js` | The module: loads data, tabs, saving, events |
| `goals-logic.js` | The rules (validation, task views, goal progress). No screens, no storage |
| `goals-data.js` | The only file that reads and writes the database |
| `tasks-view.js` | The Tasks tab (also exports the task row) |
| `goals-view.js` | The Goals tab and the goal detail screen |
| `forms.js` | The add / edit pop-ups (built on `js/ui/form-dialog.js`) |

Styles: `css/goals.css`. Stores: `goals`, `milestones`, `tasks` (database version 3).

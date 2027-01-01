# Settings (version 0.10.0)

Settings has seven sub-categories (tabs). Each one is built by its own file in `js/modules/settings/`, so a tab can be changed or added without touching the others (add an entry to `TABS` in `index.js`).

| Tab | What is in it | File |
|---|---|---|
| About you | The basics, Work and study, Health and sleep, What matters to me, **My own details** (add anything), Sharing with AI | `about-you.js`, logic in `core/profile.js` |
| Appearance | Look (style, theme, accent), Text and spacing (size, font, spacing, corners), Motion and effects, Clock and menu | `appearance.js` |
| Voice | Voice commands (listening), **Spoken replies**, **Teach Daymark** (see `docs/VOICE.md`) | `voice-tab.js` |
| Backup and restore | **Sync between devices** (`docs/SYNC.md`), download and restore (unchanged), **Export part of your data**, spreadsheet (CSV) exports | `sync-card.js`, `backup-card.js`, `data-cards.js` |
| App and offline | Version and offline status (unchanged), **Keep it healthy** (refresh offline copy, copy diagnostics) | `app-card.js`, `data-cards.js` |
| Storage | Storage status, **What is stored** (record counts), **Erase data** | `data-cards.js` |
| Modules | Switch modules on or off, **Menu order and start screen** | `modules-cards.js` |

## About you
- Built-in fields are saved in the setting `profile.*`. Your own details are `profile.details`: a list of `{ id, group, label, value, type, ai }`.
- Groups: Basics, Work and study, Life and values, Interests, Health and body, Money, People, Documents and dates, Other. Types: short text, longer note, number, date. Date details show a countdown ("in 2 months").
- **Sharing with AI** (`profile.shareWithAi`): *Nothing*, *Name only* (default) or *Selected details*. Selected means your name, age, work details, sleep goal and "what matters" lines, plus custom details with "Share with AI" ticked. Never your exact birthday, weight, height or full name. The preview shows exactly what would be sent. "Copy my whole profile" copies everything for you to paste yourself.
- Daymark never sends data anywhere. Details only enter a prompt when you copy that prompt.

## Appearance options added in 0.10.0
`appearance.radius` (corners), `appearance.motion` (reduced switches off animations), `appearance.effects` (minimal removes blur and glow), `appearance.clock24`, `appearance.sidebar` (compact = icons only on wide screens).

## Data tools
- Partial backup: tick areas (habits, goals and tasks, XP and pledges, finance, settings). The file restores like any backup and only replaces the areas in it.
- CSV exports: Finance entries, Tasks, Habit check-ins. Cells that start with `=`, `+`, `-` or `@` get a leading apostrophe so a spreadsheet never runs them as formulas.
- Erase data: choose areas, type ERASE. Settings are only erased if you tick "Settings and About you". Download a backup first.

## Modules
- `app.startModule`: the screen Daymark opens on (falls back to the Dashboard if that module is off).
- `modules.order`: menu order (empty = default).

# Architecture

Daymark OS is built from plain HTML, CSS and JavaScript (native ES modules). There is no build step, no framework and no external library: what is in the repository is exactly what runs.

## The big picture
- **Core (the lobby):** always running. Navigation, storage, settings, themes, backup, offline support.
- **Modules (the rooms):** Dashboard, Assistant, Career, Finance, Projects, Habits, Progress, Settings. Each is its own folder under `js/modules/` and can be switched off.
- **Rule:** modules never import each other. They talk through the **event bus**.

## Folder structure
```
daymark-os/
├── index.html              the one page; loads CSS and js/main.js
├── manifest.webmanifest    name, icons, colours for installing the app
├── service-worker.js       saves the app files for offline use (see PWA_AND_OFFLINE.md)
├── offline.html            fallback page for an unsaved address
├── design-preview.html     test page for the CSS building blocks
├── assets/icons/           app icons
├── css/
│   ├── tokens.css          sizes, spacing, fonts, motion (no colours)
│   ├── themes.css          dark and light colours, accent presets
│   ├── base.css            reset, element defaults, font and text-size switches
│   ├── layout.css          bottom tab bar (phones) / sidebar (wide screens), card grid
│   └── components.css      card, button, badge, progress, fields, banner, toast, modal
├── js/
│   ├── main.js             start-up sequence
│   ├── core/
│   │   ├── config.js       app version, MODULES list, DEFAULT_SETTINGS
│   │   ├── events.js       event bus: on, off, once, emit
│   │   ├── registry.js     loads modules, tracks on/off and failures
│   │   ├── router.js       #/module-id navigation
│   │   ├── migrations.js   the list of database upgrades
│   │   ├── db.js           the only code that talks to IndexedDB
│   │   ├── settings.js     validated, saved preferences
│   │   ├── theme.js        applies appearance settings to the page
│   │   ├── backup.js       JSON export, validated restore, undo, reminders
│   │   ├── pwa.js          service worker, updates, install, online status
│   │   └── utils.js        el() element builder, uid(), todayISO()
│   ├── ui/                 shared pieces: page, nav, toast, banners
│   └── modules/<id>/       one folder per module, entry point index.js
└── docs/                   this documentation
```

## Start-up sequence (`js/main.js`)
1. Build the navigation (empty until modules load).
2. `settings.load()` reads saved preferences (falls back to defaults on any problem).
3. `theme.init()` applies the saved appearance.
4. `registry.loadAll()` imports every module in `config.js`. A module that fails is marked failed; the rest carry on.
5. Re-apply the modules the user switched off.
6. `router.start()` shows the screen for the current address.
7. Offline and update banners, then `pwa.init()`.
8. Record the run, then show the backup reminder if due.

## The module contract
A module is `js/modules/<id>/index.js` with a default export:
```js
export default {
  render(container, ctx) { /* REQUIRED: draw the screen into container */ },
  init(ctx)              { /* optional: once at start-up */ },
  destroy()              { /* optional: when leaving the screen */ },
};
```
`ctx` provides `app`, `events`, `db`, `settings`, `theme`, `registry`, `router`, `pwa` and the module's own `meta`. Adding, removing or disabling a module is described in `ADDING_A_MODULE.md`.

## Events (how modules communicate)
Naming: `<area>:<what happened>`. A crashing listener never stops the others.

| Event | Sent when | Data |
|---|---|---|
| `registry:loaded` | all modules finished loading | none |
| `registry:changed` | a module was switched on or off | `{ id, enabled }` |
| `module:enabled` / `module:disabled` | same moment, specific form | `{ id }` |
| `route:changed` | a screen was shown | `{ id }` |
| `settings:loaded` | saved settings were read | none |
| `settings:changed` | a setting changed | `{ path, value }` |
| `settings:error` | saving failed | the error |
| `backup:done` | a backup file was created | `{ records }` |
| `backup:restored` | data was restored or an undo ran | `{ stores }` |
| `habit:completed` / `habit:uncompleted` | a habit tick was added or removed | `{ habitId, date, name }` |
| `task:completed` / `task:uncompleted` | a task was ticked or reopened | `{ taskId, goalId, size, title }` |
| `milestone:reached` / `milestone:unreached` | a milestone changed state | `{ milestoneId, goalId, title }` |
| `goal:achieved` / `goal:reopened` | a goal was marked achieved or reopened | `{ goalId, title }` |
| `xp:changed` | XP was gained or lost | `{ delta, total, level, rank }` |
| `achievement:unlocked` | a new achievement | `{ id }` |
| `finance:week-logged` / `finance:week-unlogged` | money logged on 3+ days of a week, or no longer | `{ weekStart, days }` / `{ weekStart }` |
| `habit:toggle-request` | a screen (the Dashboard) asks Habits to tick or untick | `{ habitId, date, done }` |
| `task:toggle-request` | a screen asks Goals to tick or untick a task | `{ taskId, done }` |
| `task:add-request` | a screen asks Goals to add a task | `{ title, due }` |
| `task:added` | a task was added from a request | `{ taskId }` |
| `pwa:status` | online, update or install state changed | the state |
| `pwa:offline-ready` | the offline copy was completed for the first time | none |

Progress listens to the habit, task, milestone and goal events above. Future modules add their own.

## Data
- **IndexedDB**, database `daymark`, on the user's device only. See `DATA_AND_MIGRATIONS.md`.
- Only `db.js` touches IndexedDB. Preferences go through `settings.js`.
- Stores: `settings` (preferences) and `meta` (bookkeeping). Modules add their own through `migrations.js`. **Every store must use a `keyPath`**, or it cannot be backed up.
- `meta` is never exported or overwritten by a restore.
- App updates replace files only; they never delete data.

## Appearance
`theme.js` writes settings onto `<html>` as `data-theme`, `data-accent`, `data-font`, `data-cards` and the CSS variables `--font-scale` and `--density`. Modules use shared classes and `var(--...)` values and follow the user's choices automatically. See `CUSTOMISATION.md`.

## Offline and updates
One versioned cache holds every app file, so each version always runs complete and consistent. Installing is all or nothing. Updates are downloaded in the background and applied only when the user presses Update now. See `PWA_AND_OFFLINE.md`.

## Conventions
- British English in the interface. File names in lowercase with hyphens. Module ids: lowercase letters, digits, hyphens.
- Versions: `0.x.0` while building, `1.0.0` when complete.
- Build screens with `el()` from `utils.js`, never by assembling HTML strings from user text.
- Use CSS variables, never fixed colours.
- Every file the app needs must be in the `PRECACHE` list in `service-worker.js`.
- Bump the version in `config.js` and `service-worker.js` together on every release.

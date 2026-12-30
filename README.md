# Daymark OS

A personal productivity and life-management app. An offline-first, installable Progressive Web App built with plain HTML, CSS and JavaScript. Free to build, host and use.

**Status:** Version 0.19.0. Phase 1 (foundation) is finished, the **Dashboard** (`docs/DASHBOARD.md`) and **Finance** (`docs/FINANCE.md`, in rand) **Career** (`docs/CAREER.md`) and **Projects** (`docs/PROJECTS.md`) and the **Assistant** (`docs/ASSISTANT.md`) and **Sync between devices** (`docs/SYNC.md`) are built, and three more feature modules are built: **Habits** (`docs/HABITS.md`), **Goals & Tasks** (`docs/GOALS.md`) and **Progress** (`docs/PROGRESS.md`). A design pass is next. See `docs/ROADMAP.md`.

## Privacy
All personal data is stored only on your own device (IndexedDB). Nothing is sent anywhere. **Never put personal data or backup files in this repository.**

## Using it
Open the published site in Safari (iPad or iPhone) or Chrome/Edge, then install it: Share → Add to Home Screen. See `docs/PWA_AND_OFFLINE.md`.

## Documentation
| File | About |
|---|---|
| `docs/ARCHITECTURE.md` | How the app is organised |
| `docs/ADDING_A_MODULE.md` | Adding, removing or disabling a module |
| `docs/DATA_AND_MIGRATIONS.md` | Data storage and safe upgrades |
| `docs/CUSTOMISATION.md` | Themes, colours and appearance settings |
| `docs/BACKUP_AND_RESTORE.md` | Backups, restoring and moving between devices |
| `docs/PWA_AND_OFFLINE.md` | Installing, offline use, updates and the release checklist |
| `docs/TESTING.md` | Testing checklist for every release |
| `docs/ROADMAP.md` | What is done, what comes next, known limitations |
| `CHANGELOG.md` | Version history |

## Releasing a change
Change the version in **both** `js/core/config.js` and `service-worker.js`, add any new file to the list in `service-worker.js`, then upload. Details are in `docs/PWA_AND_OFFLINE.md`.

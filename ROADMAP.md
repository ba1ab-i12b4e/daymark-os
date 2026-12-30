# Roadmap and status

## Status
Phase 1 (Foundation, 0.1.0) is finished. Phase 2 has begun: **Habits (0.2.0), Goals & Tasks (0.3.0), Progress (0.4.0), the Dashboard (0.5.0 to 0.6.0) and Finance (0.7.0) are built**.

## Phase 1: Foundation (finished, version 0.1.0)
Done and tested:
- Folder structure, modular architecture, central configuration
- Event bus, module registry (add, remove, disable modules), router
- Responsive layout for phone, iPad and PC; dark and light themes; accent colours; text size, font, card and spacing choices
- IndexedDB storage with safe migrations; validated, saved settings
- JSON backup and restore with validation, undo and reminders
- Installable offline-first PWA with update handling and online/offline status
- Documentation and testing checklist

## Phase 2: Feature modules (proposed order)
Each module is built in one or two small stages, tested, then uploaded before the next begins.

| Order | Module | Why here |
|---|---|---|
| 1 | **Habits** (done, 0.2.0) | Smallest useful module, central to your goals. Needs a first storage migration, so it proves the whole path end to end |
| 2 | **Goals & Tasks** (done, 0.3.0) | Goals, milestones and tasks; the place where plans become action |
| 3 | **Progress (XP and levels)** (done, 0.4.0) | Listens to events from Habits, which proves modules cooperating without importing each other |
| 4 | **Dashboard** (done, 0.5.0) | Needs real data from the modules above before its widgets mean anything |
| 5 | **Finance (ZAR)** (done, 0.7.0) | Savings, income, expenses, budgets. Works with irregular income |
| 6 | **Career** (done, 0.11.0) | Job applications, CV and cover-letter notes, interview preparation, contacts and follow-ups |
| 7 | **Projects** (done, 0.13.0) | Projects, tasks, milestones, notes (including Speck) |
| 8 | **Assistant** (done, 0.14.0) | Prompt companion that builds Claude prompts from the data above, so it comes last |

Open decisions for Phase 2 (we will settle each before its module):
- Do you want anything from your old **Daymark OS 2.0** file brought in? If you find it, send it and we will choose what is worth keeping.
- XP rules: settled (see `PROGRESS.md`; all numbers editable in the app).
- Habit design: settled. Weekly consistency, no daily streaks (see `HABITS.md`).

## Known limitations (honest list)
- **Data is per device and per browser.** A Safari tab and the Home Screen app have separate storage. Moving data between devices uses backup files.
- **Safari may clear a website's data after about a week of not being used** unless it is installed to the Home Screen. Regular backups are the real safety net.
- **Sync is by file, not automatic.** Since 0.19.0 you save a sync file and merge it on the other device (`docs/SYNC.md`). Automatic sync through a free online database is a possible later step; it would move data off your devices, so it needs your decision.
- **Releases are manual:** bump the version in two places and update the file list when adding files (see `PWA_AND_OFFLINE.md`). The app warns if this is forgotten.
- **iPad status bar:** uses the standard style, so a light strip shows above the app in dark theme.
- **Six module screens say "Not built yet"** by design until Phase 2.
- Dashboard widgets for Finance, Career and Projects arrive with those modules.

## Possible later ideas (not planned)
Calendar integration, richer analytics, automated reminders, file and document storage, a personal knowledge base, Speck integration, optional sync if a suitable free solution appears.

# Sync between devices (0.19.0)

Daymark keeps your data on each device. To make your PC, iPad and iPhone match, you pass a **sync file** between them. It needs no account, no server and costs nothing.

## Using it
Settings → Backup and restore → **Sync between devices**.
1. On the device with the newest changes, press **Save sync file**.
2. Put the file where your other device can open it (OneDrive or iCloud Drive; on iPad use the Files app).
3. On the other device press **Merge from a sync file…**, choose it, read the summary and press **Merge**.
4. For a full two-way match, repeat the other way round (save on that device, merge on the first).

Do not put sync files on GitHub: they contain your personal data. `.gitignore` already blocks `daymark-backup*.json`; keep sync files out of the repository folder as well.

## What the merge does
| Situation | Result |
|---|---|
| Exists on only one device | Added to the other |
| Changed on both | The most recently changed copy wins |
| Deleted on one device | Deleted on the other, unless it was edited after the deletion |
| Identical | Nothing happens |

Settings and looks are not merged. A merge is one all-or-nothing database change, and a safety copy is kept first (Backup and restore → Undo last restore).

## How it works (for changing the code)
- `js/core/db.js`: `put` adds a hidden `_u` (milliseconds) stamp to every record except in `settings` and `meta`. `remove` records a tombstone `{store: {key: ms}}` in `meta` (`tombstones`), trimmed to 120 days and 3000 entries.
- `js/core/sync.js`: `planMerge` is a pure function (easy to test); `inspect` reads a file and builds the plan; `applyMerge` writes it in one transaction. The sync file is a normal backup (same checks as Restore) without settings, plus `sync`, `device` and `tombstones`.
- `js/modules/settings/sync-card.js`: the card. Setting `sync.deviceName`.
- Any backup file can also be merged; it just has no deletions in it.

## Limits
- Device clocks should be on automatic time; a clock that is badly wrong can make an older copy look newer.
- Un-ticking a habit on one device is not carried over (the tick on the other device stays), because a tick is its own record.
- "Erase" on the Storage tab does not leave tombstones, so erased data can return at the next merge. Delete things normally if you want it removed everywhere.
- Records not changed since before 0.19.0 have no stamp. If both devices changed the same such record, your own copy is kept.
- This is manual. Automatic sync through a free online database is a possible later step.

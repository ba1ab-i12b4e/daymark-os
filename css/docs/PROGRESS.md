# Progress: XP, levels and pledges

## How XP works
XP is a **history**. Every gain or loss is one record with its reason (see the History tab). Your total is the sum of the history (never below 0) and your **level is worked out from the total**, so it can rise and fall.

| Action | Default XP |
|---|---|
| Habit tick | 10 |
| Task: Small / Medium / Big | 10 / 25 / 60 |
| Milestone reached | 100 |
| Goal achieved | 300 |

- Each thing is recorded **once**. Un-ticking removes its XP. Ticking again gives it back once. You cannot farm by repeating.
- **Daily limits:** habits 150 XP a day, tasks 200 XP a day. Past the limit, new items still count but earn 0.
- XP only counts for activity **after** Progress was installed (a fresh start). If the Progress module is switched off, no XP is recorded.

## Levels and ranks
Cost to go from level n to n+1 = `levelBase + levelStep × n` (defaults 100 and 40). Level 1→2 costs 140; level 10→11 costs 500.

Ranks: 1 Amateur, 2 Beginner, 3 Apprentice, 4 Intermediate, 5 Skilled, 6 Expert, 7 Veteran, 8 Elite, 9 Master, 10 and above Legend.

## Pledges (the penalties)
A pledge is a promise with a deadline and a stake of 25, 50, 100 or 200 XP.
- **Keep it:** you gain the stake again. **Miss it:** you lose the stake.
- **Manual** pledges: you report the result. **Tasks** pledges ("Complete 10 tasks by Friday"): counted for you from the XP history.
- Nothing is taken automatically. After a deadline the pledge waits; you open Pledges and confirm, and the exact loss is shown first.

Guardrails (because levels can drop):
- At most **3** active pledges.
- Pledges can take at most **300 XP per week** (changeable), and never more than your XP.
- One **"Life happened"** token per calendar month cancels a missed pledge with no loss.
- A new pledge can be **cancelled free for 10 minutes** (typo protection).
- **Rules → Pledges → Off:** no new pledges, and missed ones cost nothing.

## Achievements
15 badges (first XP, habit counts, task counts, Big task, milestone, goal, a Steady week, pledges won, XP milestones). Once unlocked they stay, even if XP later drops.

## Rules tab
Every number is editable and saved in settings (`progress.*`). Changes affect new XP only. Because the level is calculated from total XP, changing the level costs changes your level immediately.

## Data (database version 4)
- `xp`: `{ id, at, date, amount, source, ref, label, tag }`. The id is fixed per source (`task:<id>`, `habit:<id>:<date>`, `milestone:<id>`, `goal:<id>`, `pledge:<id>:win|loss`), which is what stops double counting.
- `pledges`: `{ id, title, type, target, stake, deadline, status, createdAt, resolvedAt, excusedAt, xpChange }`
- `achievements`: `{ id, unlockedAt }`

## Events
Listens to `habit:*`, `task:*`, `milestone:*`, `goal:*`. Announces `xp:changed` and `achievement:unlocked`.

## Changing it later
- New XP source: have the other module emit an event, add a `baseXp` case and a listener line in `listeners.js`.
- New achievement: add an entry to `ACHIEVEMENTS` in `progress-logic.js`.
- Rank names: `RANKS` in `progress-logic.js`.

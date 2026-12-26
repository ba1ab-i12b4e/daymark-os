# Habits

## The idea
Habits are counted **by the week**, not by the day. There are no daily streaks to break and no "streak lost" messages. A busy Tuesday does not matter if the week still adds up.

## Weekly targets
| You choose | Weekly target |
|---|---|
| Every day | 7 |
| Chosen days (Mon, Wed, Fri) | the number of days chosen (3) |
| A number of times a week | that number |

- A week runs **Monday to Sunday**.
- A tick on **any** day counts. Chosen days only decide what shows on the Today list.
- Progress is ticks divided by the target, capped at 100%.
- A new habit counts from the week it is created. In that first week the target is trimmed to the days that were left, so a habit made on a Friday is not "behind" before it began.

## Screens
- **Today:** habits grouped Morning, Afternoon, Evening, Anytime. The big circle ticks today. The 8-day strip ticks today and the last 7 days. Habits not scheduled today sit under "Not scheduled today".
- **Week:** this week so far and the last 4 weeks as filling bars.
- **Add / Edit:** name (up to 60 characters), time of day, how often. Editing keeps all ticks. Deleting removes the habit and its ticks, after two confirmations. Download a backup first if unsure.

## Data
Database version 2 added two stores:
- `habits`: `{ id, name, timeOfDay, schedule, createdAt, status }`. `status` is always `active` for now; it is there so pausing or archiving can be added later.
- `checkins`: `{ id: "<habitId>_<date>", habitId, date: "YYYY-MM-DD", doneAt }`

Both are included in JSON backups automatically.

## Events (for other modules)
- `habit:completed` `{ habitId, date }`
- `habit:uncompleted` `{ habitId, date }`

The future Progress module will listen for these. Habits never imports it.

## Changing it later
- New schedule type: add a branch in `weeklyTarget`, `isScheduledOn`, `describeSchedule` and `validateHabit` in `habits-logic.js`, plus an option in `edit-form.js`.
- Change how far back you can tick: `LOOK_BACK_DAYS` in `habits-logic.js` (the 8-day strip uses the same number; the CSS grid has 8 columns, so change `repeat(8, 1fr)` in `css/habits.css` too).
- Add life-area tags or notes: add a field to the habit or a new store with a new migration (never edit migration 1 or 2).

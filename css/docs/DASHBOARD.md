# Dashboard

Your command centre. It reads what Habits, Goals and Progress have saved and shows it on one screen.

## Widgets (0.6.0)
Twelve widgets: `life`, `today`, `assistant`, `upcoming`, `stats`, `hero`, `quote`, `habits`, `controls`, `goals`, `pledges`, `week`. Each has a column span on wide screens (see `WIDGETS` in `dashboard-logic.js`). The AI assistant builds prompts in `prompts.js` and copies them; no network is used.

(The older table below shows the first seven widgets of 0.5.0.)

## Widgets (0.5.0)
| Id | Shows | Needs module |
|---|---|---|
| `hero` | Level dial, rank, XP today and this week, XP to next level | Progress |
| `today` | Tasks due today (and important undated ones) and today's habits, with tick buttons | Goals / Habits |
| `goals` | Up to four active goals as progress rings | Goals |
| `pledges` | Active pledges; "Needs you" when one is due or met | Progress |
| `week` | XP earned each of the last 7 days | Progress |
| `quick` | Add a task for today; shortcuts | none |
| `status` | Online or offline, last backup, version | none |

Customise (top right) hides, shows and reorders them. Saved in settings `dashboard.hidden` and `dashboard.order`.

## The line under the greeting
In order: a pledge waiting for you, your top task, your next habit, a nudge to add something, or "everything done".

## How ticking works
The Dashboard never edits another module's data. It sends an event (`habit:toggle-request`, `task:toggle-request`, `task:add-request`). Habits or Goals saves the change and announces `habit:completed` or `task:completed`, so Progress awards XP exactly as if you had ticked it there.

## Adding a widget
1. Write a function in `widgets.js` that returns a card (see `weekWidget`).
2. Add it to `WIDGET_BUILDERS` in `widgets.js` and to `WIDGETS` in `dashboard-logic.js` (name, and `needs`: modules it requires).
3. If it needs new data, load it in `gather()` in `index.js`.
4. Add any new file to `PRECACHE` in `service-worker.js` and bump the version.

## Shared calculations
`js/core/insights.js` holds level, pledge-phase and goal-progress logic used by several screens.

## Glass style
See `CUSTOMISATION.md`. The Dashboard uses only design tokens, so it looks right in both styles.

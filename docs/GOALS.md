# Goals & Tasks

## Three levels
- **Goal:** a bigger outcome, with an optional life area and target date.
- **Milestone:** a checkpoint inside a goal.
- **Task:** one thing to do. It can stand alone, belong to a goal, or sit inside a milestone.

## Tasks
- Quick add at the top. On the Today view it gets today's date; elsewhere it has none. "More options" opens the full form.
- **Today:** tasks due today, tasks from earlier (shown as "From earlier", not as failures), and high-priority tasks with no date ("Important").
- **Upcoming:** due after today. **All:** every open task, dated ones first. **Done:** the 40 most recently finished.

## Goal progress
Progress counts **steps**: each milestone is one step, and each task linked to the goal but to no milestone is one step.
- A milestone **with** tasks is complete when all its tasks are done (automatic).
- A milestone **without** tasks is ticked by hand.
Reaching 100% only suggests finishing: you choose when to press "Mark as achieved".

## Deleting
- Deleting a task removes only that task.
- Deleting a milestone keeps its tasks on the goal.
- Deleting a goal removes its milestones but **keeps its tasks** (unlinked), so finished work is never lost by tidying up.
Download a backup first if unsure.

## Data (database version 3)
- `goals`: `{ id, title, area, targetDate, note, status, achievedAt, createdAt }`
- `milestones`: `{ id, goalId, title, doneAt, createdAt }`
- `tasks`: `{ id, title, due, priority, size, goalId, milestoneId, doneAt, createdAt }` (`size` is small, medium or big and sets the XP; tasks made before 0.4.0 count as medium)

## Events
`task:completed` / `task:uncompleted` `{ taskId, goalId, size, title }`, `milestone:reached` / `milestone:unreached` `{ milestoneId, goalId, title }` and `goal:achieved` / `goal:reopened` `{ goalId, title }`. Progress listens to these.

## Changing it later
- Life areas: edit `AREAS` in `goals-logic.js`. Old goals keep their saved area id.
- Repeating tasks and sub-tasks are not included on purpose (repeating things belong in Habits).

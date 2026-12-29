# Projects

Bigger things you are building (Speck, a portfolio site, a course), broken into milestones and tasks.

## How it works
- **Project:** name, category, status (Idea, Active, Paused, Finished), priority (High, Medium, Low), optional deadline and notes. Finishing is a button, not a status you pick in the form.
- **Milestone:** a checkpoint ("First working prototype"). With tasks it completes when all its tasks are done; without tasks you tick it.
- **Task:** same as a Goals task (due date, priority, size Small/Medium/Big), attached to the project and optionally a milestone.
- **Progress:** steps = milestones + tasks with no milestone.
- **Lists:** Active, Ideas, Paused and Finished, sorted by priority then deadline.

## XP
No new rules. Tasks and milestones use the Goals rules, and finishing a project counts like achieving a goal (default 300 XP, editable in Progress → Rules). Reopening a project removes that XP. Ticking is recorded once only (no double counting).

## Privacy
"Hide names" (`privacy.hideNames`, shared with Career) masks names, categories and notes on this screen and the Dashboard widget. (XP toasts still show the title for a moment.)

## For developers
- Store `projects` (migration 7). Milestones and tasks stay in `milestones` and `tasks`; project milestones have `goalId: null` and a `projectId`, project tasks have `goalId: null` and a `projectId`.
- Events (same names as Goals, so Progress needs no changes): `task:completed/uncompleted`, `milestone:reached/unreached`. New: `project:completed`, `project:reopened`, `project:changed`.
- Shared maths: `projectProgress`, `activeProjects` in `js/core/insights.js` (used by the Dashboard).
- Deleting a project removes its milestones and unlinks its tasks.

# projects

Projects: project → milestones → tasks. See `docs/PROJECTS.md`.

- `index.js` the screen controller
- `projects-logic.js` rules and validation (progress maths is shared in `js/core/insights.js`)
- `projects-data.js` saving and loading (store `projects`; milestones and tasks are shared with Goals and carry a `projectId`)
- `projects-view.js` drawing, `forms.js` pop-up forms

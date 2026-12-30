# career

Career management: applications (detailed pipeline), contacts, certificates, document notes and interview practice. See `docs/CAREER.md`.

- `index.js` the screen controller (tabs, buttons, events)
- `career-logic.js` rules and validation (shared calculations live in `js/core/career-insights.js` so the Dashboard can use them)
- `career-data.js` saving and loading (stores `applications`, `contacts`, `skills`, `careerdocs`, `interviewqs`)
- `career-view.js` drawing the tabs, `forms.js` the pop-up forms

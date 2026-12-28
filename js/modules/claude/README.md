# claude (the Assistant)

Prompt companion: builds prompts from your data, you copy them into Claude, and can save the reply. No network. See `docs/ASSISTANT.md`.

- `index.js` screen controller; `assistant-logic.js` templates and checks; `assistant-data.js` reads data (read only) and saves notes (store `assistnotes`); `assistant-view.js` drawing; `forms.js` pop-ups.
- Add a template: add it to `TEMPLATES` and `BUILDERS` in `assistant-logic.js`.

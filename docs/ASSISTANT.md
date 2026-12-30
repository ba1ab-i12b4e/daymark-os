# Assistant

A prompt companion. Daymark builds a prompt from your own data, you copy it into Claude, and you can save the reply. No network, no paid service.

## Using it
1. Open Assistant, pick a prompt (Plan my day or week, Weekly review, Money check-in, Job search and interview help).
2. Check the preview, then **Copy prompt** and paste it into Claude.
3. When Claude answers, **Save Claude's reply** and paste it in. Saved replies are dated and tagged. **Make tasks** turns the list lines into tasks.

## Privacy
- Prompts use the sharing choice in Settings, About you: nothing / name only / marked details.
- Money amounts are only included in the **Money check-in**, and you can switch them to percentages. Career names can be left out per prompt.
- Hide names hides the preview and saved replies on screen.

## How it works (for changing it)
- `assistant-logic.js`: `TEMPLATES` (menu) and `BUILDERS` (text). Add a prompt by adding to both.
- `assistant-data.js`: `snapshot()` reads data (read only). Notes live in store `assistnotes` (DB v8): `{ id, title, tag, body, createdAt }`.
- Shared calculations are in `js/core/day-insights.js` (also used by the Dashboard).
- Tasks are created by sending `task:add-request` (Goals does the saving). Announces `assistant:changed`.

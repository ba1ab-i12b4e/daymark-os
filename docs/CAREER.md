# Career

Where your job search lives. Everything stays on this device and is included in backups.

## Tabs
- **Applications:** each application has a company or vessel, role, stage, link, location, applied date, follow-up date, an optional linked contact and notes. Stages: Wishlist, Applied, Phone screen, Interview, Trial day / sea trial, Reference check, Offer, Accepted, and the calm closing stages "Not this time" and "No reply". Use the selector on a card to move it. Moving out of Wishlist fills in the applied date if it is empty. Follow-up dates only count for applications still in progress.
- **Contacts:** name, type (crew agent, captain, crew member, recruiter, other), agency or vessel, phone, email, last in touch, "get in touch again" date, notes.
- **Certificates:** what you have, are working on, or want. Certificates you have can carry an expiry date: "Expires soon" shows within 90 days, then "Expired". The suggested list (STCW Basic Safety Training, ENG1 medical, seafarer first aid, RYA Powerboat Level 2, PSA, passport validity) is only a starting point: check current requirements with your agency or training provider.
- **Documents:** notes about your CV and cover-letter versions. No files are stored, on purpose.
- **Interview prep:** your questions and answers, a practised tick, and a prompt you can paste into Claude for a mock interview. The prompt contains only the role, company and your "career you are heading for" (About you), never your name or details.

## Coming up
Follow-ups (applications and contacts) and certificates that expire soon or have expired, soonest first. Shown on Applications, Contacts and Certificates, and summarised in the Dashboard widget.

## Privacy
"Hide names" (setting `privacy.hideNames`) masks company, contact and document names on the Career screens and in the Dashboard widget. Links and emails are hidden too.

## XP
Career gives no XP by itself. To be rewarded for something (for example "send 5 applications this week"), create a goal or task in Goals & Tasks.

## For developers
- Database version 6 (migration 6): stores `applications`, `contacts`, `skills`, `careerdocs`, `interviewqs`, all keyed by `id`.
- Shared calculations (stages, `comingUp`, `summary`, `skillState`) are in `js/core/career-insights.js`, so the Dashboard does not import from the Career module.
- Event: `career:changed { kind }` after any change. The Dashboard listens to it.
- Add a pipeline stage: add it to `STAGES` in `js/core/career-insights.js` (existing records keep working).

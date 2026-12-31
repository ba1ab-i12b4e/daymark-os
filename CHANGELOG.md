# Changelog

## 0.20.0 - Daymark talks back, and you can teach it
- **Spoken replies.** Daymark now answers out loud ("Task added: call the agent", "Opening Career") using your device's own voices: free, works offline, nothing is sent anywhere. Settings → Voice → Spoken replies: switch on or off, pick a voice, pick a speed, press "Hear a sample". In keep-listening mode Daymark ignores its own voice.
- **"What's on today"** (also "read me my plan", "brief me"): Daymark reads out today's tasks and the habits you still have to do.
- **More forgiving built-in commands.** Politeness is ignored ("could you please open finance for me"), as are "I'm" versus "I am". "Jot down buy milk on my to-do list" and "note down call the agent" add tasks.
- **When Daymark does not understand you** it offers the closest command ("Did you mean open Finance? Say yes") or says "teach" to add what you said as your own phrase.
- **Teach Daymark** (Settings → Voice): your own phrases, each doing one to three steps (hide or show cards, open a screen, add a task, tick a habit, hide the menu, free-form, read out today). Type or say the phrase, use {anything} for words that change, press Test it, Save. Phrases are saved on this device, are included in backups, and are checked before the built-in commands.
- **New Voice tab in Settings.** The Voice commands card moved there from Appearance (same settings, nothing lost).
- New files: `js/core/voice-teach.js`, `js/ui/speak.js`, `js/modules/settings/voice-tab.js`. New settings `voice.speak`, `voice.voice`, `voice.rate`, `voice.taught`. No database change. 119 files cached now.

## 0.19.0 - Sync between devices (smart merge)
- **Settings, Backup and restore, new "Sync between devices" card.** On one device press **Save sync file**; on another press **Merge from a sync file** and pick it. Works in both directions between PC, iPad and iPhone. Put the file in OneDrive (or iCloud Drive) so every device can open it.
- It is a **merge, not a restore**: new things are added, when both devices changed the same thing the newest copy wins, and a thing you deleted on one device is deleted on the other (unless it was edited afterwards). Before applying, a plain summary shows what will change per area. A safety copy is kept first, so **Undo last restore** also undoes a merge.
- Settings and looks (theme, layout, About you) are **not** merged: every device keeps its own.
- Behind the scenes every saved record now carries a hidden "last changed" stamp, and deletions leave a small note (kept 120 days, at most 3000). Existing data is untouched; records get their stamp the next time they are saved.
- Known limits: needs automatic clocks on your devices; un-ticking a habit on one device is not carried over; records never changed since before 0.19.0 count as old, so if both devices changed the same unstamped record, your own copy is kept.
- New files: `js/core/sync.js`, `js/modules/settings/sync-card.js`, `docs/SYNC.md`. New setting `sync.deviceName`. No database version change (still 8). 116 files cached now.

## 0.18.0 - Money check-in and smoother motion
- **Assistant: Money check-in.** A fourth prompt. It summarises this month (money in, out and set aside, your top spending categories against their budgets, last month's spending, how long your savings would last, and your savings goals) and asks Claude for a calm check-in with one or two small, realistic changes. It does not assume a salary, so it works with irregular or no income. A switch lets you leave out exact amounts: then it only shares percentages. If Hide amounts is on, the preview stays hidden until you tap Show preview. The Money prompt is greyed out when Finance is switched off.
- **Smoother motion** (the look is unchanged): when you open a screen or switch a tab, the new content fades in and drifts up a few pixels, one piece after another. Pop-up forms ease open, buttons answer your touch with a small press, and progress bars glide. It only reacts to things you do, never to data refreshing by itself. Settings → Appearance → Animations → Reduced switches all of it off, as does your device's reduced-motion setting.
- New files: `js/ui/motion.js`, `css/motion.css`, `docs/MOTION.md`. No database change. 114 files cached now.

## 0.17.0 - Voice commands
- A round **microphone button** now sits just above Edit layout. Tap it and speak. It uses your browser's own speech recognition, so nothing is installed or paid for.
- Commands: **hide / show a card** ("hide the life progress card", "show quick stats", "hide everything", "bring everything back"), **the menu** ("hide the menu", "show the tab bar"), **go to a screen** ("open career", "go to the dashboard"), **add a task** ("add task: call the agent"), **tick a habit** ("tick morning walk"), **Free-form** ("turn on free-form"), and "stop listening". Cards that are hidden come back with the same sucking-away effect in reverse.
- **Listening modes** (Settings, Appearance, Voice commands): tap for each command (default), or keep listening. Keep listening only acts on sentences that start with **"Daymark"**, so ordinary talk is ignored. You tap the mic once to start it. It is best on a PC; Safari on iPad may stop it now and then, and it restarts itself.
- Privacy: your browser (Apple, Google or Microsoft) turns the audio into words on its own servers, so it needs internet. Daymark never records or stores audio. The Settings card says so.
- If speech is not available (for example some installed-app modes on iPad), the mic says so and nothing else changes. There is no typed fallback, as you chose.
- New files: `js/core/voice-commands.js` (understands sentences), `js/ui/voice.js` (microphone), `css/voice.css`, `docs/VOICE.md`. New settings `voice.enabled` and `voice.listen`. No database change. 112 files cached now.

## 0.16.0 - Hidden cards vanish, and a themed menu button
- **Hiding a card now sucks it away.** In Free-form, the dash button on a card (now called Hide) spins it into the bottom-left corner and it is gone. It leaves no icon behind. It stays out of sight until you call it back: tap **Bring back hidden cards** in the Edit layout bar, and the card pops out again. (Voice commands will use the same events later: `layout:minimise`, `layout:restore`, `layout:minimise-all`, `layout:restore-all`.)
- Prefer little icons? Settings → Appearance → **Hidden cards** → "Icons in a dock".
- The effect is skipped if Animations is Reduced or your device asks for less motion.
- **Menu hide button:** restyled to follow the theme and accent (glass pill, accent glow, bigger on touch). It sits at the top of the sidebar on wide screens and above the tab bar on phones.
- Free-form for Finance, Career, Projects, Progress and Assistant (from 0.15.0) is included.
- Both features depend on `css/float-layout.css`. If cards or the menu button look plain and grey, that file is missing from the site.
- Storage: new setting `layout.dock`. No database change.

## 0.15.0 - Free-form on every screen
- **Free-form now works on Finance, Career, Projects, Progress and the Assistant** (and on Habits and Goals when they have two or more cards), not just the Dashboard. Open **Edit layout**, then tap **Free-form**. Drag by the grip, overlap cards, resize from the corner (the shape is kept), and minimise a card to an icon in the dock.
- Switching it on changes nothing at first: cards start exactly where they were. Each screen remembers its own positions. **Reset page** puts a screen back to normal.
- The Free-form button only shows on screens that have cards to float. Under 700px wide, cards stack as before.
- Cards are remembered by their heading, so a card keeps its place when you switch tabs or the screen redraws.
- No new files, no storage change. Positions use the existing `layout.float` setting.

## 0.14.0 - Assistant
- The **Assistant** screen is built. It is a prompt companion: Daymark writes a prompt from your own data, you copy it, paste it into Claude, and keep the answer. Nothing is sent anywhere and no paid service is used.
- Three prompts: **Plan my day or week**, **Weekly review**, and **Job search and interview help** (next steps, interview practice, or follow-up messages; you can leave real company and contact names out).
- Prompts follow what you chose in Settings, About you (nothing, name only, or marked details). A **preview** shows exactly what will be copied. With Hide names on, the preview stays hidden until you ask for it.
- **Saved replies:** paste Claude's reply, give it a title and a type, and find it again later. **Make tasks** turns the bullet or numbered lines of a reply into tasks in Goals & Tasks (you tick which ones). Saved replies are included in backups.
- Storage: database version **8** adds the `assistnotes` store. Existing data is untouched. Settings, Storage has a new "Assistant (saved replies)" area.
- The shared "what is on my plate" calculations moved to `js/core/day-insights.js`, so the Dashboard and the Assistant always agree. The Dashboard works as before.
- New files: four in `js/modules/claude/`, `css/assistant.css`, `js/core/day-insights.js` (109 cached now) and `docs/ASSISTANT.md`.

## 0.13.0 - Projects
- The Projects screen is built: **project → milestones → tasks**. Each project has a name, category (type your own, or pick Speck / Creative / Technical / Other), status (Idea, Active, Paused, Finished), priority, optional deadline and notes, and a progress bar.
- Progress counts steps: every milestone plus every task with no milestone. A milestone with tasks completes by itself; one without is ticked by hand. Overdue dates are never shown as failure.
- Project tasks are normal tasks: they use the same sizes, give the same XP and show on your Today list. Finishing a milestone gives the usual milestone XP, and **finishing a project gives the same XP as achieving a goal** (reopening it takes the XP back).
- Deleting a project removes its milestones but keeps its tasks, so finished work is never lost.
- **Hide names** (shared with Career) masks project names and notes.
- New Dashboard **Projects** widget: active projects with progress rings.
- Storage: database version **7** adds the `projects` store. Milestones and tasks stay in their existing stores with a `projectId`. Existing data is untouched. Included in backups; Settings → Storage has a new "Projects" area.
- Projects works even if Goals & Tasks is switched off. Editing a project task from the Goals screen keeps its milestone.
- New files: four in `js/modules/projects/` (103 cached now) and `docs/PROJECTS.md`.

## 0.12.0 - Free-form cards and a hideable menu
- **Free-form mode (Dashboard):** open **Edit layout**, then tap **Free-form**. Cards now float: drag a card by its grip to put it anywhere, let cards **overlap** (the one you touch comes to the front), and drag the corner to **resize** (the card keeps its shape; hold Shift on a PC to change the shape). Everything scales with the screen width, so your arrangement looks the same on any screen. Switching Free-form off brings back the normal grid and remembers your positions.
- **Minimise to icons:** each card has a small dash button. Tap it and the card shrinks to an icon in a dock at the bottom of the screen; tap the icon to bring the card back (or **Open all**). Minimised cards are saved.
- **Hide the menu:** a small arrow button on the menu (sidebar on iPad landscape and PC, tab bar on phones and small iPads) hides it for a clearer view. A round menu button appears bottom-left to bring it back. Remembered between visits.
- **Reset page** on the Dashboard also switches Free-form off and restores the standard layout.
- Ready for voice later: the app listens for the events `layout:minimise`, `layout:restore`, `layout:minimise-all`, `layout:restore-all`, `layout:nav-hide`, `layout:nav-show` and `layout:nav-toggle`.
- Free-form needs room, so on screens narrower than 700px cards stack as usual. Other screens keep the normal Edit layout; free-form for them can follow once you are happy with the Dashboard.
- New files: `css/float-layout.css`, `js/ui/float-layout.js`, `js/ui/nav-toggle.js`, `docs/FREEFORM.md` (99 cached now). Settings added: `layout.float`, `app.hideMenu`. No database change.

## 0.11.0 - Career
- The Career screen is built, in five tabs: **Applications** (a detailed pipeline: Wishlist, Applied, Phone screen, Interview, Trial day / sea trial, Reference check, Offer, Accepted, plus Not this time and No reply, with a Move control on each card), **Contacts** (agents, captains, crew, recruiters, with "get in touch again" dates), **Certificates** (STCW, ENG1 and more, with expiry warnings and a one-tap superyacht starter list), **Documents** (notes about each version of your CV and cover letters, no files stored) and **Interview prep** (common questions with your own answers, a "practised" tick and a copy-paste mock interview prompt for Claude).
- A **Coming up** card gathers follow-ups and expiring certificates. Wording is calm: "3 days ago", never "overdue".
- **Hide names** (like Hide amounts) masks company, contact and document names for when others can see your screen.
- New Dashboard **Career** widget (applications in progress, interview stage, certificates held, next dates). It can be hidden, moved and resized like the others.
- Career gives **no XP by itself**. For things you want rewarded, make a goal or task in Goals & Tasks.
- Storage: database version **6** adds five stores (`applications`, `contacts`, `skills`, `careerdocs`, `interviewqs`). Existing data is untouched. They are included in backups, partial backups and the Storage tab's erase options.
- New files: `css/career.css`, `js/core/career-insights.js` (shared with the Dashboard) and four in `js/modules/career/` (96 cached now). See `docs/CAREER.md`.

## 0.10.0 - Settings in six sub-categories
- Settings is now six tabs: **About you**, **Appearance**, **Backup and restore**, **App and offline**, **Storage**, **Modules**, each with extra options. See `docs/SETTINGS.md`.
- **About you:** a full personal profile in five cards (basics with age from your birthday, work and study, health and sleep, what matters to me) plus **My own details**: an **Add a detail** button with ideas for each group (passport expiry, certificates, emergency contact, what motivates me and more). Date details show a countdown.
- **Sharing with AI:** choose Nothing, Name only or Selected details, with a live preview of exactly what a copied prompt would contain. Selected details never include your exact birthday, weight, height or full name. Prompts now include an "About me" section.
- **Appearance:** new corner roundness, reduced animations, minimal effects (no blur or glow), 24-hour or am/pm clock, and an icons-only menu.
- **Backup and restore:** export only chosen areas; spreadsheet (CSV) exports of Finance, Tasks and Habit check-ins.
- **App and offline:** refresh the offline copy (without touching your data) and copy diagnostics (no personal data).
- **Storage:** record counts per data area, ask the browser to protect your data, and erase chosen areas (type ERASE to confirm).
- **Modules:** choose the screen Daymark opens on and reorder the menu.
- New files: `css/settings.css`, `js/core/profile.js`, `js/core/data-tools.js` and five files in `js/modules/settings/` (90 cached now). No database change.

## 0.9.0 - Hide and resize cards
- In **Edit layout** every card now has three more controls: an **eye** (hide or show the card), a **corner** you drag to resize it, and an **undo arrow** (appears once a card has a custom size) that puts it back to normal.
- **Resizing:** drag the corner. Width snaps to a 12-column grid (from a quarter of the row to full width) and height is free, so cards can be wide, tall, narrow or short.
- **Hiding:** a hidden card disappears from the screen as soon as you tap Done, for a clearer view or when others can see your screen. While editing it shows as a faded ghost so you can bring it back with the eye. **Reset page** brings everything back.
- Screens you have not customised look exactly as before; the grid is only used on screens where you changed a size or hid a card. On a phone-width screen cards stack full width.
- Sizes and hidden cards are saved with the order (`layout.orders`), so they are kept across reloads and updates and included in backups. The Dashboard's own Customise panel still works too.
- No new files (82 cached).

## 0.8.0 - Edit layout (move cards like apps on a phone)
- New **Edit layout** button (bottom right, on every screen). Tap it and every card gets a round grip and a gentle wiggle. Drag a grip to move that card; the others slide out of the way. Tap **Done** when finished.
- Works with a finger, a mouse or the keyboard (focus a grip and press the arrow keys). The screen scrolls by itself when you drag near the top or bottom edge.
- While editing, the cards are locked so you cannot press their buttons by accident.
- **Reset page** puts the current screen back in its default order.
- Your order is remembered per screen (setting `layout.orders`) and survives redraws, reloads and updates. It is included in backups. The Dashboard keeps using its own `dashboard.order`, so the old Customise panel and this tool agree.
- Works on any screen with two or more cards side by side, including future modules, with no extra code.
- New files: `js/ui/layout-editor.js`, `css/layout-editor.css` (82 files cached now). New `router.refresh()`, new icon `grip`.

## 0.7.2 - Joined goals and Hide amounts
- **Joined financial goals:** the Finance overview now shows one running track with a mark for 1, 3, 5 and 10 years. Each goal carries on from the one before it: reach R 100 000 and the 3 year goal (R 500 000) continues from there. Every step shows where it starts, where it ends, its own progress and what is still to go.
- Goals must go up from one year to the next (the form tells you if one is lower than the one before). A goal left empty is "To be decided" and the next one continues from the last decided goal.
- **Hide amounts:** a button on the Finance page replaces every rand figure with "R ••••" (Finance and the Dashboard money widget), for when others can see your screen. It is remembered until you turn it off. The copy-paste AI prompt still uses the real figures.
- **Hide goals:** the goals card has a "Hide" button; it collapses to a one-line "Financial goals are hidden" with "Show goals".
- New settings: `privacy.hideAmounts`, `finance.showGoals`. New file: `js/core/privacy.js` (80 files cached now).

## 0.7.1 - Long-term financial goals
- Finance Overview now has a **Financial goals** card: 1 year R100 000, 3 years R500 000, 5 years R1 000 000, and 10 years "To be decided".
- Each goal shows progress (all money you have set aside so far), the amount still to go and roughly how much per month gets you there. "Edit goals" changes any target; leave one empty for "To be decided".
- Targets are stored in settings (`finance.goals.y1/y3/y5/y10`, in cents), so they are included in your backup. No database change.
- Small wording fix: if you only set money aside and spent nothing, the card says "Set aside more than came in" instead of "Spent more than came in".
- No new files.

## 0.7.0 - Finance (rand)
- New **Finance** module with four tabs: Overview (money in, out, left; where it went; six-month chart; how long savings would last), Entries (by day, edit and delete), Budget (monthly amount per category, calm over-budget messages, add or remove categories) and Savings (goals with optional targets and progress).
- Works in South African rand (ZAR). Amounts are kept as whole cents so totals are exact. Type `250`, `1 234,50` or `R1,234.50`.
- Made for irregular income: nothing assumes a salary, and the breathing-room line shows how many months your savings would cover at your recent spending.
- **XP for the habit, not the spending:** logging money on 3 or more days in a week earns 20 XP once (editable in Progress → Rules). Removing entries so fewer than 3 days remain takes it back.
- Dashboard: new **Money this month** widget; the AI assistant prompt now includes your month's money summary.
- Database upgrade (version 5): adds `transactions`, `budgets` and `savingsgoals` stores. Existing data is untouched.
- Fixed: progress bars drawn on inline elements did not show their fill (affected the sidebar level bar and Dashboard life bars).
- New files: `css/finance.css`, `js/core/money.js`, five files in `js/modules/finance/`, `docs/FINANCE.md`.

## 0.6.0 - Console interface
- **New layout for the whole app, inspired by your mockup.** Sidebar with logo, line icons, a level card (level, rank, XP bar) and a daily line. A header with greeting, date, live clock, Online/Offline pill and Customise.
- **Dashboard widgets (12):** Your life progress (overall ring plus your busiest life areas), Today's focus, **AI assistant**, Upcoming tasks (with quick add), Quick stats, Level and XP, Daily line, Habit tracker (tap a circle to tick), System controls (Theme, Style, Layout, Backup, Settings), Goals, Pledges, XP this week. All can be hidden or reordered in Customise.
- **AI assistant card:** pick Plan my day, Review progress, Break down a goal or Get advice (or type a question). It builds a prompt from your tasks, habits, goals and level, copies it, and you paste it into Claude. Nothing is sent anywhere by the app.
- **HUD style upgraded:** glowing planet horizon, framed sidebar, mono readouts, glowing rings and icons. Glass and Classic still work and use the same layout.
- New setting: **Your name** (Settings → About you), used in the greeting and in AI prompts.
- No streak counter (by design: Habits uses weekly consistency). Quick stats shows habits and tasks done today instead.
- Removed the old Quick add and Status widgets (their jobs moved to Upcoming tasks and System controls / the header).
- New files: `js/ui/icons.js`, `js/modules/dashboard/prompts.js`. Changed: `index.html`, `js/ui/nav.js`, `js/main.js`, the Dashboard module, Settings, `css/dashboard.css`, `css/layout.css`, `css/hud.css`.

## 0.5.2 - HUD style
- New third look, **HUD**: a Jarvis-style heads-up display with a near-black backdrop, grid and rings, thin glowing outlines, corner brackets, technical labels, angular buttons and a slowly turning ring around the level dial. Choose it in Settings → Appearance → Style (Glass and Classic remain).
- New **Cyan** accent colour, which suits HUD best.
- New file: `css/hud.css`. Changed: `index.html`, `service-worker.js`, `js/core/config.js`, `settings.js`, `theme.js`, `css/themes.css`, `js/modules/settings/index.js`.

## 0.5.1 - Clearer glass
- Glass panels are now much more transparent, with brighter edges and a glossy inner highlight.
- Richer backdrop (coloured glows and a faint grid) so the glass has something to blur and bend.
- On Chrome and Edge the glass also **bends** what is behind it (an SVG refraction effect). Safari cannot do this yet, so on iPad you get the blur and shine without the bending.
- Only `css/glass.css`, `index.html`, `js/core/theme.js` and the version numbers changed.

## 0.5.0 - Dashboard and the Glass style
- **New Dashboard.** Greeting, date, a "start with" line that follows what needs you most (pledge decision, top task, next habit), and seven widgets: **Level and XP** (a compass dial that lights up as you progress), **Today** (tasks and habits you can tick), **Goals** (progress rings), **Pledges**, **XP this week** (7-day chart), **Quick add and shortcuts**, **Status** (online, last backup, version).
- **Customise:** hide, show and reorder widgets. Saved on the device. A widget disappears by itself when its module is switched off.
- **Glass style (new default):** frosted, translucent panels over a deep-water backdrop tinted by your accent colour, with a soft glow on buttons and progress bars. Works in dark and light. **Settings → Appearance → Style** switches back to **Classic** (the flat look from earlier versions) at any time.
- Ticking on the Dashboard behaves exactly like ticking in Habits or Tasks (same XP, same toasts) because the Dashboard sends requests and the owning module does the saving.
- Shared level, pledge and goal-progress calculations moved to `js/core/insights.js`; Progress and Goals use it unchanged.
- No database change; your data is untouched. New settings: `appearance.style`, `dashboard.hidden`, `dashboard.order`.
- New files: `css/dashboard.css`, `css/glass.css`, `js/core/insights.js`, `js/modules/goals/task-actions.js`, three Dashboard files, `docs/DASHBOARD.md`.

## 0.4.0 - Progress: XP, levels, pledges
- New Progress module. Every habit tick, task, milestone and goal earns XP. XP is a history of gains and losses; your level is worked out from the total, so it can rise and fall.
- Ten ranks: Amateur, Beginner, Apprentice, Intermediate, Skilled, Expert, Veteran, Elite, Master, Legend.
- Tasks now have a **size** (Small, Medium, Big) that sets their XP. Daily limits stop point farming. Un-ticking takes the XP back, so ticking again cannot earn it twice.
- **Pledges:** promise something with a stake of 25, 50, 100 or 200 XP. Keep it and win the stake again; miss it and lose it. Penalties apply only when you confirm. Guardrails: 3 active pledges, a weekly loss cap, a "Life happened" token each month, a free 10-minute cancel, and a master switch.
- 15 achievements, a full XP history, and a Rules tab to change every number.
- Progress starts from zero: only activity from now on earns XP.
- Database upgrade (version 4): adds `xp`, `pledges` and `achievements` stores. Existing data is untouched.
- Goals now announces `milestone:reached`, `milestone:unreached` and `goal:reopened`; event details now include names and task size.
- Shared tab and form-dialog styles moved to `components.css` so modules do not depend on each other's CSS.
- New files: `css/progress.css`, six files in `js/modules/progression/`, `docs/PROGRESS.md`.

## 0.3.0 - Goals & Tasks
- New Goals module with two tabs. **Tasks:** quick add, Today / Upcoming / All / Done views, due dates, high priority, optional link to a goal and milestone. **Goals:** goals tagged with a life area and optional target date, each with milestones, and tasks inside milestones.
- Goal progress counts steps (milestones and loose tasks). A milestone with tasks completes when its tasks are done; one without tasks is ticked by hand.
- Overdue tasks show as "From earlier", not as a failure.
- Database upgrade (version 3): adds `goals`, `milestones` and `tasks` stores. Existing data is untouched.
- Events for the future Progress module: `task:completed`, `task:uncompleted`, `goal:achieved`.
- New shared pop-up form helper `js/ui/form-dialog.js` for later modules.
- Fixed: the Add habit pop-up showed a stray word "null" beside its buttons (0.2.0 bug).
- New files: `css/goals.css`, `js/ui/form-dialog.js`, six files in `js/modules/goals/`, `docs/GOALS.md`.

## 0.2.0 - Habits
- New Habits module: add, edit and delete habits; tick today and the last 7 days; Today view grouped by Morning, Afternoon, Evening and Anytime; Week view with this week and the last 4 weeks.
- Weekly consistency instead of daily streaks: every habit has a weekly target (every day, chosen weekdays, or a number of times a week). Missing a day never breaks anything.
- First database upgrade (version 2): adds the `habits` and `checkins` stores. Existing settings and data are untouched.
- Habits announce `habit:completed` and `habit:uncompleted` events for the future Progress module.
- New files: `css/habits.css`, five files in `js/modules/habits/`, `docs/HABITS.md`. Added to the offline file list.

## 0.1.0 - Foundation complete (stage 8)
- Phase 1 finished: architecture, storage, themes, backup and offline are all in place and tested.
- Rewrote `docs/ARCHITECTURE.md` to match the finished app (folders, start-up sequence, module contract, events, data).
- Added `docs/TESTING.md` (testing checklist) and `docs/ROADMAP.md` (status, Phase 2 plan, known limitations).
- Updated the README. Version raised to 0.1.0 in `config.js` and `service-worker.js`.

## 0.0.7 - Foundation, stage 7: PWA and offline
- Added the web app manifest and app icons, so Daymark can be installed to the Home Screen or desktop.
- Added the service worker (`service-worker.js`): saves every app file on the device so the app opens without internet. Installs all or nothing and never touches saved data.
- Added update handling: a "new version is ready" banner with Update now / Later. Updates never apply without the user's choice.
- Added an online/offline bar, an offline fallback page (`offline.html`) and a "ready to work offline" message.
- Added the App and offline card in Settings (offline status, files saved, versions, install help, check for updates, version-mismatch and missing-file warnings).
- Added `docs/PWA_AND_OFFLINE.md` and updated the README.

## 0.0.6 - Foundation, stage 6: backup and restore
- JSON backup download and validated, all-or-nothing restore with Undo, plus backup reminders.

## 0.0.5 - Foundation, stage 5: appearance settings
- Theme engine: theme, accent colour (presets and custom), text size, font style, card style and spacing, applied live and saved.

## 0.0.4 - Foundation, stage 4: data storage
- IndexedDB layer, safe upgrade system and saved, validated settings.

## 0.0.3 - Foundation, stage 3: core JavaScript
- Configuration, event bus, module registry, router, navigation and all eight module screens.

## 0.0.2 - Foundation, stage 2: CSS foundation
- Design tokens, dark and light themes, six accent presets, base styles, responsive layout and reusable components.

## 0.0.1 - Foundation, stage 1
- Project skeleton, README, CHANGELOG, .gitignore and a first index.html.

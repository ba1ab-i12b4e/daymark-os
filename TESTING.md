# Testing checklist

Use this after every release. Tick each line on every device you care about: **PC browser**, **iPad Safari tab**, **iPad Home Screen app**, **iPhone**.

Tip: do the quick check (first section) after every upload. Do the full list before calling a version finished.

## 1. Quick check (2 minutes)
- [ ] Site opens and shows the Dashboard (hard refresh first: Ctrl + F5)
- [ ] Settings → App and offline shows the new version number and "Ready"
- [ ] Click through every menu item: each screen opens, none shows an error
- [ ] Nothing red in Settings → Storage

## 2. Navigation and layout
- [ ] Wide screen (PC, iPad landscape): sidebar on the left
- [ ] Narrow screen (phone, iPad portrait under 900px): tab bar at the bottom, scrolls sideways if needed
- [ ] Browser Back and Forward buttons move between screens
- [ ] A made-up address (`#/nothing`) returns to the Dashboard
- [ ] Rotating the iPad keeps everything usable, nothing hidden under the notch or home bar
- [ ] Buttons are easy to tap with a finger

## 3. Modules
- [ ] Settings → Modules: switch Habits off, it leaves the menu
- [ ] Reload the page: it is still off. Switch it on again
- [ ] Dashboard and Settings show "Always on" and cannot be switched off
- [ ] While Habits is off, opening `#/habits` goes to the Dashboard

## 4. Appearance
- [ ] Dark and Light both apply instantly
- [ ] Each of the six accent colours works, and the custom colour picker works
- [ ] Text size: all four sizes, text stays readable and nothing overlaps
- [ ] Font style, card style and spacing each change the look
- [ ] Reload and close/reopen the browser: all choices are remembered
- [ ] Reset appearance returns to the defaults
- [ ] Light theme: the page does not flash dark when loading

## 5. Backup and restore
- [ ] Download backup creates `daymark-backup-DATE.json`; opening it in Notepad shows readable text
- [ ] Change a setting, then restore the backup: the earlier value returns
- [ ] Undo last restore brings the change back
- [ ] Restoring a wrong file (photo, text file) shows an error and changes nothing
- [ ] The backup reminder banner appears after the chosen number of days, and "Back up now" makes it disappear
- [ ] A backup made on one device restores correctly on another

## 6. Offline and installing
- [ ] First online visit: "Daymark is ready to work offline" appears
- [ ] Settings → App and offline: Offline use "Ready", all files saved (for example 119 of 119)
- [ ] Airplane mode on, app fully closed and reopened: it opens and everything works
- [ ] "You are offline" bar shows while offline and disappears when back online
- [ ] Data saved before going offline is still there offline
- [ ] Installed to the Home Screen (iPad: Share → Add to Home Screen) and opens full screen from its icon
- [ ] Uploading a new version shows "A new version of Daymark is ready"; Update now switches over; data is unchanged
- [ ] Later hides the banner; Check for updates finds the new version again

## 7. Data safety (do this before releasing anything that changes storage)
- [ ] Make a backup of real data first
- [ ] After the update, all existing data is still there
- [ ] Storage card says "Working", and the database version is what you expect
- [ ] If a new database version was added: old data opens, and the new feature works

## 7b. Habits (added in 0.2.0)
- [ ] Habits screen shows "Start with one small habit" when empty
- [ ] Add habit: a name, a time of day and "Every day" saves and appears under the right heading
- [ ] An empty name shows a friendly message and does not save
- [ ] Tick the big circle: it fills and "Today: 1 of N done" updates. Tap again: it un-ticks
- [ ] Tick yesterday in the 8-day strip: that day fills; this week's count goes up
- [ ] Chosen days (for example Mon, Wed, Fri): on other days the habit is under "Not scheduled today" but can still be ticked
- [ ] "3 times a week": ticking any 3 days makes the bar full
- [ ] Edit changes the name and keeps all ticks. Delete asks twice and removes the habit and its ticks
- [ ] Week tab: "This week" and earlier weeks show as bars, with no red or "missed" wording
- [ ] Close the browser and reopen: habits and ticks are still there. Works in airplane mode
- [ ] Make a backup, delete a habit, restore: the habit and its ticks return

## 7c. Goals & Tasks (added in 0.3.0)
- [ ] Goals appears in the menu. Tasks tab, Today view: type a task in the box and press Add. It appears under "Today"
- [ ] Tap the circle: the task is done and moves to the Done view. Tap again in Done: it comes back
- [ ] New task with a future date appears under Upcoming, not Today. A high-priority task with no date appears under "Important" on Today
- [ ] A task dated in the past shows under "From earlier" with no alarming wording
- [ ] Edit a task (title, date, priority, goal). Delete asks twice
- [ ] Goals tab: add a goal with an area and target date. It opens its detail screen
- [ ] Add two milestones. Tick a milestone that has no tasks: progress goes up
- [ ] Add a task inside a milestone, then complete it: the milestone completes by itself and progress updates
- [ ] "Other tasks for this goal" holds tasks without a milestone and they count as steps
- [ ] Mark as achieved moves the goal under "Achieved". Reopen puts it back
- [ ] Delete a goal: its milestones go, its tasks stay in the Tasks tab
- [ ] Close and reopen the browser, and use airplane mode: everything is still there
- [ ] Backup then restore brings back goals, milestones and tasks

## 7u. Spoken replies and Teach Daymark (added in 0.20.0)
- [ ] Settings now has a **Voice** tab (between Appearance and Backup and restore) with three cards: Voice commands, Spoken replies, Teach Daymark. Appearance no longer has the voice card
- [ ] Spoken replies: "Hear a sample" speaks. Pick a voice and a speed and hear the difference. Switch "Daymark speaks back" off: replies are silent
- [ ] Tap the mic and say "open career": Daymark says "Opening Career" out loud. Say "what's on today": it reads your tasks and habits
- [ ] Say "could you please open finance for me": it opens Finance
- [ ] Say something it does not know ("banana split"): it says it did not understand and offers to teach. Say "open finnance" (a slip): it offers "open Finance", and "yes" runs it
- [ ] Say "teach": Settings opens on the Voice tab with your words already in the phrase box
- [ ] Choose "Hide all cards", press Save. The phrase appears in the list. Say it (also with "please"): all cards hide
- [ ] Teach "remind me to {anything}" with "Add a task" and an empty title. Say "remind me to phone Joel": a task "Phone Joel" appears
- [ ] Teach a two-step phrase (Show all cards, then Open Habits) and press Test it
- [ ] Save with an empty phrase, a repeated phrase or an unfinished step: it explains what to fix. Delete removes a phrase
- [ ] Keep listening mode: Daymark does not react to its own spoken reply
- [ ] On iPad: spoken replies work after you have tapped the mic. If your iPad is on silent, turn the side switch / volume up

## 7t. Sync between devices (added in 0.19.0)
Use two devices (for example PC and iPad). Make a Task on each first.
- [ ] Settings → Backup and restore shows "Sync between devices" at the top, with a device name filled in (PC, iPad or iPhone). Rename it and reopen: the name stays
- [ ] On device A press "Save sync file": a file named daymark-sync-<name>-<date>.json downloads. Put it in OneDrive
- [ ] On device B press "Merge from a sync file…" and choose it: a summary lists what is new per area. Press Merge: the page reloads and device A's task is there. Device B's own task is still there
- [ ] Do it the other way round (B saves, A merges): both devices now show both tasks
- [ ] Change the same task's title on both devices, then merge: the one changed last wins and nothing is duplicated
- [ ] Delete a task on A, save and merge on B: it disappears on B. Merge a file with no changes: it says "Already in sync"
- [ ] Merge a wrong file (a photo, or a normal backup of different data): it explains the problem and changes nothing
- [ ] After a merge, Backup and restore → "Undo last restore" puts the previous data back
- [ ] Theme, accent and card layout on each device are unchanged by a merge

## 7s. Money check-in and motion (added in 0.18.0)
- [ ] Assistant shows four prompts. Tap Money check-in: the preview lists this month's money in, out, set aside, categories and savings goals
- [ ] Untick "Include exact amounts": the preview now shows only percentages
- [ ] With Hide amounts on (Settings), the preview is hidden until you tap Show preview
- [ ] With Finance switched off, Money check-in is greyed out
- [ ] Tap a menu item: the new screen fades in and drifts up slightly. Switch a tab: same
- [ ] Open an Add form: it eases open. Tap a button: it dips slightly under your finger
- [ ] Tick a task on the Dashboard: nothing re-animates by itself
- [ ] Settings → Appearance → Animations → Reduced: all of the above stops

## 7r. Voice commands (added in 0.17.0)
Use Safari (iPad) or Chrome/Edge (PC). Allow the microphone when asked.
- [ ] A round mic button sits above Edit layout. Settings, Appearance, Voice commands can hide it
- [ ] Tap it: it pulses and says Listening. Say "open career": Career opens
- [ ] On the Dashboard say "hide quick stats": the card is sucked away. Say "show quick stats": it pops back
- [ ] "Hide everything", then "bring everything back"
- [ ] "Hide the menu", then "show the menu"
- [ ] "Add task: call the agent": it appears in Goals & Tasks
- [ ] "Tick" and one of your habit names: the habit is ticked
- [ ] Say nonsense: the message says it did not understand
- [ ] Settings → Listening → Keep listening: tap the mic once. Talk normally: nothing happens. Say "Daymark open finance": Finance opens. Say "Daymark stop listening"
- [ ] A browser with no speech support shows a friendly message instead of the mic working

## 7q. Hidden cards and the menu button (added in 0.16.0)
- [ ] Free-form on: tap the dash on a card. It spins into the bottom-left and disappears, no icon left
- [ ] Edit layout bar shows "Bring back hidden cards (1)". Tap it: the card pops back where it was
- [ ] Settings → Appearance → Hidden cards → Icons in a dock: hidden cards now appear as icons; tap one to bring it back
- [ ] The round menu button at the top of the sidebar matches the theme; tap it and the menu hides; tap the button at bottom-left to show it again
- [ ] On a phone-size window the button sits just above the tab bar and also works
- [ ] Cards can be dropped anywhere, even on top of each other

## 7p. Free-form on every screen (added in 0.15.0)
- [ ] On Finance, Career, Projects, Progress and Assistant: Edit layout shows a Free-form button
- [ ] Tap it: nothing jumps, cards stay where they were
- [ ] Drag a card by its grip over another one; the card you touched comes to the front
- [ ] Drag the corner: the card resizes and keeps its shape
- [ ] Tap the dash: the card becomes an icon in the dock; tap the icon to bring it back
- [ ] Press Done, close and reopen the app: positions are kept
- [ ] Reset page returns that screen to normal; other screens keep theirs
- [ ] Switch tabs on Finance and come back: the cards are where you left them

## 7o. Assistant (added in 0.14.0)
- [ ] Assistant shows three prompts and two tabs: Prompts, Saved replies
- [ ] Tap Weekly review: a preview of the prompt appears. Tap again to close it
- [ ] Plan my day or week: switch between Today and This week and the preview changes
- [ ] Job search and interview help: switch the focus; untick real names and company names become "Company 1"
- [ ] Settings, About you: set sharing to "nothing"; your name disappears from the preview
- [ ] Copy prompt, then paste it somewhere (Notes): the text matches the preview
- [ ] Save Claude's reply: paste a short list ("- Call agent"), save; it appears under Saved replies
- [ ] Make tasks: the lines are listed; add them and see them in Goals & Tasks
- [ ] Hide names hides saved reply titles and bodies
- [ ] Backup, then restore: saved replies come back
- [ ] Switch Career off: the Job search prompt is greyed out

## 7n. Projects (added in 0.13.0)
- [ ] Projects opens with tabs Active, Ideas, Paused, Finished and a count on each
- [ ] New project: add one with only a name; add another as an Idea with a category and deadline (it appears under Ideas)
- [ ] Open a project: add two milestones. Add a task to one milestone and a loose task ("Other tasks")
- [ ] Tick the task: the milestone completes by itself and the bar moves. Tick the loose task and the other milestone by hand: "All steps done" appears
- [ ] Mark as finished: XP is added (look in Progress); Reopen project takes it back
- [ ] The project task also shows on Goals & Tasks → Today if it is due today
- [ ] Hide names masks the project name, category and notes; Show names restores
- [ ] Dashboard shows a Projects widget; switch Projects off in Settings → Modules and the widget disappears
- [ ] Delete a project that has tasks: the tasks are kept in Goals & Tasks, without the project
- [ ] Backup, then restore: projects, milestones and tasks come back

## 7m. Free-form cards and hiding the menu (added in 0.12.0)
- [ ] Dashboard, Edit layout, Free-form: cards stay where they were, now with grip, dash and corner buttons
- [ ] Drag a card by the grip onto another: they overlap and the card you moved is in front. Drag the other one: it comes to the front
- [ ] Drag a corner: the card gets bigger or smaller but keeps its shape (on a PC hold Shift to change the shape)
- [ ] Tap the dash on two cards: they disappear and two icons appear in the dock. Tap an icon: that card returns. "Open all" returns the rest
- [ ] Tap Done, reload the app: positions, sizes and minimised cards are all still there
- [ ] Turn the menu off with the arrow on the menu: the content widens and the cards scale; the round menu button (bottom-left) brings it back. Reload: it stays as you left it
- [ ] Edit layout, Reset page: the Dashboard returns to the standard grid
- [ ] On a phone the Dashboard stacks as before (no sideways scrolling) and the menu can still be hidden
- [ ] Settings, Backup: download a backup and restore it: your free-form layout comes back

## 7l. Career (added in 0.11.0)
- [ ] Career opens with five tabs: Applications, Contacts, Certificates, Documents, Interview prep
- [ ] New application: add one with only a company name. Add one with a role, stage, follow-up date and link. An empty company shows a friendly message
- [ ] Use the stage selector on a card: it jumps to the new stage group. Applied date is filled in when you leave Wishlist
- [ ] Add a contact with a "get in touch again" date for tomorrow: it appears in **Coming up** on Applications and Contacts
- [ ] Certificates: tap "Add suggested superyacht items" (once only), set an expiry within 90 days on one: it shows "Expires in N days" and appears in Coming up
- [ ] Documents: add a CV note; Interview prep: add the common questions, tick one (the count changes) and copy the mock interview prompt (paste it somewhere to check)
- [ ] Hide names masks companies, contacts and document names; Show names restores
- [ ] Dashboard shows a Career widget; switch Career off in Settings → Modules and the widget disappears
- [ ] Backup, then restore: your Career data comes back. Settings → Storage lists the five new stores
- [ ] Delete a contact that is linked to an application: the application stays

## 7k. Settings sub-categories (added in 0.10.0)
- [ ] Settings shows six tabs: About you, Appearance, Backup and restore, App and offline, Storage, Modules
- [ ] About you: fill in your name, birthday (age appears), work situation, sleep goal. Reload: still there
- [ ] Add a detail: pick a group, tap an idea chip (for example Passport expiry), enter a date: it is listed with a countdown. Edit and delete work
- [ ] Sharing with AI: switch between Nothing, Name only and Selected details and watch the preview change. Copy a prompt from the Dashboard assistant: it includes "About me" only for the shared details
- [ ] Appearance: corners, reduced animations, minimal effects, am/pm clock and icons-only menu all take effect at once; "Reset appearance" undoes them
- [ ] Backup and restore: Download selected (untick some areas), and a Finance CSV opens in a spreadsheet
- [ ] App and offline: Copy diagnostics works; Refresh the offline copy reloads and the file count is full again
- [ ] Storage: counts are listed; Erase with a wrong word does nothing; with ERASE only the ticked area is emptied
- [ ] Modules: move Habits up in the menu order; choose "Open on" Habits and reopen the app; Reset order

## 7j. Hide and resize (added in 0.9.0)
- [ ] Edit layout: each card shows an eye (top), a grip (top right) and a corner arrow (bottom right)
- [ ] Tap the eye: the card fades to a ghost labelled Hidden. Tap Done: it disappears. Reopen the app: still hidden
- [ ] Edit layout again: tap the eye on the ghost to bring it back
- [ ] Drag a card's corner: it gets narrower or wider and taller or shorter. The undo arrow appears; tapping it restores the normal size
- [ ] Reset page brings back every hidden card and normal sizes
- [ ] A screen you never edited looks the same as before

## 7i. Edit layout (added in 0.8.0)
- [ ] Every screen has an Edit layout button (bottom right; above the tab bar on a phone)
- [ ] Tap it: cards wiggle and show a round grip; the bar says "Drag the grips to move cards"
- [ ] Drag a grip with your finger: the card follows you and the others slide aside. Near the screen edge it scrolls
- [ ] Press Done, close the app, reopen it: the new order is still there
- [ ] Edit layout again on the same screen, Reset page: default order returns
- [ ] Dashboard: moving a card also changes the order in Customise
- [ ] Buttons inside cards do nothing while editing; they work again after Done

## 7h. Financial goals and privacy (0.7.1, joined in 0.7.2)
- [ ] Overview: a track with marks 1y, 3y, 5y; each goal row says where it carries on from (3 years: "Carries on from R 100 000 to R 500 000")
- [ ] Editing a goal lower than the one before is refused with a message
- [ ] Hide on the goals card collapses it; Show goals brings it back
- [ ] Hide amounts: every rand figure becomes R •••• in Finance and on the Dashboard; Show amounts restores them; still hidden after closing and reopening the app
- [ ] Finance → Overview shows Financial goals: 1 year R 100 000, 3 years R 500 000, 5 years R 1 000 000, 10 years "To be decided"
- [ ] Set money aside on the Savings tab: the progress bars on the goals card move
- [ ] Edit goals: set the 10 year amount, save; it shows. Clear it: back to "To be decided". Typing letters shows a message
- [ ] After a backup and restore the targets are still there

## 7g. Finance (added in 0.7.0)
- [ ] Finance opens with "Start with one entry". Add Entry: type 85,50, pick a category: it shows as R 85,50
- [ ] Money in, Money out and Left this month add up (left = in − out − set aside)
- [ ] Entries tab: tap an entry to edit it; Delete asks you to confirm
- [ ] Savings tab: New savings goal with a target; "Set money aside" moves progress (percentage and amount to go)
- [ ] Budget tab: type an amount for Food; spend more than it: the message says "over" calmly (no red alarms)
- [ ] Add a category and remove it: past entries keep their name
- [ ] Use ‹ › to move between months; "This month" jumps back
- [ ] Log entries on three different days in the same week: a "+20 XP" message appears once
- [ ] Dashboard shows "Money this month"; switching Finance off in Settings hides it
- [ ] Airplane mode: you can still add entries; a backup file contains them

## 7f. Console interface (added in 0.6.0)
- [ ] Sidebar shows the logo, line icons, your level card and a daily line (wide screens)
- [ ] Settings → About you: type your name; the Dashboard greets you by name
- [ ] Header shows date, a clock and Online (turn on airplane mode: it says Offline)
- [ ] AI assistant: tap "Plan my day". A box appears with a prompt that lists your tasks, habits and goals, and "Prompt copied" shows. Paste it into Claude to check it
- [ ] Habit tracker: tap a habit circle to tick it, tap again to undo
- [ ] Upcoming tasks: tick one; add one with the field underneath
- [ ] System controls: Theme, Style and Layout buttons work; Backup downloads a file
- [ ] Life progress fills in after you add a goal with a life area
- [ ] Try all three styles; HUD with the Cyan accent is closest to the mockup

## 7e. Dashboard and Glass style (added in 0.5.0)
- [ ] Dashboard shows a greeting, today's date, a "start with" line and a short daily line
- [ ] Level dial shows your level, rank, XP today, XP this week and XP to the next level
- [ ] Tick a task and a habit in "Today": each earns XP just as in its own screen. Tapping a ticked habit undoes it
- [ ] Quick add: type a task, press Add task, it appears in Today
- [ ] Goals shows a ring for each active goal; Pledges shows active pledges and a "Needs you" note when one is due
- [ ] XP this week draws seven bars, today's brightest
- [ ] Customise: hide a widget, move one up or down, reload: the layout stays. Reset layout restores it
- [ ] Switch Progress off in Settings: the Level, Pledges and XP widgets disappear. Switch it on: they return
- [ ] Settings → Appearance → Style: Classic gives flat panels, Glass gives frosted ones; it stays after closing the app
- [ ] Style → HUD with the Cyan accent: grid backdrop, corner brackets, mono labels, glowing buttons; every screen stays readable
- [ ] Glass looks right in dark and light and with a custom accent colour
- [ ] Offline (airplane mode): the Dashboard opens and shows "Offline"
- [ ] On the iPad and on a phone nothing scrolls sideways

## 7d. Progress (added in 0.4.0)
- [ ] Progress opens on Overview: Level 1, rank Amateur, 0 XP, "Your journey starts now"
- [ ] Tick a habit: a "+10 XP" message appears and Today shows +10. Un-tick it: the XP is removed. Tick again: +10 once only
- [ ] Complete a Small, a Medium and a Big task: +10, +25, +60. The task form has a Size field
- [ ] Reach a milestone and achieve a goal: +100 and +300. Reopening the goal takes its XP back
- [ ] History tab lists each change with its reason
- [ ] Reaching 140 XP shows "Level up!" and the rank Beginner
- [ ] Achievements tab: "First steps" unlocks with the first XP
- [ ] Pledges: make a manual pledge. Cancel works for 10 minutes. "I kept it" adds the stake
- [ ] A "tasks" pledge counts tasks you finish and offers "Claim the win" when reached
- [ ] After a deadline: "I missed it" asks to confirm and shows the exact XP lost. "Life happened" cancels with no loss (once a month)
- [ ] A level can drop after a loss, and a message says you can climb back
- [ ] Rules tab: change a number, save, see it apply to new XP. Reset to defaults works
- [ ] Switch pledges off in Rules: new pledges are refused
- [ ] Switch Progress off in Settings → Modules: ticking a habit gives no XP. Switch on again and it works
- [ ] Backup then restore brings XP, pledges and achievements back

## 8. Failure behaviour
- [ ] A module that crashes shows its own error message and the rest of the app keeps working
- [ ] In a private/incognito window the app still opens (saving may be unavailable and says so)

## Automated checks already run on this version
These were run on the code (not on your devices) before each upload:
- Core logic: module loading, navigation, enabling/disabling, events, saved settings, validation of bad data
- Storage: saving and reloading, safe upgrade from version 1 to 2, a failed upgrade rolling back with data untouched
- Appearance: every setting applied and restored, custom accent colours, instant theme paint
- Backup: 13 kinds of bad or damaged files refused, all-or-nothing restore, undo, reminder timing
- Real Chromium browser: installing, saving every file, opening with the server switched off, update flow, removal of old versions, a deliberately broken release, version mismatch warning

They do **not** replace testing on your own iPad.

## Reporting a problem
Tell me: which device and browser, which screen, what you did, what you expected, what happened. A screenshot helps. For errors, also open Settings → App and offline and Storage and tell me what they say.

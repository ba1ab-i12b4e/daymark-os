# Voice commands

A round microphone button above **Edit layout**. Tap it and speak. It uses the speech recognition built into your browser (Safari, Chrome, Edge). Free, nothing to install.

## Privacy
The browser (Apple, Google or Microsoft) sends your audio to its own service to turn it into words, so it needs internet. Daymark never records or stores audio, and only reads the text that comes back.

## Modes (Settings, Voice, Voice commands)
- **Tap for each command** (default): tap, speak one command, done.
- **Keep listening**: tap once to start. It keeps listening, but only acts on sentences that start with **"Daymark"**. Say "Daymark stop listening" or tap the mic to end it. Best on a PC. Safari on iPad may stop it now and then; Daymark restarts it.

In the installed Home Screen app on some iPads, speech is not available. Open Daymark in Safari instead.

## What you can say
| Say | What happens |
| --- | --- |
| "Open career" / "Go to the dashboard" / "Take me to progress" | Opens that screen |
| "Hide quick stats" / "Minimise the AI assistant" | Hides that card (turns Free-form on if needed) |
| "Show quick stats" / "Bring back habit tracker" | Brings that card back |
| "Hide everything" / "Bring everything back" | Hides or returns all cards on this screen |
| "Hide the menu" / "Show the tab bar" | Hides or shows the menu |
| "Add task: call the agent" / "Remind me to stretch" | Adds a task in Goals & Tasks |
| "Tick morning walk" / "I did my morning walk" | Ticks that habit for today |
| "Turn on free-form" / "Turn off free-form" | Switches Free-form for this screen |
| "What's on today" / "Read me my plan" | Daymark reads out today's tasks and the habits you still have to do |
| "Stop listening" | Ends listening |

Polite padding is ignored: "Daymark, could you please open finance for me?" works. "Jot down buy milk on my to-do list" and "note down call the agent" also add tasks.

Card names are the headings you can see on the card. Say enough of the name to be unique.

## For changing it
- `js/core/voice-commands.js`: `parseCommand(text, known)` turns a sentence into a command. Add a phrase there. It has no microphone code, so it can be tested alone.
- `js/ui/voice.js`: the microphone, the button and what each command does. It only sends events the rest of the app already listens for: `layout:minimise`, `layout:restore`, `layout:minimise-all`, `layout:restore-all`, `layout:float-on`, `layout:float-off`, `layout:nav-hide`, `layout:nav-show`, `task:add-request`, `habit:toggle-request`.
- Test without a microphone: `events.emit('voice:run', { text: 'open career' })`.

## Daymark talks back (0.20.0)
Settings → Voice → **Spoken replies**. Short confirmations ("Task added: call the agent", "Opening Career") and the "What's on today" read-out are spoken with your device's own voices. Free, offline, nothing is sent anywhere. You can switch it off, pick a voice (English ones are listed) and a speed, and press "Hear a sample". On iPad, Safari lets a page speak only after a tap, and the microphone tap counts. In keep-listening mode Daymark ignores its own voice while it speaks.

## When Daymark does not understand you
It never guesses silently. It says what it heard and offers the closest command it knows: *"I did not catch that. Did you mean 'open Finance'? Say yes. Or say teach to add your own phrase."*
- **"Yes"** runs the suggestion.
- **"Teach"** opens Settings → Voice → Teach Daymark with what you said already filled in.
- **"No"** or silence drops it (the offer lasts 20 seconds). In keep-listening mode you do not need to say "Daymark" for yes, no or teach.

## Teach Daymark (Settings → Voice)
Your own phrases, saved on this device and included in your backups (they are settings, so they are not part of the sync merge).
1. Press **Teach a new phrase**.
2. Type the phrase, or press **Say it**. Use **Insert {anything}** where any words can go.
3. Choose what Daymark does: hide or show all cards, hide or show one card, open a screen, add a task, tick a habit, hide or show the menu, free-form on or off, or read out today. Add up to three steps; they run in order.
4. **Test it**, then **Save**.

Examples: "clear the decks" → hide all cards. "how is my money" → open Finance. "I am done for today" → show all cards, then open Habits. "remind me to {anything}" → add a task (leave the title empty to use what you said in the gap, or type "Phone: {anything}" to wrap it).

How matching works: your phrases are checked first (so you can change what a normal sentence does), then the built-in commands. Politeness words, plurals, "I'm" versus "I am" and one-letter slips are forgiven. Taught phrases are matched on the words, so two phrases that sound almost the same will confuse each other: keep them different.

Limits: up to 40 phrases of up to 80 characters. This is a list you control, not artificial intelligence; Daymark does not learn by itself.

## More for changing it
- `js/core/voice-teach.js`: matching (`matchTaught`, `closest`, `similarity`), the list of actions (`ACTIONS`) and how a step becomes a command (`stepToCommand`). To add an action, add it to `ACTIONS`, `stepToCommand`, and (if it needs new behaviour) the `execCmd` switch in `js/ui/voice.js`.
- `js/ui/speak.js`: speaking. `js/modules/settings/voice-tab.js`: the Voice tab.
- Test hooks: `events.emit('voice:run', { text })`, `events.emit('voice:exec', { steps, gap })`, `events.emit('voice:speak', { text })`.

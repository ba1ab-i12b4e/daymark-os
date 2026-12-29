# Voice commands

A round microphone button above **Edit layout**. Tap it and speak. It uses the speech recognition built into your browser (Safari, Chrome, Edge). Free, nothing to install.

## Privacy
The browser (Apple, Google or Microsoft) sends your audio to its own service to turn it into words, so it needs internet. Daymark never records or stores audio, and only reads the text that comes back.

## Modes (Settings, Appearance, Voice commands)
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
| "Stop listening" | Ends listening |

Card names are the headings you can see on the card. Say enough of the name to be unique.

## For changing it
- `js/core/voice-commands.js`: `parseCommand(text, known)` turns a sentence into a command. Add a phrase there. It has no microphone code, so it can be tested alone.
- `js/ui/voice.js`: the microphone, the button and what each command does. It only sends events the rest of the app already listens for: `layout:minimise`, `layout:restore`, `layout:minimise-all`, `layout:restore-all`, `layout:float-on`, `layout:float-off`, `layout:nav-hide`, `layout:nav-show`, `task:add-request`, `habit:toggle-request`.
- Test without a microphone: `events.emit('voice:run', { text: 'open career' })`.

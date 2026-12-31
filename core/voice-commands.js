/* ==========================================================================
   core/voice-commands.js: turns a spoken sentence into a command.
   Pure text in, plain object out. No microphone, no screens, no storage.
   The microphone part lives in js/ui/voice.js.

   parseCommand(text, known) -> { type, ... } | { type: 'unknown' } | null
     known = {
       screens: [{ id, name }],      the screens you can open
       cards:   [{ key, name }],     the cards on this screen
       habits:  [{ id, name }],      today's habits
     }
   Command types:
     task        { title }
     tick        { habit }              habit = { id, name }
     hide-card   { card }     show-card { card }
     hide-all    show-all
     menu        { action: 'hide' | 'show' | 'toggle' }
     freeform    { on: true | false }
     go          { screen }             screen = { id, name }
     stop                              "stop listening"
     today                             "what's on today" (Daymark reads out today's tasks and habits)
   ========================================================================== */

export const WAKE_WORD = 'daymark';

/* Lower case, no punctuation, one space between words, and a few spelling fixes for speech. */
export function normalise(text) {
  return String(text || '').toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\bi'm\b/g, 'i am').replace(/\bi've\b/g, 'i have').replace(/\bi'll\b/g, 'i will').replace(/\bi'd\b/g, 'i would')
    .replace(/\b(what|it|that|here|there)'s\b/g, '$1 is').replace(/\blet's\b/g, 'let us').replace(/\bdon't\b/g, 'do not').replace(/\bcan't\b/g, 'cannot')
    .replace(/day[\s-]?mark(?:s)?\b/g, WAKE_WORD)
    .replace(/free[\s-]?form/g, 'freeform')
    .replace(/to[\s-]do\b/g, 'todo')
    .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/* Takes the wake word off the front. Returns null when `needWake` is true and it was not said. */
export function stripWake(text, needWake) {
  const n = normalise(text);
  const m = n.match(/^(?:hey |ok |okay )?daymark\b[\s,]*(.*)$/);
  if (m) return m[1].trim();
  return needWake ? null : n;
}

/* Polite padding in front of or behind a command: "could you please open career" -> "open career". */
export function soften(t) {
  let out = t;
  for (let i = 0; i < 4; i += 1) {
    const next = out.replace(/^(?:can you|could you|would you|will you|would you mind|please|kindly|i want you to|i would like you to|i d like you to|i want to|i would like to|i d like to|i need to|go ahead and|just|ok|okay|so|and)\s+/, '');
    if (next === out) break;
    out = next;
  }
  return out.replace(/\s+(?:please|thanks|thank you|for me|now)$/, '').trim();
}

const STOP = new Set(['a', 'an', 'the', 'my', 'me', 'please', 'card', 'cards', 'widget', 'tile', 'section', 'screen', 'page', 'tab']);
const words = (s) => normalise(s).split(' ').filter((w) => w && !STOP.has(w));

/* Best matching name for what was said. Every spoken word must be in the name (or the other way round). */
export function bestMatch(spoken, items, nameOf) {
  const q = words(spoken); if (!q.length) return null;
  let best = null; let bestScore = 0;
  for (const it of items) {
    const n = words(nameOf(it)); if (!n.length) continue;
    const allQ = q.every((w) => n.some((x) => x === w || x.startsWith(w) || w.startsWith(x)));
    const allN = n.every((w) => q.some((x) => x === w || x.startsWith(w) || w.startsWith(x)));
    if (!allQ && !allN) continue;
    const score = (allQ && allN ? 3 : 2) - Math.abs(n.length - q.length) * 0.1;
    if (score > bestScore) { best = it; bestScore = score; }
  }
  return best;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const MENU_WORDS = /^(?:the )?(?:menu|tab bar|tabs|sidebar|side bar|navigation|nav bar|navigation bar)$/;

export function parseCommand(text, known = {}, { needWake = false } = {}) {
  const stripped = stripWake(text, needWake);
  if (stripped === null) return null;        // always-listening mode: ignore anything without the wake word
  const t = soften(stripped);
  if (!t) return { type: 'unknown', heard: '' };
  const screens = known.screens || []; const cards = known.cards || []; const habits = known.habits || [];

  if (/^(stop|stop listening|cancel|never mind|nevermind|go to sleep)$/.test(t)) return { type: 'stop' };

  if (/^(?:what s|what is|whats) (?:on|up)(?: for)? today$/.test(t) || /^what do i have (?:on |for )?today$/.test(t)
    || /^(?:read|tell|give) me (?:my |the )?(?:plan|day|today|briefing|agenda|schedule)(?: for today)?$/.test(t)
    || /^(?:brief me|daily briefing|today s plan|my plan|my day|what should i (?:do|work on)(?: today| next)?)$/.test(t)) return { type: 'today' };

  let m = t.match(/^(?:add|create|make|new)(?: a| an)? (?:new )?(?:task|todo)(?: to| for)?[\s:,]*(.+)$/)
    || t.match(/^remind me to (.+)$/)
    || t.match(/^(?:note down|jot down|write down) (.+?)(?: (?:on|to|onto) (?:my )?(?:to ?do|todo|task|tasks)(?: list)?)?$/);
  if (m) {
    // keep the capital letters the speech service gave us (names, "CV"): read the title from the original text
    const rm = String(text).match(/(?:note|jot|write) down\s+(.+?)(?:\s+(?:on|to|onto)\s+(?:my\s+)?(?:to[\s-]?do|task|tasks)(?:\s+list)?)?[.!?]*$/i)
      || String(text).match(/(?:task|to[\s-]?do)\b(?:\s+(?:to|for|that))?[\s:,.\-]*(.+)$/i) || String(text).match(/remind me to\s+(.+)$/i);
    const title = (rm ? rm[1] : m[1]).trim().replace(/[.!?]+$/, '');
    return title ? { type: 'task', title: cap(title) } : { type: 'unknown', heard: t };
  }

  m = t.match(/^(?:tick|tick off|check|check off|complete|finish|mark)(?: off)?(?: my| the)?(?: habit)? (.+?)(?: as done| done)?$/)
    || t.match(/^(?:i did|i have done|i finished|i've done) (.+)$/);
  if (m) {
    const habit = bestMatch(m[1], habits, (h) => h.name);
    return habit ? { type: 'tick', habit } : { type: 'unknown', heard: t, why: `I could not find a habit called "${m[1]}".` };
  }

  if (/^(?:turn |switch )?(on|off) freeform(?: mode)?$/.test(t) || /^(?:turn |switch )?freeform (on|off)$/.test(t)) {
    return { type: 'freeform', on: /\bon\b/.test(t) };
  }
  if (/^(?:enable|start|use) freeform/.test(t)) return { type: 'freeform', on: true };
  if (/^(?:disable|stop|end) freeform/.test(t)) return { type: 'freeform', on: false };

  m = t.match(/^(hide|show|bring back|open|close|toggle|put away|bring up)(?: the)? (.+)$/);
  if (m && MENU_WORDS.test(m[2].replace(/^the /, ''))) {
    return { type: 'menu', action: /^(hide|close|put away)$/.test(m[1]) ? 'hide' : (m[1] === 'toggle' ? 'toggle' : 'show') };
  }

  if (/^(?:hide|minimise|minimize|clear|put away|suck away|remove)(?: all| every| everything)(?: the)?(?: cards| widgets)?$/.test(t)) return { type: 'hide-all' };
  if (/^(?:show|bring back|restore|bring up|return|unhide)(?: all| every| everything)(?: the)?(?: cards| widgets| hidden cards)?(?: back)?$/.test(t)
    || /^bring (?:everything|all|them all|it all) back$/.test(t)
    || /^(?:show|bring back|restore) (?:the )?hidden(?: cards| widgets)?$/.test(t)) return { type: 'show-all' };

  m = t.match(/^(?:hide|minimise|minimize|put away|suck away|get rid of|remove|dismiss)(?: the| my)? (.+)$/);
  if (m) {
    const card = bestMatch(m[1], cards, (c) => c.name);
    return card ? { type: 'hide-card', card } : { type: 'unknown', heard: t, why: `I could not find a card called "${m[1]}" on this screen.` };
  }
  m = t.match(/^(?:show|bring back|bring up|restore|unhide|return)(?: the| my)? (.+?)(?: back)?$/);
  if (m) {
    const card = bestMatch(m[1], cards, (c) => c.name);
    if (card) return { type: 'show-card', card };
    const screen = bestMatch(m[1], screens, (s) => s.name);
    if (screen) return { type: 'go', screen };
    return { type: 'unknown', heard: t, why: `I could not find a card called "${m[1]}" on this screen.` };
  }

  m = t.match(/^(?:go to|go|open|take me to|switch to|navigate to|show me|visit)(?: the| my)? (.+)$/);
  if (m) {
    const screen = bestMatch(m[1], screens, (s) => s.name);
    return screen ? { type: 'go', screen } : { type: 'unknown', heard: t, why: `I could not find a screen called "${m[1]}".` };
  }
  const direct = bestMatch(t, screens, (s) => s.name);
  if (direct && words(t).length <= 2) return { type: 'go', screen: direct };

  return { type: 'unknown', heard: t };
}

/* ==========================================================================
   core/voice-teach.js: phrases you teach Daymark, and forgiving matching.
   Pure text and plain objects: no microphone, no screens, no storage.
   (Saving to settings and the Teach screen live elsewhere.)

   A taught phrase:  { id, phrase, steps: [ { type, ...detail } ] }   (1 to 3 steps)
   The phrase may contain {anything}: any words said there are passed on (for a task title).
   ========================================================================== */

import { normalise, stripWake, bestMatch } from './voice-commands.js';

export const GAP = '{anything}';
const GAP_WORD = 'zzgap';
export const MAX_STEPS = 3;

/* The things a taught phrase can do. `detail` says what extra information the step needs. */
export const ACTIONS = [
  { type: 'hide-all',    label: 'Hide all cards' },
  { type: 'show-all',    label: 'Show all cards' },
  { type: 'hide-card',   label: 'Hide one card',      detail: 'card' },
  { type: 'show-card',   label: 'Show one card',      detail: 'card' },
  { type: 'go',          label: 'Open a screen',      detail: 'screen' },
  { type: 'task',        label: 'Add a task',         detail: 'title' },
  { type: 'tick',        label: 'Tick a habit',       detail: 'habit' },
  { type: 'menu-hide',   label: 'Hide the menu' },
  { type: 'menu-show',   label: 'Show the menu' },
  { type: 'freeform-on', label: 'Free-form on' },
  { type: 'freeform-off', label: 'Free-form off' },
  { type: 'today',       label: 'Read me today' },
];
export const ACTION_TYPES = ACTIONS.map((a) => a.type);

/* Hands the Settings screen a phrase to start from (when Daymark says "say teach"). */
export const prefill = { phrase: '' };

/* ---------- Checking what is saved ---------- */

const str = (v, n) => typeof v === 'string' && v.length <= n;
export function validTaught(list) {
  return Array.isArray(list) && list.length <= 40 && list.every((t) => t && str(t.id, 40) && typeof t.phrase === 'string' && t.phrase.trim().length >= 2 && t.phrase.length <= 80
    && Array.isArray(t.steps) && t.steps.length >= 1 && t.steps.length <= MAX_STEPS
    && t.steps.every((s) => s && ACTION_TYPES.includes(s.type) && ['screen', 'name', 'title', 'habit'].every((k) => s[k] === undefined || str(s[k], 80))));
}

/* Why a step is not finished yet, or '' when it is fine. */
export function stepProblem(step) {
  const a = ACTIONS.find((x) => x.type === step.type);
  if (!a) return 'Choose what Daymark should do.';
  if (a.detail === 'screen' && !step.screen) return 'Choose a screen.';
  if (a.detail === 'card' && !String(step.name || '').trim()) return 'Say which card.';
  if (a.detail === 'habit' && !String(step.habit || '').trim()) return 'Say which habit.';
  return '';
}

/* ---------- Forgiving comparison ---------- */

const FILLER = new Set(['please', 'can', 'could', 'would', 'you', 'will', 'just', 'kindly', 'now', 'the', 'a', 'an', 'my', 'me', 'hey', 'ok', 'okay', 'thanks', 'thank']);
const core = (text) => normalise(text).split(' ').filter((w) => w && !FILLER.has(w));

function lev(a, b) {
  const m = []; for (let i = 0; i <= a.length; i += 1) { m[i] = [i]; }
  for (let j = 1; j <= b.length; j += 1) m[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) for (let j = 1; j <= b.length; j += 1) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return m[a.length][b.length];
}
/* Same word, allowing a plural, a one-letter slip, or a word that starts the same. */
export function sameWord(a, b) {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  return a.length >= 5 && b.length >= 5 && lev(a, b) <= 1;
}

/* 0 to 1: how alike two sentences are (1 = the same words, ignoring politeness and small slips). */
export function similarity(a, b) {
  const A = core(a); const B = core(b);
  if (!A.length || !B.length) return 0;
  const used = new Set(); let hits = 0;
  for (const w of A) {
    const i = B.findIndex((x, k) => !used.has(k) && sameWord(w, x));
    if (i >= 0) { used.add(i); hits += 1; }
  }
  return (2 * hits) / (A.length + B.length);
}

/* ---------- Matching a taught phrase ---------- */

const words = (text) => normalise(String(text).replace(/\{anything\}/gi, GAP_WORD)).split(' ').filter((w) => w && !FILLER.has(w));

/* The words said in the gap, in the capital letters the speech service gave us when we can find them. */
function gapText(original, gapWords) {
  const body = gapWords.join(' ');
  if (!body) return '';
  const re = new RegExp(gapWords.map((w) => w.replace(/[^a-z0-9]/g, '')).filter(Boolean).join('[^A-Za-z0-9]+'), 'i');
  const m = String(original).match(re);
  const out = (m ? m[0] : body).trim();
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/* text is what was said (wake word already allowed for by the caller). Returns { item, gap } or null. */
export function matchTaught(text, taught = []) {
  const said = words(stripWake(text, false) ?? text);
  if (!said.length) return null;
  let best = null;
  for (const item of taught) {
    const p = words(item.phrase);
    const g = p.indexOf(GAP_WORD);
    if (g < 0) {
      if (p.length === said.length && p.every((w, i) => sameWord(w, said[i]))) {
        if (!best || p.length > best.len) best = { item, gap: '', len: p.length };
      }
      continue;
    }
    const pre = p.slice(0, g); const post = p.slice(g + 1);
    if (said.length < pre.length + post.length + 1) continue;
    const okPre = pre.every((w, i) => sameWord(w, said[i]));
    const okPost = post.every((w, i) => sameWord(w, said[said.length - post.length + i]));
    if (okPre && okPost) {
      const gap = gapText(text, said.slice(pre.length, said.length - post.length));
      if (!best || pre.length + post.length > best.len) best = { item, gap, len: pre.length + post.length };
    }
  }
  return best ? { item: best.item, gap: best.gap } : null;
}

/* The most alike of several candidate sentences ({ say, ... }), or null when nothing is close. */
export function closest(text, candidates, min = 0.5) {
  let best = null; let score = 0;
  for (const c of candidates) {
    const s = similarity(text, c.say.replace(/\{anything\}/gi, ''));
    if (s > score) { best = c; score = s; }
  }
  return best && score >= min ? { ...best, score } : null;
}

/* ---------- From a taught step to a command the microphone code can run ---------- */

export function stepToCommand(step, known = {}, gap = '') {
  const screens = known.screens || []; const cards = known.cards || []; const habits = known.habits || [];
  switch (step.type) {
    case 'hide-all': return { type: 'hide-all' };
    case 'show-all': return { type: 'show-all' };
    case 'menu-hide': return { type: 'menu', action: 'hide' };
    case 'menu-show': return { type: 'menu', action: 'show' };
    case 'freeform-on': return { type: 'freeform', on: true };
    case 'freeform-off': return { type: 'freeform', on: false };
    case 'today': return { type: 'today' };
    case 'go': {
      const screen = screens.find((s) => s.id === step.screen);
      return screen ? { type: 'go', screen } : { type: 'unknown', why: 'That screen is switched off or no longer exists.' };
    }
    case 'hide-card': case 'show-card': {
      const card = bestMatch(step.name || '', cards, (c) => c.name);
      return card ? { type: step.type, card } : { type: 'unknown', why: `I could not find a card called "${step.name}" on this screen.` };
    }
    case 'tick': {
      const habit = bestMatch(step.habit || '', habits, (h) => h.name);
      return habit ? { type: 'tick', habit } : { type: 'unknown', why: `I could not find a habit called "${step.habit}".` };
    }
    case 'task': {
      const raw = String(step.title || '').trim();
      const title = (raw ? raw.replace(/\{anything\}/gi, gap) : gap).trim();
      return title ? { type: 'task', title: title.charAt(0).toUpperCase() + title.slice(1) } : { type: 'unknown', why: 'What should the task say? Add {anything} to your phrase, or type a task title.' };
    }
    default: return { type: 'unknown' };
  }
}

/* Plain words for a step, for lists and summaries. */
export function describeStep(step, { screens = [] } = {}) {
  const a = ACTIONS.find((x) => x.type === step.type);
  const base = a ? a.label : step.type;
  if (step.type === 'go') { const s = screens.find((x) => x.id === step.screen); return `Open ${s ? s.name : step.screen || '…'}`; }
  if (step.type === 'hide-card') return `Hide “${step.name || '…'}”`;
  if (step.type === 'show-card') return `Show “${step.name || '…'}”`;
  if (step.type === 'tick') return `Tick “${step.habit || '…'}”`;
  if (step.type === 'task') return step.title ? `Add task “${step.title}”` : 'Add a task (from what you said)';
  return base;
}

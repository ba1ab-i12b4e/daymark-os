/* ==========================================================================
   ui/voice.js: the microphone button and voice commands.
   Uses the browser's own speech recognition (Safari, Chrome, Edge). Nothing is
   installed, nothing is paid for, and Daymark never records or stores audio.
   Note: the browser's speech service (Apple or Google) hears what you say.

   Modes (Settings, Appearance, Voice):
     tap     tap the mic, say one command, it stops.
     always  tap the mic once to start; it keeps listening, but only acts on
             sentences that start with "Daymark" (so ordinary talk is ignored).
   What the commands do is decided in core/voice-commands.js. This file only
   listens and then sends the same events the rest of the app already uses.
   ========================================================================== */

import { el, todayISO } from '../core/utils.js';
import { icon } from './icons.js';
import { toast } from './toast.js';
import { parseCommand, normalise } from '../core/voice-commands.js';
import { matchTaught, closest, stepToCommand, prefill, GAP } from '../core/voice-teach.js';
import { habitsForToday, tasksForToday } from '../core/day-insights.js';
import { createSpeaker } from './speak.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

export function mountVoice({ view, settings, events, registry, router, db, recogClass, synth, Utter }) {
  const Recog = recogClass || SR;
  const speaker = createSpeaker({ settings, synth, Utter });
  let rec = null; let listening = false; let wantOn = false; let hideTimer = null; let restarts = 0;
  let pending = null;     // after a command was not understood: { heard, suggestion, until }

  const bubble = el('div', { class: 'voice-bubble', role: 'status', 'aria-live': 'polite', hidden: true });
  const btn = el('button', { type: 'button', class: 'voice-fab', 'aria-label': 'Voice command', 'aria-pressed': 'false', onclick: () => (wantOn ? stop() : start()) },
    icon('mic'));
  document.body.append(bubble, btn);

  const mode = () => (settings.get('voice.listen') === 'always' ? 'always' : 'tap');
  const refreshButton = () => {
    btn.hidden = settings.get('voice.enabled') === false;
    btn.setAttribute('aria-pressed', String(listening));
    btn.classList.toggle('is-listening', listening);
    btn.classList.toggle('is-always', listening && mode() === 'always');
    btn.title = listening ? 'Listening. Tap to stop.' : 'Tap and say a command';
  };
  function say(text, kind = '', ms = 4200) {
    if (text && (kind === 'ok' || kind === 'warn')) speaker.speak(text);
    bubble.textContent = text; bubble.hidden = !text; bubble.dataset.kind = kind;
    clearTimeout(hideTimer);
    if (text && ms) hideTimer = setTimeout(() => { if (!listening) bubble.hidden = true; else if (kind !== 'hear') say(mode() === 'always' ? 'Listening. Start with "Daymark".' : 'Listening…', 'hear', 0); }, ms);
  }

  /* What the commands can refer to right now. */
  async function known() {
    const screens = registry.getEnabled().map((e) => ({ id: e.meta?.id || e.id, name: e.meta?.name || e.name || e.id }));
    events.emit('layout:stamp');
    const cards = [...view.querySelectorAll('[data-fk]')].map((n) => ({ key: n.dataset.fk, name: n.dataset.fname || n.dataset.fk }));
    let habits = [];
    try { habits = (await db.getAll('habits')).filter((h) => !h.archived && !h.archivedAt).map((h) => ({ id: h.id, name: h.name })); } catch (err) { /* no habits yet */ }
    return { screens, cards, habits };
  }
  const freeformOn = () => !!view.querySelector('[data-float="on"]');

  /* What Daymark reads out for "what's on today". */
  async function briefing() {
    const today = todayISO();
    const [tasks, habits, checkins] = await Promise.all([db.getAll('tasks'), db.getAll('habits'), db.getAll('checkins')]);
    const t = tasksForToday(tasks, today, 5);
    const h = habitsForToday(habits, checkins, today).filter((x) => !x.done);
    const parts = [];
    if (t.total) parts.push(`${t.total} task${t.total === 1 ? '' : 's'} due today: ${t.list.map((x) => x.title).join(', ')}${t.more ? `, and ${t.more} more` : ''}.`);
    if (h.length) parts.push(`Habits still to do: ${h.slice(0, 6).map((x) => x.name).join(', ')}.`);
    return parts.length ? parts.join(' ') : 'Nothing is due today and your habits are done. Enjoy the day.';
  }

  /* Does one command. Returns what to say: { msg, kind }. */
  async function execCmd(cmd) {
    switch (cmd.type) {
      case 'stop': stop(); return { msg: 'Stopped listening.', kind: 'ok', quiet: true };
      case 'task':
        if (registry.get('goals')?.enabled === false) return { msg: 'Switch on Goals & Tasks in Settings first.', kind: 'warn' };
        events.emit('task:add-request', { title: cmd.title, due: '', quiet: true }); return { msg: `Task added: ${cmd.title}`, kind: 'ok' };
      case 'tick':
        if (registry.get('habits')?.enabled === false) return { msg: 'Switch on Habits in Settings first.', kind: 'warn' };
        events.emit('habit:toggle-request', { habitId: cmd.habit.id, date: todayISO(), done: true }); return { msg: `Ticked: ${cmd.habit.name}`, kind: 'ok' };
      case 'go': router.navigate(cmd.screen.id); return { msg: `Opening ${cmd.screen.name}`, kind: 'ok' };
      case 'today': return { msg: await briefing(), kind: 'ok', ms: 12000 };
      case 'menu': events.emit(cmd.action === 'hide' ? 'layout:nav-hide' : cmd.action === 'show' ? 'layout:nav-show' : 'layout:nav-toggle'); return { msg: cmd.action === 'hide' ? 'Menu hidden' : cmd.action === 'show' ? 'Menu shown' : 'Menu toggled', kind: 'ok' };
      case 'freeform': events.emit(cmd.on ? 'layout:float-on' : 'layout:float-off'); return { msg: cmd.on ? 'Free-form on' : 'Free-form off', kind: 'ok' };
      case 'hide-card': case 'hide-all': {
        if (!view.querySelector('[data-fk]')) return { msg: 'There are no cards to hide on this screen.', kind: 'warn' };
        if (!freeformOn()) { events.emit('layout:float-on'); await new Promise((r) => setTimeout(r, 450)); }
        if (cmd.type === 'hide-card') { events.emit('layout:minimise', { key: cmd.card.key }); return { msg: `Hid ${cmd.card.name}`, kind: 'ok' }; }
        events.emit('layout:minimise-all'); return { msg: 'Hid everything', kind: 'ok' };
      }
      case 'show-card': events.emit('layout:restore', { key: cmd.card.key }); return { msg: `Bringing back ${cmd.card.name}`, kind: 'ok' };
      case 'show-all': events.emit('layout:restore-all'); return { msg: 'Bringing everything back', kind: 'ok' };
      default: return { msg: cmd.why || (cmd.heard ? `I heard "${cmd.heard}", but I do not know that command.` : 'I did not catch that.'), kind: 'warn', ms: 5200 };
    }
  }
  const show = (r) => { if (!r.quiet) say(r.msg, r.kind, r.ms); };

  /* Does the steps of a taught phrase one after another, then says one short summary. */
  async function runSteps(steps, gap) {
    const k = await known(); const said = [];
    for (const step of steps) {
      const cmd = stepToCommand(step, k, gap);
      if (cmd.type === 'unknown') { say(cmd.why || 'I could not do that step.', 'warn', 5200); return; }
      const r = await execCmd(cmd);
      if (r.kind === 'warn') { say(r.msg, 'warn', r.ms); return; }
      said.push(r.msg);
      if (cmd.type === 'today') { say(r.msg, 'ok', r.ms); return; }
    }
    say(said.join(', then ').replace(/, then ([A-Z])/g, (m, c) => `, then ${c.toLowerCase()}`), 'ok');
  }

  /* Things Daymark could offer when it did not understand you. */
  function candidates(k) {
    const out = ['hide everything', 'show everything', 'hide the menu', 'show the menu', 'what is on today', 'free-form on', 'free-form off', 'stop listening'].map((say2) => ({ say: say2 }));
    for (const sc of k.screens) out.push({ say: `open ${sc.name}` });
    for (const c of k.cards) out.push({ say: `hide ${c.name}` }, { say: `show ${c.name}` });
    for (const h of k.habits) out.push({ say: `tick ${h.name}` });
    for (const t of settings.get('voice.taught') || []) if (!t.phrase.includes(GAP)) out.push({ say: t.phrase, taught: t });
    return out;
  }

  async function run(text) {
    const k = await known();
    const answer = normalise(text).replace(/^(?:hey |ok |okay )?daymark\b\s*/, '');

    // an answer to "did you mean ...?" or "say teach ..."
    if (pending && Date.now() < pending.until) {
      if (pending.suggestion && /^(?:yes|yeah|yep|yup|sure|correct|right|do it|that one|please do)$/.test(answer)) {
        const p = pending; pending = null;
        if (p.suggestion.taught) await runSteps(p.suggestion.taught.steps, '');
        else show(await execCmd(parseCommand(p.suggestion.say, k)));
        return;
      }
      if (/^(?:teach|teach it|teach daymark|teach you|learn it|add it)$/.test(answer)) {
        const p = pending; pending = null;
        prefill.phrase = p.heard; router.navigate('settings'); events.emit('voice:teach-prefill', { phrase: p.heard });
        say('Opening Teach Daymark.', 'ok'); return;
      }
      if (/^(?:no|nope|cancel|never mind|nevermind)$/.test(answer)) { pending = null; say('OK.', 'ok'); return; }
    }
    pending = null;

    // phrases you taught come first, so you can also change what a normal sentence does
    const wake = mode() === 'always';
    if (!wake || /^(?:hey |ok |okay )?daymark\b/.test(normalise(text))) {
      const taught = matchTaught(text, settings.get('voice.taught') || []);
      if (taught) { await runSteps(taught.item.steps, taught.gap); return; }
    }

    const cmd = parseCommand(text, k, { needWake: wake });
    if (!cmd) return;                         // ordinary talk in always mode: ignore it
    if (cmd.type !== 'unknown') { show(await execCmd(cmd)); return; }

    // not understood: offer the closest thing, and the chance to teach it
    const heard = cmd.heard || answer;
    if (!heard) { say('I did not catch that.', 'warn'); return; }
    const near = closest(heard, candidates(k));
    pending = { heard, suggestion: near, until: Date.now() + 20000 };
    if (!near && cmd.why) { say(`${cmd.why} Say teach to add “${heard}” as your own phrase.`, 'warn', 9000); return; }
    say(near
      ? `I did not catch that. Did you mean “${near.say}”? Say yes. Or say teach to add your own phrase.`
      : `I did not understand “${heard}”. Say teach to add it as your own phrase.`, 'warn', 9000);
  }

  const ERRORS = {
    'not-allowed': 'The microphone is blocked. Allow it for this site in your browser settings.',
    'service-not-allowed': 'Speech is not available here. On iPad try it in Safari rather than the installed app.',
    'audio-capture': 'No microphone was found.',
    network: 'Speech needs an internet connection in this browser.',
  };

  function start() {
    if (!Recog) { say('Voice commands are not supported in this browser. Try Safari, Chrome or Edge.', 'warn', 6000); return; }
    speaker.cancel(); wantOn = true; restarts = 0; create(); begin();
  }
  function stop() {
    wantOn = false; listening = false;
    try { rec && rec.abort(); } catch (err) { /* already stopped */ }
    refreshButton(); say('', '');
  }
  function create() {
    rec = new Recog();
    rec.lang = 'en-GB'; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.continuous = mode() === 'always';
    rec.onstart = () => { listening = true; refreshButton(); say(mode() === 'always' ? 'Listening. Start with "Daymark".' : 'Listening…', 'hear', 0); };
    rec.onresult = (e) => {
      let interim = ''; let final = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const r = e.results[i]; const txt = r[0] && r[0].transcript ? r[0].transcript : '';
        if (r.isFinal) final += txt; else interim += txt;
      }
      restarts = 0;
      if (speaker.speaking()) return;          // do not listen to Daymark's own voice
      if (interim && !final) say(interim, 'hear', 0);
      if (final.trim()) { say(`“${final.trim()}”`, 'hear', 0); run(final.trim()).catch((err) => say(err.message || 'That did not work.', 'warn')); }
    };
    rec.onerror = (e) => {
      const msg = ERRORS[e.error];
      if (msg) { wantOn = false; say(msg, 'warn', 7000); }
      else if (e.error === 'no-speech' && mode() === 'tap') say('I did not hear anything.', 'warn');
    };
    rec.onend = () => {
      listening = false; refreshButton();
      // always mode: the browser stops after a while, so start again until the person taps stop
      if (wantOn && mode() === 'always' && restarts < 50) { restarts += 1; setTimeout(() => { if (wantOn) begin(); }, 350); }
      else { wantOn = false; }
    };
  }
  function begin() { try { rec.start(); } catch (err) { /* already started */ } }

  events.on('voice:run', ({ text } = {}) => text && run(text));
  events.on('voice:exec', ({ steps, gap } = {}) => Array.isArray(steps) && runSteps(steps, gap || ''));   // used by Test it on the Teach screen
  events.on('voice:speak', ({ text } = {}) => text && speaker.speak(text));          // lets a typed or test command use the same path
  events.on('settings:changed', ({ path } = {}) => { if (String(path).startsWith('voice.')) { if (wantOn) stop(); refreshButton(); } });
  events.on('route:changed', () => { if (!wantOn) say('', ''); });
  refreshButton();
  return { run, start, stop, speaker };
}

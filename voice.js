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
import { parseCommand } from '../core/voice-commands.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

export function mountVoice({ view, settings, events, registry, router, db, recogClass }) {
  const Recog = recogClass || SR;
  let rec = null; let listening = false; let wantOn = false; let hideTimer = null; let restarts = 0;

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

  async function run(text) {
    const cmd = parseCommand(text, await known(), { needWake: mode() === 'always' });
    if (!cmd) return;                         // ordinary talk in always mode: ignore it
    switch (cmd.type) {
      case 'stop': stop(); say('Stopped listening.', 'ok'); return;
      case 'task':
        if (registry.get('goals')?.enabled === false) { say('Switch on Goals & Tasks in Settings first.', 'warn'); return; }
        events.emit('task:add-request', { title: cmd.title, due: '', quiet: true }); say(`Task added: ${cmd.title}`, 'ok'); return;
      case 'tick':
        if (registry.get('habits')?.enabled === false) { say('Switch on Habits in Settings first.', 'warn'); return; }
        events.emit('habit:toggle-request', { habitId: cmd.habit.id, date: todayISO(), done: true }); say(`Ticked: ${cmd.habit.name}`, 'ok'); return;
      case 'go': router.navigate(cmd.screen.id); say(`Opening ${cmd.screen.name}`, 'ok'); return;
      case 'menu': events.emit(cmd.action === 'hide' ? 'layout:nav-hide' : cmd.action === 'show' ? 'layout:nav-show' : 'layout:nav-toggle'); say(cmd.action === 'hide' ? 'Menu hidden' : cmd.action === 'show' ? 'Menu shown' : 'Menu toggled', 'ok'); return;
      case 'freeform': events.emit(cmd.on ? 'layout:float-on' : 'layout:float-off'); say(cmd.on ? 'Free-form on' : 'Free-form off', 'ok'); return;
      case 'hide-card': case 'hide-all': {
        if (!view.querySelector('[data-fk]')) { say('There are no cards to hide on this screen.', 'warn'); return; }
        if (!freeformOn()) { events.emit('layout:float-on'); await new Promise((r) => setTimeout(r, 450)); }
        if (cmd.type === 'hide-card') { events.emit('layout:minimise', { key: cmd.card.key }); say(`Hid ${cmd.card.name}`, 'ok'); }
        else { events.emit('layout:minimise-all'); say('Hid everything', 'ok'); }
        return;
      }
      case 'show-card': events.emit('layout:restore', { key: cmd.card.key }); say(`Bringing back ${cmd.card.name}`, 'ok'); return;
      case 'show-all': events.emit('layout:restore-all'); say('Bringing everything back', 'ok'); return;
      default:
        say(cmd.why || (cmd.heard ? `I heard "${cmd.heard}", but I do not know that command.` : 'I did not catch that.'), 'warn', 5200);
    }
  }

  const ERRORS = {
    'not-allowed': 'The microphone is blocked. Allow it for this site in your browser settings.',
    'service-not-allowed': 'Speech is not available here. On iPad try it in Safari rather than the installed app.',
    'audio-capture': 'No microphone was found.',
    network: 'Speech needs an internet connection in this browser.',
  };

  function start() {
    if (!Recog) { say('Voice commands are not supported in this browser. Try Safari, Chrome or Edge.', 'warn', 6000); return; }
    wantOn = true; restarts = 0; create(); begin();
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

  events.on('voice:run', ({ text } = {}) => text && run(text));          // lets a typed or test command use the same path
  events.on('settings:changed', ({ path } = {}) => { if (String(path).startsWith('voice.')) { if (wantOn) stop(); refreshButton(); } });
  events.on('route:changed', () => { if (!wantOn) say('', ''); });
  refreshButton();
  return { run, start, stop };
}

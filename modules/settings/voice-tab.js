/* ==========================================================================
   settings/voice-tab.js: the "Voice" sub-screen (0.20.0)
   Cards: Voice commands (moved here from Appearance), Spoken replies, Teach Daymark.
   ========================================================================== */

import { el, uid } from '../../core/utils.js';
import { liveCard, choice, toggle } from './bits.js';
import { toast } from '../../ui/toast.js';
import { ACTIONS, GAP, MAX_STEPS, describeStep, stepProblem, validTaught, prefill } from '../../core/voice-teach.js';
import { createSpeaker } from '../../ui/speak.js';

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;

/* ---------- Voice commands (listening) ---------- */
function listeningCard(ctx) {
  return liveCard(ctx, {
    title: 'Voice commands', prefixes: ['voice.enabled', 'voice.listen'],
    intro: 'Say what you want: "hide the finance card", "open career", "add task: call the agent", "tick morning walk", "what\'s on today". Full list in docs/VOICE.md.',
    build: () => [
      choice(ctx, 'Microphone button', 'voice.enabled', [{ value: true, label: 'Show' }, { value: false, label: 'Hide' }], 'The button sits just above Edit layout.'),
      choice(ctx, 'Listening', 'voice.listen', [{ value: 'tap', label: 'Tap for each command' }, { value: 'always', label: 'Keep listening' }], 'Keep listening: tap the mic once and it stays on, but only acts on sentences that start with "Daymark". Best on a PC; Safari on iPad may stop it now and then.'),
      el('p', { class: 'faint', text: 'Privacy: your browser (Apple Safari, Google Chrome or Microsoft Edge) sends the audio to its own speech service to turn it into words. Daymark never records or stores your voice. It needs an internet connection.' }),
    ],
  });
}

/* ---------- Spoken replies ---------- */
function speakCard(ctx) {
  const speaker = createSpeaker({ settings: ctx.settings });
  const card = liveCard(ctx, {
    title: 'Spoken replies', prefixes: ['voice.speak', 'voice.voice', 'voice.rate'],
    intro: 'Daymark answers out loud, using your device\'s own voices. Free, and the voices work offline.',
    build: () => {
      if (!speaker.supported) return [el('p', { class: 'badge badge--warning', text: 'This browser cannot speak. Try Safari, Chrome or Edge.' })];
      const names = speaker.englishVoices();
      const current = ctx.settings.get('voice.voice');
      const select = el('select', { class: 'input', 'aria-label': 'Voice', onchange: (e) => ctx.settings.set('voice.voice', e.target.value) },
        el('option', { value: '', text: 'Automatic (English UK if there is one)' }),
        ...names.map((v) => el('option', { value: v.name, text: `${v.name} (${v.lang})`, selected: v.name === current ? '' : null })));
      if (current) select.value = current;
      return [
        toggle(ctx, 'Daymark speaks back', 'voice.speak', 'Short answers like "Task added" and the "What\'s on today" read-out. On iPad, speaking starts after you tap the microphone.'),
        el('div', { class: 'field' }, el('span', { class: 'field__label', text: 'Voice' }), select),
        choice(ctx, 'Speed', 'voice.rate', [{ value: 0.8, label: 'Slow' }, { value: 0.9, label: 'Relaxed' }, { value: 1, label: 'Normal' }, { value: 1.1, label: 'Quick' }, { value: 1.2, label: 'Fast' }]),
        el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--sm', text: 'Hear a sample', onclick: () => {
          if (!speaker.speak('Hello. This is how I sound. Say, what is on today, and I will read out your plan.')) toast('Speaking is switched off.');
        } })),
      ];
    },
  });
  // voices can arrive a moment after the page opens
  try { const S = window.speechSynthesis; if (S && S.addEventListener) S.addEventListener('voiceschanged', () => { if (card.isConnected) ctx.events.emit('settings:changed', { path: 'voice.voice', value: ctx.settings.get('voice.voice') }); }); } catch (err) { /* no voices event */ }
  return card;
}

/* ---------- Teach Daymark ---------- */
function teachCard(ctx) {
  const list = el('div', { class: 'stack' });
  const dialog = el('dialog', { class: 'modal', 'aria-labelledby': 'teachTitle' });
  const screens = () => ctx.registry.getEnabled().map((e) => ({ id: e.meta?.id || e.id, name: e.meta?.name || e.name || e.id }));
  const taught = () => ctx.settings.get('voice.taught') || [];
  const save = (next) => ctx.settings.set('voice.taught', next);
  const close = () => { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); };

  function draw() {
    const items = taught();
    list.replaceChildren(...(items.length ? items.map((t) => el('div', { class: 'row row--between teach-item' },
      el('div', { class: 'stack' },
        el('strong', { text: `“${t.phrase}”` }),
        el('span', { class: 'muted', text: t.steps.map((s) => describeStep(s, { screens: screens() })).join(', then ') })),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn btn--sm', text: 'Edit', onclick: () => openForm(t) }),
        el('button', { type: 'button', class: 'btn btn--sm btn--danger', text: 'Delete', onclick: async () => { await save(taught().filter((x) => x.id !== t.id)); toast('Phrase deleted.'); draw(); } }))))
      : [el('p', { class: 'muted', text: 'Nothing taught yet. Press "Teach a new phrase" to add your first one.' })]));
  }

  function stepEditor(step, onChange) {
    const action = ACTIONS.find((a) => a.type === step.type);
    const type = el('select', { class: 'input', 'aria-label': 'What Daymark should do', onchange: (e) => { Object.keys(step).forEach((k) => delete step[k]); step.type = e.target.value; onChange(true); } },
      ...ACTIONS.map((a) => el('option', { value: a.type, text: a.label, selected: a.type === step.type ? '' : null })));
    type.value = step.type;
    let detail = null;
    if (action && action.detail === 'screen') {
      detail = el('select', { class: 'input', 'aria-label': 'Which screen', onchange: (e) => { step.screen = e.target.value; } },
        el('option', { value: '', text: 'Choose a screen…' }), ...screens().map((s) => el('option', { value: s.id, text: s.name })));
      detail.value = step.screen || '';
    } else if (action && action.detail) {
      const key = { card: 'name', habit: 'habit', title: 'title' }[action.detail];
      const hint = { card: 'Card name, e.g. Quick stats', habit: 'Habit name, e.g. Morning walk', title: `Task title (leave empty to use what you say in ${GAP})` }[action.detail];
      detail = el('input', { class: 'input', type: 'text', maxlength: '80', placeholder: hint, 'aria-label': hint, value: step[key] || '', oninput: (e) => { step[key] = e.target.value; } });
    }
    return [type, detail];
  }

  function openForm(existing) {
    const draft = existing ? JSON.parse(JSON.stringify(existing)) : { id: uid('say'), phrase: prefill.phrase || '', steps: [{ type: 'hide-all' }] };
    prefill.phrase = '';
    const msg = el('p', { class: 'badge badge--danger', hidden: true });
    const phrase = el('input', { class: 'input', type: 'text', maxlength: '80', placeholder: 'e.g. clear the decks', 'aria-label': 'What you will say', value: draft.phrase, oninput: (e) => { draft.phrase = e.target.value; } });
    const stepsBox = el('div', { class: 'stack' });
    const problem = () => {
      if (draft.phrase.trim().length < 2) return 'Type or say the phrase first.';
      const dupe = taught().find((t) => t.id !== draft.id && t.phrase.trim().toLowerCase() === draft.phrase.trim().toLowerCase());
      if (dupe) return 'You already taught that phrase. Edit it instead.';
      for (const s of draft.steps) { const p = stepProblem(s); if (p) return p; }
      return '';
    };
    const redrawSteps = () => stepsBox.replaceChildren(...draft.steps.map((step, i) => el('div', { class: 'stack teach-step' },
      el('span', { class: 'field__label', text: i === 0 ? 'Then Daymark should' : 'And then' }),
      ...stepEditor(step, redrawSteps),
      draft.steps.length > 1 ? el('button', { type: 'button', class: 'btn btn--sm', text: 'Remove this step', onclick: () => { draft.steps.splice(i, 1); redrawSteps(); } }) : null)),
    draft.steps.length < MAX_STEPS ? el('button', { type: 'button', class: 'btn btn--sm', text: 'Add another step', onclick: () => { draft.steps.push({ type: 'show-all' }); redrawSteps(); } }) : null);
    redrawSteps();

    const Rec = SR();
    const mic = el('button', { type: 'button', class: 'btn btn--sm', text: 'Say it', onclick: () => {
      if (!Rec) { msg.textContent = 'Speech is not available in this browser. Type the phrase instead.'; msg.hidden = false; return; }
      const r = new Rec(); r.lang = 'en-GB'; r.interimResults = false; r.maxAlternatives = 1;
      mic.textContent = 'Listening…';
      r.onresult = (e) => { const t = (e.results[0][0].transcript || '').trim().replace(/[.!?]+$/, ''); phrase.value = t; draft.phrase = t; };
      r.onend = () => { mic.textContent = 'Say it'; };
      r.onerror = () => { mic.textContent = 'Say it'; msg.textContent = 'I could not hear you. Try again or type the phrase.'; msg.hidden = false; };
      try { r.start(); } catch (err) { mic.textContent = 'Say it'; }
    } });

    dialog.replaceChildren(
      el('h2', { class: 'modal__title', id: 'teachTitle', text: existing ? 'Edit phrase' : 'Teach a new phrase' }),
      el('div', { class: 'stack' },
        el('label', { class: 'field' }, el('span', { class: 'field__label', text: 'When I say…' }), phrase),
        el('div', { class: 'row' }, mic,
          el('button', { type: 'button', class: 'btn btn--sm', text: `Insert ${GAP}`, onclick: () => { phrase.value = `${phrase.value.trim()} ${GAP}`.trim(); draft.phrase = phrase.value; phrase.focus(); } })),
        el('p', { class: 'faint', text: `Use ${GAP} where any words can go. "remind me to ${GAP}" plus the action "Add a task" turns "remind me to call Joel" into a task called Call Joel. Say it the way you normally talk; small slips and extra "please" are fine.` }),
        stepsBox, msg),
      el('div', { class: 'modal__actions' },
        el('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: close }),
        el('button', { type: 'button', class: 'btn', text: 'Test it', onclick: () => {
          const p = problem(); if (p) { msg.textContent = p; msg.hidden = false; return; }
          msg.hidden = true; ctx.events.emit('voice:exec', { steps: draft.steps, gap: 'a test' });
        } }),
        el('button', { type: 'button', class: 'btn btn--primary', text: 'Save', onclick: async () => {
          const p = problem(); if (p) { msg.textContent = p; msg.hidden = false; return; }
          const clean = { id: draft.id, phrase: draft.phrase.trim(), steps: draft.steps };
          const next = existing ? taught().map((t) => (t.id === clean.id ? clean : t)) : [...taught(), clean];
          if (!validTaught(next)) { msg.textContent = 'You can teach up to 40 phrases, each up to 80 characters.'; msg.hidden = false; return; }
          await save(next); close(); toast('Saved. Daymark will understand that now.'); draw();
        } })));
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }

  draw();
  const off = ctx.events.on('voice:teach-prefill', ({ phrase } = {}) => {
    if (!list.isConnected) { off(); return; }
    if (dialog.open) return;
    if (phrase) prefill.phrase = phrase;
    openForm(null);
  });
  const card = el('section', { class: 'card span-2' },
    el('h2', { class: 'card__title', text: 'Teach Daymark' }),
    el('div', { class: 'stack' },
      el('p', { class: 'muted', text: 'Add your own phrases and choose what they do. Examples: "clear the decks" hides all cards; "how\'s my money" opens Finance; "remind me to {anything}" adds a task. Phrases are saved on this device and included in your backups.' }),
      list,
      el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--primary', text: 'Teach a new phrase', onclick: () => openForm(null) })),
      el('p', { class: 'faint', text: 'When Daymark does not understand you it offers the closest thing it knows. Say "yes" to run it, or "teach" to add what you said as a new phrase.' })),
    dialog);
  if (prefill.phrase) setTimeout(() => { if (card.isConnected && !dialog.open) openForm(null); }, 0);
  return card;
}

export function voiceTab(ctx) {
  return [listeningCard(ctx), speakCard(ctx), teachCard(ctx)];
}

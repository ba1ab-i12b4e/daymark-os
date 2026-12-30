/* ==========================================================================
   claude/index.js: the Assistant module (screen controller). A prompt companion:
   Daymark builds a prompt from your data, you copy it into Claude yourself, and
   can keep Claude's reply as a note. No network, no paid API.
   Reads other modules' data (read only). Saves only to its own store (assistnotes).
   Announces: assistant:changed. Asks Goals to add tasks with task:add-request.
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { toast } from '../../ui/toast.js';
import * as data from './assistant-data.js';
import { buildPrompt, TEMPLATES, defaultNoteTitle } from './assistant-logic.js';
import { renderPrompts, renderNotes } from './assistant-view.js';
import { openNoteForm, openTasksForm } from './forms.js';

const nav = { tab: 'prompts', template: '', options: {} };   // remembered while the app is open

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (err) { /* fall through */ }
  try {
    const ta = el('textarea', { style: 'position:fixed;opacity:0', 'aria-hidden': 'true' }, text);
    document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (err) { return false; }
}

export default {
  async render(container, ctx) {
    let alive = true;
    let state = { template: nav.template, options: nav.options, prompt: '', notes: [], hide: false, showPreview: false, enabled: {}, shareText: '' };
    const content = el('div', { class: 'assist-content' });

    const enabledOf = (id) => { const e = ctx.registry.get(id); return !!e && e.enabled && e.status === 'ready'; };
    const SHARE = { none: 'nothing about you', name: 'your name only', selected: 'your name and the details you marked to share', all: 'all your details' };

    function draw() {
      if (!alive) return;
      state = { ...state, hide: !!ctx.settings.get('privacy.hideNames') || (nav.template === 'money' && !!ctx.settings.get('privacy.hideAmounts') && nav.options.amounts !== false), template: nav.template, options: nav.options,
        enabled: { career: enabledOf('career'), habits: enabledOf('habits'), finance: enabledOf('finance') }, shareText: SHARE[ctx.settings.get('profile.shareWithAi')] || SHARE.name };
      content.replaceChildren(nav.tab === 'prompts' ? renderPrompts(state, h) : renderNotes(state, h));
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === nav.tab)));
    }
    async function rebuild() {
      if (!nav.template) { state = { ...state, prompt: '' }; return draw(); }
      try {
        const snap = await data.snapshot(ctx, { habits: enabledOf('habits'), finance: enabledOf('finance') });
        state = { ...state, prompt: buildPrompt(nav.template, snap, nav.options) };
      } catch (err) { state = { ...state, prompt: '' }; toast(err.message || 'Could not build the prompt.'); }
      draw();
    }
    async function reloadNotes() { state = { ...state, notes: await data.loadNotes(ctx.db) }; draw(); }

    const h = {
      onPick(id) { nav.template = nav.template === id ? '' : id; nav.options = {}; state = { ...state, showPreview: false }; return rebuild(); },
      onOption(id, value) { nav.options = { ...nav.options, [id]: value }; return rebuild(); },
      onShowPreview() { state = { ...state, showPreview: true }; draw(); },
      async onCopy() { toast((await copy(state.prompt)) ? 'Prompt copied. Paste it into Claude.' : 'Your browser blocked copying. Allow clipboard access and try again.'); },
      onSaveReply() {
        const dateText = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
        const t = TEMPLATES.find((x) => x.id === nav.template);
        openNoteForm({ defaults: { title: nav.template ? defaultNoteTitle(nav.template, dateText) : '', tag: t ? t.tag : 'other' },
          onSave: async (input) => { await data.addNote(ctx.db, input); nav.tab = 'notes'; await reloadNotes(); toast('Reply saved'); ctx.events.emit('assistant:changed', {}); } });
      },
      onEditNote(n) {
        openNoteForm({ note: n,
          onSave: async (input) => { await data.updateNote(ctx.db, n.id, input); await reloadNotes(); toast('Saved'); ctx.events.emit('assistant:changed', {}); },
          onDelete: async () => { await data.deleteNote(ctx.db, n.id); await reloadNotes(); toast('Deleted'); ctx.events.emit('assistant:changed', {}); } });
      },
      async onCopyNote(n) { toast((await copy(n.body)) ? 'Reply copied' : 'Your browser blocked copying.'); },
      onTasks(n) {
        if (!enabledOf('goals')) { toast('Switch on Goals & Tasks in Settings first.'); return; }
        openTasksForm({ note: n, onCreate: (titles) => { titles.forEach((title) => ctx.events.emit('task:add-request', { title, due: '', quiet: true })); toast(`${titles.length} task${titles.length === 1 ? '' : 's'} added to Goals & Tasks`); } });
      },
    };

    const tabs = el('div', { class: 'seg', role: 'tablist' }, [['prompts', 'Prompts'], ['notes', 'Saved replies']].map(([id, label]) => el('button', {
      type: 'button', role: 'tab', class: 'seg__btn', dataset: { tab: id }, onclick: () => { nav.tab = id; draw(); } }, label)));
    container.replaceChildren(pageWrap(
      pageHeader('Assistant', 'Prepare a prompt, paste it into Claude, and keep the reply.'),
      el('div', { class: 'row row--between goals-bar' }, tabs, el('span', {})),
      content));
    try { await reloadNotes(); await rebuild(); }
    catch (err) { content.replaceChildren(el('section', { class: 'card' }, el('p', { text: `The Assistant could not load: ${err.message}` }))); }
    this._stop = () => { alive = false; };
  },
  destroy() { this._stop?.(); },
};

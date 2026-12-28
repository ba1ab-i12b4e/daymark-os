/* ==========================================================================
   career/index.js: the Career module (screen controller).
   Applications, contacts, certificates, document notes and interview practice.
   Everything stays on this device. Career gives no XP by itself: make a goal or
   task in Goals & Tasks for the things you want rewarded.
   Announces (ctx.events):  career:changed  { kind }
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { toast } from '../../ui/toast.js';
import * as data from './career-data.js';
import { SUGGESTED_SKILLS, SUGGESTED_QUESTIONS, mockInterviewPrompt, isActive } from './career-logic.js';
import { VIEWS } from './career-view.js';
import { openApplicationForm, openContactForm, openSkillForm, openDocForm, openQuestionForm } from './forms.js';

const nav = { tab: 'applications' };   // remembered while the app is open
const TABS = [
  { id: 'applications', label: 'Applications', add: 'New application', kind: 'application' },
  { id: 'contacts', label: 'Contacts', add: 'New contact', kind: 'contact' },
  { id: 'skills', label: 'Certificates', add: 'New certificate', kind: 'skill' },
  { id: 'docs', label: 'Documents', add: 'New document note', kind: 'doc' },
  { id: 'prep', label: 'Interview prep', add: 'New question', kind: 'question' },
];

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (err) { return false; }
}

export default {
  async render(container, ctx) {
    let state = { applications: [], contacts: [], skills: [], docs: [], questions: [], today: todayISO(), hide: false };
    let alive = true;
    const content = el('div', { class: 'career-content' });
    const addButton = el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'New application');
    const hideButton = el('button', { type: 'button', class: 'btn btn--ghost', title: 'Hide company, contact and document names, for when others can see your screen', onclick: () => h.onToggleHide() }, 'Hide names');

    function draw() {
      if (!alive) return;
      state = { ...state, today: todayISO(), hide: !!ctx.settings.get('privacy.hideNames') };
      const tab = TABS.find((t) => t.id === nav.tab);
      content.replaceChildren(VIEWS[nav.tab](state, h));
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === nav.tab)));
      addButton.textContent = tab.add;
      hideButton.textContent = state.hide ? 'Show names' : 'Hide names';
      hideButton.setAttribute('aria-pressed', String(state.hide));
    }
    async function reload() { state = { ...state, ...(await data.loadAll(ctx.db)) }; draw(); }
    async function run(fn, message, kind) {
      try { const r = await fn(); await reload(); if (message) toast(message); if (kind) ctx.events.emit('career:changed', { kind }); return r; }
      catch (err) { toast(err.message || 'Something went wrong.'); await reload().catch(() => {}); return null; }
    }
    const save = (kind, label) => ({
      onSave: async (input) => { await data.add(ctx.db, kind, input); await reload(); toast(`${label} added`); ctx.events.emit('career:changed', { kind }); },
    });
    const edit = (kind, rec, label) => ({
      onSave: async (input) => { await data.update(ctx.db, kind, rec.id, input); await reload(); toast(`${label} saved`); ctx.events.emit('career:changed', { kind }); },
      onDelete: async () => { await data.remove(ctx.db, kind, rec.id); await reload(); toast(`${label} deleted`); ctx.events.emit('career:changed', { kind }); },
    });

    const h = {
      onTab(id) { nav.tab = id; draw(); },
      onAdd() {
        const kind = TABS.find((t) => t.id === nav.tab).kind;
        if (kind === 'application') openApplicationForm({ contacts: state.contacts, ...save('application', 'Application') });
        else if (kind === 'contact') openContactForm(save('contact', 'Contact'));
        else if (kind === 'skill') openSkillForm(save('skill', 'Item'));
        else if (kind === 'doc') openDocForm(save('doc', 'Document note'));
        else openQuestionForm(save('question', 'Question'));
      },
      onEdit(kind, rec) {
        if (kind === 'application') openApplicationForm({ app: rec, contacts: state.contacts, ...edit('application', rec, 'Application') });
        else if (kind === 'contact') openContactForm({ contact: rec, ...edit('contact', rec, 'Contact') });
        else if (kind === 'skill') openSkillForm({ skill: rec, ...edit('skill', rec, 'Item') });
        else if (kind === 'doc') openDocForm({ doc: rec, ...edit('doc', rec, 'Document note') });
        else openQuestionForm({ q: rec, ...edit('question', rec, 'Question') });
      },
      onMove(id, status) { return run(() => data.moveApplication(ctx.db, id, status), 'Moved', 'application'); },
      onPractised(id, on) { return run(() => data.togglePractised(ctx.db, id, on), null, 'question'); },
      onSuggestSkills() {
        return run(async () => { const n = await data.addSuggestions(ctx.db, 'skill', SUGGESTED_SKILLS); toast(n ? `${n} items added as "Want to get"` : 'They are all in your list already'); }, null, 'skill');
      },
      onSuggestQuestions() {
        return run(async () => { const n = await data.addSuggestions(ctx.db, 'question', SUGGESTED_QUESTIONS); toast(n ? `${n} questions added` : 'They are all in your list already'); }, null, 'question');
      },
      async onCopyPrompt() {
        const next = state.applications.find((a) => ['interview', 'phone', 'trial'].includes(a.status)) || state.applications.find(isActive);
        const text = mockInterviewPrompt({ role: next?.role || '', company: next?.company || '', targetCareer: ctx.settings.get('profile.targetCareer'), questions: state.questions.filter((q) => !q.practised).map((q) => q.question) });
        toast((await copy(text)) ? 'Prompt copied. Paste it into Claude.' : 'Your browser blocked copying. Allow clipboard access and try again.');
      },
      async onToggleHide() { await ctx.settings.set('privacy.hideNames', !ctx.settings.get('privacy.hideNames')); draw(); },
    };

    const tabs = el('div', { class: 'seg', role: 'tablist' }, TABS.map((t) => el('button', {
      type: 'button', role: 'tab', class: 'seg__btn', dataset: { tab: t.id }, onclick: () => h.onTab(t.id) }, t.label)));
    container.replaceChildren(pageWrap(
      pageHeader('Career', 'Applications, contacts, certificates and interview practice. Stays on this device.'),
      el('div', { class: 'row row--between goals-bar' }, tabs, el('div', { class: 'row' }, hideButton, addButton)),
      content));
    try { await reload(); }
    catch (err) { content.replaceChildren(el('section', { class: 'card' }, el('p', { text: `Career could not load: ${err.message}` }))); }
    this._stop = () => { alive = false; };
  },
  destroy() { this._stop?.(); },
};

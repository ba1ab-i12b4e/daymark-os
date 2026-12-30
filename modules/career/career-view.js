/* ==========================================================================
   career-view.js: the five Career tabs. Pure drawing: they get the loaded
   `state` and the callbacks `h`, and return elements.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { STAGES, CONTACT_KINDS, SKILL_STATUS, DOC_KINDS, SUGGESTED_SKILLS, SUGGESTED_QUESTIONS, stageLabel, isActive, comingUp, daysUntil, whenText, skillState, summary } from './career-logic.js';

const MASK = '\u2022\u2022\u2022\u2022';
export const nm = (state, text) => (state.hide && text ? MASK : text);
const fmtDay = (iso) => (iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const kindLabel = (list, id) => list.find((x) => x.id === id)?.label || id;

function empty(title, text, action) {
  return el('section', { class: 'card career-empty' }, el('h2', { class: 'card__title', text: title }), el('p', { class: 'muted', text }), action || null);
}
const dueBadge = (iso, today, expired) => {
  const d = daysUntil(iso, today);
  if (d === null) return null;
  return el('span', { class: `badge${d <= 0 || expired ? ' badge--warning' : ''}`, text: `${fmtDay(iso)} (${whenText(d)})` });
};

/* ---------- Coming up (follow-ups and expiring certificates) ---------- */
function comingUpCard(state, h) {
  const list = comingUp(state, state.today, 6);
  if (!list.length) return null;
  const tab = { application: 'applications', contact: 'contacts', skill: 'skills' };
  return el('section', { class: 'card career-coming', dataset: { layoutKey: 'coming-up' } },
    el('h2', { class: 'card__title', text: 'Coming up' }),
    el('ul', { class: 'career-list' }, list.map((x) => el('li', { class: 'career-item' },
      el('button', { type: 'button', class: 'career-item__main', onclick: () => h.onTab(tab[x.kind]) },
        el('strong', { text: x.kind === 'skill' ? x.title : nm(state, x.title) }),
        x.sub ? el('span', { class: 'faint', text: nm(state, x.sub) }) : null),
      dueBadge(x.date, state.today, x.expired)))));
}

/* ---------- Applications ---------- */
export function renderApplications(state, h) {
  const apps = state.applications;
  const s = summary(state, state.today);
  const parts = [];
  const strip = el('div', { class: 'career-stats', dataset: { layoutKey: 'pipeline' } },
    stat('In progress', s.active), stat('Interview stage', s.interviews), stat('Wishlist', s.byStage.wishlist), stat('Offers', s.byStage.offer + s.byStage.accepted));
  parts.push(strip);
  const up = comingUpCard(state, h);
  if (up) parts.push(up);
  if (!apps.length) {
    parts.push(empty('No applications yet', 'Add the first one: even a vessel you are only thinking about. Use the Wishlist stage until you have applied.',
      el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'Add an application')));
    return el('div', { class: 'career-grid' }, ...parts);
  }
  for (const stage of STAGES) {
    const list = apps.filter((a) => a.status === stage.id);
    if (!list.length) continue;
    parts.push(el('section', { class: `card career-stage${stage.closed ? ' career-stage--closed' : ''}`, dataset: { layoutKey: `stage-${stage.id}` } },
      el('h2', { class: 'card__title' }, stage.label, el('span', { class: 'badge', text: String(list.length) })),
      el('ul', { class: 'career-list' }, list.map((a) => appRow(a, state, h)))));
  }
  return el('div', { class: 'career-grid' }, ...parts);
}
const stat = (label, n) => el('div', { class: 'career-stat' }, el('strong', { text: String(n) }), el('span', { class: 'faint', text: label }));

function appRow(a, state, h) {
  const contact = a.contactId ? state.contacts.find((c) => c.id === a.contactId) : null;
  const move = el('select', { class: 'select career-move', 'aria-label': `Move ${nm(state, a.company)} to another stage`, onchange: (e) => h.onMove(a.id, e.target.value) },
    STAGES.map((st) => el('option', { value: st.id, text: st.label, selected: st.id === a.status })));
  return el('li', { class: 'career-item career-item--app' },
    el('button', { type: 'button', class: 'career-item__main', onclick: () => h.onEdit('application', a) },
      el('strong', { text: nm(state, a.company) }),
      el('span', { class: 'muted', text: [nm(state, a.role), a.location && nm(state, a.location)].filter(Boolean).join(' \u00B7 ') || 'No role added' }),
      el('span', { class: 'career-meta faint', text: [a.appliedOn && `Applied ${fmtDay(a.appliedOn)}`, contact && `Contact: ${nm(state, contact.name)}`].filter(Boolean).join(' \u00B7 ') })),
    el('div', { class: 'career-item__side' },
      a.followUp && isActive(a) ? dueBadge(a.followUp, state.today) : null,
      a.link && !state.hide ? el('a', { class: 'btn btn--ghost btn--sm', href: a.link, target: '_blank', rel: 'noopener noreferrer' }, 'Advert') : null,
      move));
}

/* ---------- Contacts ---------- */
export function renderContacts(state, h) {
  if (!state.contacts.length) {
    return empty('No contacts yet', 'Crew agents, captains and recruiters you speak to. Add a "get in touch again" date and Daymark will remind you here.',
      el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'Add a contact'));
  }
  return el('div', { class: 'career-grid' }, comingUpCard(state, h), el('section', { class: 'card', dataset: { layoutKey: 'contacts' } },
    el('ul', { class: 'career-list' }, state.contacts.map((c) => el('li', { class: 'career-item' },
      el('button', { type: 'button', class: 'career-item__main', onclick: () => h.onEdit('contact', c) },
        el('strong', { text: nm(state, c.name) }),
        el('span', { class: 'muted', text: [kindLabel(CONTACT_KINDS, c.kind), c.org && nm(state, c.org)].filter(Boolean).join(' \u00B7 ') }),
        el('span', { class: 'career-meta faint', text: c.lastContact ? `Last in touch ${fmtDay(c.lastContact)}` : 'Not in touch yet' })),
      el('div', { class: 'career-item__side' }, c.followUp ? dueBadge(c.followUp, state.today) : null,
        c.email && !state.hide ? el('a', { class: 'btn btn--ghost btn--sm', href: `mailto:${c.email}` }, 'Email') : null))))));
}

/* ---------- Skills and certificates ---------- */
export function renderSkills(state, h) {
  const bar = el('div', { class: 'row', dataset: { layoutKey: 'skills-tools' } },
    el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onSuggestSkills() }, 'Add suggested superyacht items'));
  if (!state.skills.length) {
    return el('div', { class: 'career-grid' }, empty('No certificates or skills yet',
      `Track what you have, what you are working on and what you still want. A starter list for the superyacht path is one tap away (${SUGGESTED_SKILLS.length} items).`, bar));
  }
  const sections = SKILL_STATUS.map((st) => {
    const list = state.skills.filter((x) => x.status === st.id);
    if (!list.length) return null;
    return el('section', { class: 'card', dataset: { layoutKey: `skills-${st.id}` } },
      el('h2', { class: 'card__title' }, st.label, el('span', { class: 'badge', text: String(list.length) })),
      el('ul', { class: 'career-list' }, list.map((sk) => {
        const state2 = skillState(sk, state.today);
        return el('li', { class: 'career-item' },
          el('button', { type: 'button', class: 'career-item__main', onclick: () => h.onEdit('skill', sk) },
            el('strong', { text: sk.title }),
            el('span', { class: 'career-meta faint', text: [sk.issued && `Issued ${fmtDay(sk.issued)}`, sk.expires && `Expires ${fmtDay(sk.expires)}`].filter(Boolean).join(' \u00B7 ') })),
          state2 === 'expired' ? el('span', { class: 'badge badge--warning', text: 'Expired' })
            : state2 === 'soon' ? el('span', { class: 'badge badge--warning', text: `Expires ${whenText(daysUntil(sk.expires, state.today))}` })
            : state2 === 'ok' ? el('span', { class: 'badge badge--success', text: 'Valid' }) : null);
      })));
  });
  return el('div', { class: 'career-grid' }, el('div', { class: 'card', dataset: { layoutKey: 'skills-tools' } }, bar), comingUpCard(state, h), ...sections);
}

/* ---------- Documents (notes about your CV and cover letters) ---------- */
export function renderDocs(state, h) {
  const info = el('p', { class: 'muted' }, 'These are notes about your documents, not the files themselves, so nothing personal is stored here. Keep the real files somewhere private.');
  if (!state.docs.length) {
    return empty('No document notes yet', 'Note each version of your CV and cover letters: what changed, and where the file is. Then you always know which one you sent.',
      el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'Add a document note'));
  }
  return el('div', { class: 'career-grid' }, el('section', { class: 'card', dataset: { layoutKey: 'docs' } }, info,
    el('ul', { class: 'career-list' }, state.docs.map((d) => el('li', { class: 'career-item' },
      el('button', { type: 'button', class: 'career-item__main', onclick: () => h.onEdit('doc', d) },
        el('strong', { text: nm(state, d.title) }),
        el('span', { class: 'muted', text: [kindLabel(DOC_KINDS, d.kind), d.version].filter(Boolean).join(' \u00B7 ') }),
        d.notes ? el('span', { class: 'career-meta faint', text: nm(state, d.notes.length > 100 ? d.notes.slice(0, 100) + '…' : d.notes) }) : null),
      d.updatedOn ? el('span', { class: 'badge', text: `Updated ${fmtDay(d.updatedOn)}` }) : null)))));
}

/* ---------- Interview preparation ---------- */
export function renderPrep(state, h) {
  const done = state.questions.filter((q) => q.practised).length;
  const tools = el('section', { class: 'card stack', dataset: { layoutKey: 'prep-ai' } },
    el('h2', { class: 'card__title', text: 'Practise with Claude' }),
    el('p', { class: 'muted', text: 'Copies a prompt to paste into Claude, which will interview you and give feedback. It includes only the role and your career direction.' }),
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onCopyPrompt() }, 'Copy mock interview prompt'),
      el('button', { type: 'button', class: 'btn', onclick: () => h.onSuggestQuestions() }, `Add ${SUGGESTED_QUESTIONS.length} common questions`)));
  if (!state.questions.length) return el('div', { class: 'career-grid' }, tools, empty('No questions yet', 'Add the questions you expect, write your answer in your own words and tick them off as you practise.'));
  return el('div', { class: 'career-grid' }, tools, el('section', { class: 'card', dataset: { layoutKey: 'prep-questions' } },
    el('h2', { class: 'card__title' }, 'Your questions', el('span', { class: 'badge', text: `${done} of ${state.questions.length} practised` })),
    el('ul', { class: 'career-list' }, state.questions.map((q) => el('li', { class: 'career-item career-item--q' },
      el('label', { class: 'career-check' },
        el('input', { type: 'checkbox', checked: q.practised, 'aria-label': `Practised: ${q.question}`, onchange: (e) => h.onPractised(q.id, e.target.checked) })),
      el('button', { type: 'button', class: 'career-item__main', onclick: () => h.onEdit('question', q) },
        el('strong', { text: q.question }),
        el('span', { class: 'career-meta faint', text: q.answer ? nm(state, q.answer.length > 120 ? q.answer.slice(0, 120) + '…' : q.answer) : 'No answer written yet' })))))));
}

export const VIEWS = { applications: renderApplications, contacts: renderContacts, skills: renderSkills, docs: renderDocs, prep: renderPrep };
export { stageLabel };

/* ==========================================================================
   assistant-view.js: the Prompts tab and the Saved replies tab. Pure drawing.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { TEMPLATES, tagLabel } from './assistant-logic.js';

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/* state: { template, options, prompt, hide, showPreview, enabled } */
export function renderPrompts(state, h) {
  const picker = el('div', { class: 'grid' }, TEMPLATES.map((t) => {
    const off = t.needs.some((m) => state.enabled[m] === false);
    return el('button', { type: 'button', class: `card assist-template${state.template === t.id ? ' is-selected' : ''}`, 'aria-pressed': String(state.template === t.id), disabled: off, onclick: () => h.onPick(t.id) },
      el('strong', { text: t.label }), el('span', { class: 'muted', text: off ? 'Switch the module on in Settings to use this.' : t.description }));
  }));
  const t = TEMPLATES.find((x) => x.id === state.template);
  if (!t) return el('div', { class: 'stack' }, picker, el('p', { class: 'faint', text: 'Choose a prompt above. Daymark builds it from your own data, and nothing is sent anywhere: you copy it and paste it into Claude yourself.' }));

  const opts = (t.options || []).map((o) => {
    const sel = el('select', { class: 'select', id: `opt-${o.id}`, onchange: (e) => h.onOption(o.id, e.target.value) },
      o.choices.map(([v, label]) => el('option', { value: v, text: label, selected: (state.options[o.id] ?? o.choices[0][0]) === v })));
    return el('div', { class: 'field' }, el('label', { class: 'field__label', for: `opt-${o.id}`, text: o.label }), sel);
  });
  const toggles = (t.toggles || []).map((x) => el('label', { class: 'assist-toggle' },
    el('input', { type: 'checkbox', checked: state.options[x.id] ?? x.on, onchange: (e) => h.onOption(x.id, e.target.checked) }), el('span', { text: x.label })));

  const preview = state.hide && !state.showPreview
    ? el('p', { class: 'muted' }, 'The preview is hidden because Hide names or Hide amounts is on. ', el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: h.onShowPreview }, 'Show preview'))
    : el('pre', { class: 'assist-preview', tabindex: '0', 'aria-label': 'The prompt that will be copied', text: state.prompt });

  return el('div', { class: 'stack' }, picker,
    el('section', { class: 'card stack', dataset: { layoutKey: 'prompt' } },
      el('h2', { class: 'card__title', text: t.label }),
      ...opts, ...toggles,
      el('p', { class: 'faint', text: `Shares: ${state.shareText}. Change this in Settings, About you.` }),
      preview,
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn btn--primary', onclick: h.onCopy }, 'Copy prompt'),
        el('button', { type: 'button', class: 'btn', onclick: h.onSaveReply }, "Save Claude's reply"))));
}

export function renderNotes(state, h) {
  if (!state.notes.length) {
    return el('section', { class: 'card tasks-empty' },
      el('h2', { text: 'No saved replies yet' }),
      el('p', { class: 'muted', text: "After Claude answers, paste its reply here to keep it. You can turn the bullet points into tasks later." }),
      el('button', { type: 'button', class: 'btn btn--primary', onclick: h.onSaveReply }, "Save Claude's reply"));
  }
  return el('div', { class: 'stack' }, state.notes.map((n) => el('article', { class: 'card stack', dataset: { layoutKey: `note-${n.id}` } },
    el('div', { class: 'row row--between' },
      el('h3', { class: 'goal__title', text: state.hide ? '\u2022\u2022\u2022\u2022' : n.title }),
      el('span', { class: 'badge', text: tagLabel(n.tag) })),
    el('div', { class: 'faint', text: fmtDate(n.createdAt) }),
    state.hide ? el('p', { class: 'muted', text: 'Hidden because Hide names is on.' })
      : el('details', {}, el('summary', { text: 'Read the reply' }), el('div', { class: 'assist-note', text: n.body })),
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onCopyNote(n) }, 'Copy'),
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onTasks(n) }, 'Make tasks'),
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => h.onEditNote(n) }, 'Edit')))));
}

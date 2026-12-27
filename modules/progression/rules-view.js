/* ==========================================================================
   rules-view.js: the Rules tab. Every XP number is editable here.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { DEFAULT_SETTINGS } from '../../core/config.js';
import { RULE_FIELDS } from './progress-logic.js';
import { toast } from '../../ui/toast.js';

export function renderRules({ rules }, h) {
  const inputs = new Map();
  const groups = [...new Set(RULE_FIELDS.map((f) => f.group))];
  const error = el('p', { class: 'form-dialog__error', role: 'alert', hidden: true });

  const pledgesSwitch = el('select', { class: 'select', id: 'rulePledges' },
    el('option', { value: 'on', text: 'On', selected: rules.pledgesEnabled }), el('option', { value: 'off', text: 'Off', selected: !rules.pledgesEnabled }));

  const sections = groups.map((g) => el('section', { class: 'card stack' },
    el('h2', { class: 'card__title', text: g }),
    g === 'Pledges' ? el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'rulePledges', text: 'Pledges' }), pledgesSwitch) : null,
    RULE_FIELDS.filter((f) => f.group === g).map((f) => {
      const input = el('input', { class: 'input', id: `rule_${f.key}`, type: 'number', inputmode: 'numeric', min: String(f.min), max: String(f.max), value: String(rules[f.key]) });
      inputs.set(f.key, input);
      return el('div', { class: 'field' }, el('label', { class: 'field__label', for: input.id, text: `${f.label} (${f.min} to ${f.max})` }), input);
    })));

  async function save() {
    error.hidden = true;
    for (const f of RULE_FIELDS) {
      const v = Number(inputs.get(f.key).value);
      if (!Number.isInteger(v) || v < f.min || v > f.max) { error.textContent = `${f.label}: enter a whole number from ${f.min} to ${f.max}.`; error.hidden = false; return; }
    }
    for (const f of RULE_FIELDS) await h.settings.set(`progress.${f.key}`, Number(inputs.get(f.key).value));
    await h.settings.set('progress.pledgesEnabled', pledgesSwitch.value === 'on');
    toast('Rules saved');
    h.onSaved();
  }

  async function reset() {
    for (const f of RULE_FIELDS) await h.settings.set(`progress.${f.key}`, DEFAULT_SETTINGS.progress[f.key]);
    await h.settings.set('progress.pledgesEnabled', DEFAULT_SETTINGS.progress.pledgesEnabled);
    toast('Rules reset to the defaults');
    h.onSaved();
  }

  return el('div', { class: 'stack' },
    el('p', { class: 'muted', text: 'Changes affect new XP only. Past XP stays as recorded. Because your level is worked out from your total XP, changing the level costs will change your level straight away.' }),
    sections, error,
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'btn btn--primary', onclick: save }, 'Save rules'),
      el('button', { type: 'button', class: 'btn', onclick: reset }, 'Reset to defaults')));
}

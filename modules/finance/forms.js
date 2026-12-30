/* ==========================================================================
   forms.js: the add / edit pop-ups for Finance entries and savings goals.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { openFormDialog, field } from '../../ui/form-dialog.js';
import { amountToInput, parseAmount, formatZarReal } from '../../core/money.js';
import { TYPES, NOTE_MAX, HORIZONS } from './finance-logic.js';

const option = (value, label, selected) => el('option', { value, text: label, selected });

/* openTransactionForm({ tx?, defaults?, categories, goals, today, onSave(input), onDelete? }) */
export function openTransactionForm({ tx = null, defaults = {}, categories, goals, today, onSave, onDelete }) {
  const start = tx || defaults;
  const type = el('select', { class: 'select', id: 'txType' }, TYPES.map((t) => option(t.id, t.label, (start.type || 'expense') === t.id)));
  const amount = el('input', { class: 'input', id: 'txAmount', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'For example 250 or 1 234,50', value: start.amount ? amountToInput(start.amount) : '' });
  const date = el('input', { class: 'input', id: 'txDate', type: 'date', value: start.date || today });
  const cats = [...categories];
  if (start.type === 'expense' && start.category && !cats.includes(start.category)) cats.push(start.category);
  const category = el('select', { class: 'select', id: 'txCategory' }, cats.map((c) => option(c, c, c === (start.category || cats[0]))));
  const goal = el('select', { class: 'select', id: 'txGoal' }, goals.length
    ? goals.map((g) => option(g.id, g.title, g.id === start.goalId))
    : [option('', 'Create a savings goal first', true)]);
  const note = el('input', { class: 'input', id: 'txNote', type: 'text', maxlength: NOTE_MAX, autocomplete: 'off', placeholder: 'Optional, for example "Pick n Pay"', value: start.note || '' });

  const catField = field('Category', category);
  const goalField = field('Savings goal', goal);
  function sync() { catField.hidden = type.value !== 'expense'; goalField.hidden = type.value !== 'saving'; }
  type.addEventListener('change', sync);
  sync();

  return openFormDialog({
    title: tx ? 'Edit entry' : 'New entry', submitLabel: tx ? 'Save' : 'Add entry',
    content: el('div', { class: 'stack' }, field('Type', type), field('Amount (rand)', amount), field('Date', date), catField, goalField, field('Note', note)),
    onSave: () => onSave({ type: type.value, amount: amount.value, date: date.value, category: category.value, goalId: goal.value, note: note.value }),
    onDelete: tx ? onDelete : null,
    deleteWarning: 'Delete this entry? This cannot be undone.',
  });
}

/* openHorizonsForm({ goals: { y1, y3, y5, y10 } (cents), onSave({ y1, y3, y5, y10 }) }) */
export function openHorizonsForm({ goals, onSave }) {
  const inputs = HORIZONS.map((hz) => el('input', { class: 'input', id: `hz_${hz.id}`, type: 'text', inputmode: 'decimal', autocomplete: 'off',
    placeholder: 'To be decided', value: goals[hz.id] ? amountToInput(goals[hz.id]) : '' }));
  return openFormDialog({
    title: 'Financial goals', submitLabel: 'Save',
    content: el('div', { class: 'stack' },
      el('p', { class: 'muted', text: 'How much you want to have set aside by each point. The goals are joined: each one carries on from the one before it, so each must be higher than the last. Leave a box empty if it is still to be decided.' }),
      ...HORIZONS.map((hz, i) => field(`In ${hz.label} (rand)`, inputs[i]))),
    onSave: () => {
      const out = {};
      HORIZONS.forEach((hz, i) => {
        const raw = inputs[i].value.trim();
        if (!raw) { out[hz.id] = 0; return; }
        const cents = parseAmount(raw);
        if (!cents) throw new Error(`The ${hz.label} amount must be above zero, or leave it empty.`);
        out[hz.id] = cents;
      });
      let prev = 0, prevLabel = '';
      for (const hz of HORIZONS) {
        if (!out[hz.id]) continue;
        if (out[hz.id] <= prev) throw new Error(`The ${hz.label} goal must be higher than the ${prevLabel} goal (${formatZarReal(prev)}), because each goal carries on from the one before.`);
        prev = out[hz.id]; prevLabel = hz.label;
      }
      return onSave(out);
    },
  });
}

/* openSavingsGoalForm({ goal?, onSave(input), onDelete? }) */
export function openSavingsGoalForm({ goal = null, onSave, onDelete }) {
  const title = el('input', { class: 'input', id: 'sgTitle', type: 'text', maxlength: 60, autocomplete: 'off', placeholder: 'For example: Deckhand courses', value: goal?.title || '' });
  const target = el('input', { class: 'input', id: 'sgTarget', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Optional, for example 12 000', value: goal?.target ? amountToInput(goal.target) : '' });
  return openFormDialog({
    title: goal ? 'Edit savings goal' : 'New savings goal', submitLabel: goal ? 'Save' : 'Add goal',
    content: el('div', { class: 'stack' }, field('What are you saving for?', title), field('Target amount (rand)', target)),
    onSave: () => onSave({ title: title.value, target: target.value }),
    onDelete: goal ? onDelete : null,
    deleteWarning: goal ? `Delete "${goal.title}"? Money already set aside stays in your history and totals.` : '',
  });
}

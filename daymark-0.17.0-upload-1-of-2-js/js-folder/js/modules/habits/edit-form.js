/* ==========================================================================
   edit-form.js: the pop-up form for adding, editing and deleting a habit.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { TIMES_OF_DAY, DAY_SHORT, NAME_MAX, validateHabit } from './habits-logic.js';

/* openHabitForm({ habit?, tickCount?, onSave(input), onDelete() })
   Leave `habit` out to add a new one. Saving closes the pop-up. */
export function openHabitForm({ habit = null, tickCount = 0, onSave, onDelete }) {
  const editing = !!habit;
  const dialog = el('dialog', { class: 'modal', 'aria-labelledby': 'habitFormTitle' });

  let scheduleType = habit?.schedule.type || 'daily';
  let days = new Set(habit?.schedule.type === 'days' ? habit.schedule.days : [0, 2, 4]);

  const name = el('input', { class: 'input', id: 'habitName', type: 'text', maxlength: NAME_MAX, value: habit?.name || '', placeholder: 'For example: Walk for 20 minutes', autocomplete: 'off' });
  const time = el('select', { class: 'select', id: 'habitTime' },
    TIMES_OF_DAY.map((t) => el('option', { value: t.id, text: t.label, selected: (habit?.timeOfDay || 'anytime') === t.id })));
  const type = el('select', { class: 'select', id: 'habitType' },
    el('option', { value: 'daily', text: 'Every day', selected: scheduleType === 'daily' }),
    el('option', { value: 'days', text: 'Chosen days of the week', selected: scheduleType === 'days' }),
    el('option', { value: 'times', text: 'A number of times each week', selected: scheduleType === 'times' }));
  const times = el('select', { class: 'select', id: 'habitTimes', 'aria-label': 'Times a week' },
    [1, 2, 3, 4, 5, 6, 7].map((n) => el('option', { value: String(n), text: n === 1 ? 'Once a week' : `${n} times a week`, selected: n === (habit?.schedule.times || 3) })));

  const dayButtons = DAY_SHORT.map((label, i) => el('button', {
    type: 'button', class: 'habit-form__day', 'aria-pressed': String(days.has(i)),
    onclick: (e) => {
      if (days.has(i)) days.delete(i); else days.add(i);
      e.currentTarget.setAttribute('aria-pressed', String(days.has(i)));
    },
  }, label));
  const daysRow = el('div', { class: 'habit-form__days', role: 'group', 'aria-label': 'Days' }, dayButtons);
  const timesRow = el('div', { class: 'field' }, times);

  const error = el('p', { class: 'habit-form__error', role: 'alert', hidden: true });

  function syncSchedule() {
    scheduleType = type.value;
    daysRow.hidden = scheduleType !== 'days';
    timesRow.hidden = scheduleType !== 'times';
  }
  type.addEventListener('change', syncSchedule);
  syncSchedule();

  function showError(message) { error.textContent = message; error.hidden = !message; }

  function close() {
    if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open');
    dialog.remove();
  }

  function collect() {
    return {
      name: name.value,
      timeOfDay: time.value,
      schedule: scheduleType === 'days' ? { type: 'days', days: [...days] }
        : scheduleType === 'times' ? { type: 'times', times: Number(times.value) }
        : { type: 'daily' },
    };
  }

  const actions = el('div', { class: 'modal__actions habit-form__actions' });
  function showMainActions() {
    actions.replaceChildren(
      ...(editing ? [el('button', { type: 'button', class: 'btn btn--danger habit-form__delete', onclick: showDeleteConfirm }, 'Delete')] : []),
      el('button', { type: 'button', class: 'btn', onclick: close }, 'Cancel'),
      el('button', { type: 'submit', class: 'btn btn--primary' }, editing ? 'Save' : 'Add habit'));
  }
  function showDeleteConfirm() {
    showError('');
    actions.replaceChildren(
      el('p', { class: 'habit-form__warn', text: `Delete "${habit.name}"${tickCount ? ` and its ${tickCount} tick${tickCount === 1 ? '' : 's'}` : ''}? This cannot be undone. If unsure, download a backup first (Settings).` }),
      el('button', { type: 'button', class: 'btn', onclick: showMainActions }, 'Keep it'),
      el('button', { type: 'button', class: 'btn btn--danger habit-form__confirm-delete', onclick: async () => {
        try { await onDelete(); close(); } catch (err) { showError(err.message || 'Could not delete.'); showMainActions(); }
      } }, 'Delete for good'));
  }
  showMainActions();

  const form = el('form', { novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    const input = collect();
    const check = validateHabit(input);
    if (!check.ok) { showError(check.error); return; }
    showError('');
    try { await onSave(input); close(); } catch (err) { showError(err.message || 'Could not save.'); }
  } },
    el('h2', { class: 'modal__title', id: 'habitFormTitle', text: editing ? 'Edit habit' : 'New habit' }),
    el('div', { class: 'stack' },
      el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'habitName', text: 'Name' }), name),
      el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'habitTime', text: 'Time of day' }), time),
      el('div', { class: 'field' }, el('label', { class: 'field__label', for: 'habitType', text: 'How often' }), type, daysRow, timesRow),
      error),
    actions);

  dialog.append(form);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  name.focus();
  return dialog;
}

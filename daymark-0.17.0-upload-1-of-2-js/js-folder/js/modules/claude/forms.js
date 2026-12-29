/* ==========================================================================
   claude/forms.js: pop-ups for saved replies and for turning a reply into tasks.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { openFormDialog, field } from '../../ui/form-dialog.js';
import { TAGS, NOTE_BODY_MAX, taskCandidates } from './assistant-logic.js';

/* openNoteForm({ note?, defaults?, onSave, onDelete? }) */
export function openNoteForm({ note = null, defaults = {}, onSave, onDelete }) {
  const start = { ...defaults, ...(note || {}) };
  const title = el('input', { class: 'input', type: 'text', maxlength: 100, autocomplete: 'off', value: start.title || '', placeholder: 'For example: Weekly review, 28 Dec' });
  const tag = el('select', { class: 'select' }, TAGS.map((t) => el('option', { value: t.id, text: t.label, selected: t.id === (start.tag || 'other') })));
  const body = el('textarea', { class: 'input assist-paste', rows: 10, maxlength: NOTE_BODY_MAX, placeholder: "Paste Claude's reply here" }, start.body || '');
  return openFormDialog({
    title: note ? 'Edit saved reply' : "Save Claude's reply", submitLabel: note ? 'Save' : 'Save reply',
    content: el('div', { class: 'stack' }, field('Title', title), field('Type', tag), field('Reply', body)),
    onSave: () => onSave({ title: title.value, tag: tag.value, body: body.value }),
    onDelete: note ? onDelete : null,
    deleteWarning: note ? `Delete "${note.title}"? This cannot be undone.` : '',
  });
}

/* openTasksForm({ note, onCreate(titles) }): tick the lines to turn into tasks (Goals & Tasks). */
export function openTasksForm({ note, onCreate }) {
  const items = taskCandidates(note.body);
  const boxes = items.map((t) => el('input', { type: 'checkbox', checked: true, value: t }));
  const rows = items.map((t, i) => el('label', { class: 'assist-pick' }, boxes[i], el('span', { text: t })));
  return openFormDialog({
    title: 'Turn lines into tasks', submitLabel: 'Add tasks',
    content: items.length
      ? el('div', { class: 'stack' }, el('p', { class: 'muted', text: 'Untick anything you do not want. Tasks are added to Goals & Tasks with no due date.' }), ...rows)
      : el('p', { class: 'muted', text: 'No bullet or numbered lines were found in this reply.' }),
    submitLabel: items.length ? 'Add tasks' : 'Close',
    onSave: () => {
      const picked = boxes.filter((b) => b.checked).map((b) => b.value);
      if (items.length && !picked.length) throw new Error('Tick at least one line.');
      if (picked.length) onCreate(picked);
    },
  });
}

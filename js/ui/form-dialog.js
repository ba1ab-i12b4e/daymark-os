/* ==========================================================================
   ui/form-dialog.js: a reusable pop-up form, shared by modules.
     openFormDialog({
       title: 'New task',
       submitLabel: 'Add',            // optional
       content: <element with fields>,
       onSave: async () => { ... },   // read your fields here; throw Error('message') to show a problem
       onDelete: async () => { ... }, // optional: adds a Delete button with a double check
       deleteWarning: 'Delete "x"? This cannot be undone.'
     })
   Saving or deleting successfully closes the pop-up.
   field('Name', inputElement) wraps a control with its label.
   ========================================================================== */

import { el, uid } from '../core/utils.js';

export function field(label, control) {
  if (!control.id) control.id = uid('f');
  return el('div', { class: 'field' }, el('label', { class: 'field__label', for: control.id, text: label }), control);
}

export function openFormDialog({ title, submitLabel = 'Save', content, onSave, onDelete = null, deleteWarning = 'Delete this? This cannot be undone.' }) {
  const dialog = el('dialog', { class: 'modal' });
  const error = el('p', { class: 'form-dialog__error', role: 'alert', hidden: true });
  const actions = el('div', { class: 'modal__actions form-dialog__actions' });

  const showError = (message) => { error.textContent = message || ''; error.hidden = !message; };
  function close() {
    if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open');
    dialog.remove();
  }

  function mainActions() {
    actions.replaceChildren(
      ...(onDelete ? [el('button', { type: 'button', class: 'btn btn--danger form-dialog__delete', onclick: confirmDelete }, 'Delete')] : []),
      el('button', { type: 'button', class: 'btn', onclick: close }, 'Cancel'),
      el('button', { type: 'submit', class: 'btn btn--primary' }, submitLabel));
  }
  function confirmDelete() {
    showError('');
    actions.replaceChildren(
      el('p', { class: 'form-dialog__warn', text: deleteWarning }),
      el('button', { type: 'button', class: 'btn', onclick: mainActions }, 'Keep it'),
      el('button', { type: 'button', class: 'btn btn--danger form-dialog__confirm-delete', onclick: async () => {
        try { await onDelete(); close(); } catch (err) { showError(err.message || 'Could not delete.'); mainActions(); }
      } }, 'Delete for good'));
  }
  mainActions();

  const form = el('form', { novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    showError('');
    try { await onSave(); close(); } catch (err) { showError(err.message || 'Could not save.'); }
  } }, el('h2', { class: 'modal__title', text: title }), content, error, actions);

  dialog.append(form);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  form.querySelector('input, select, textarea')?.focus();
  return dialog;
}

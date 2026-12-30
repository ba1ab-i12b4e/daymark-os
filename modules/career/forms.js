/* ==========================================================================
   career/forms.js: the add / edit pop-ups for Career.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { openFormDialog, field } from '../../ui/form-dialog.js';
import { STAGES, CONTACT_KINDS, SKILL_STATUS, DOC_KINDS } from './career-logic.js';

const opt = (value, label, selected) => el('option', { value, text: label, selected });
const text = (id, value, ph = '', max = 100) => el('input', { class: 'input', id, type: 'text', maxlength: max, autocomplete: 'off', placeholder: ph, value: value || '' });
const day = (id, value) => el('input', { class: 'input', id, type: 'date', value: value || '' });
const area = (id, value, ph = '', max = 1000) => el('textarea', { class: 'input', id, rows: 4, maxlength: max, placeholder: ph }, value || '');
const select = (id, list, current) => el('select', { class: 'select', id }, list.map((x) => opt(x.id, x.label, x.id === current)));

/* openApplicationForm({ app?, contacts, onSave(input), onDelete? }) */
export function openApplicationForm({ app = null, contacts = [], onSave, onDelete }) {
  const company = text('apCompany', app?.company, 'For example: M/Y Horizon', 80);
  const role = text('apRole', app?.role, 'For example: Junior deckhand', 80);
  const status = select('apStatus', STAGES, app?.status || 'wishlist');
  const link = text('apLink', app?.link, 'https://…', 300);
  const location = text('apLocation', app?.location, 'For example: Antibes', 60);
  const applied = day('apApplied', app?.appliedOn);
  const follow = day('apFollow', app?.followUp);
  const contact = el('select', { class: 'select', id: 'apContact' }, opt('', 'No contact linked', !app?.contactId), contacts.map((c) => opt(c.id, c.name, c.id === app?.contactId)));
  const notes = area('apNotes', app?.notes, 'Pay, rotation, requirements, how you heard about it…');
  return openFormDialog({
    title: app ? 'Edit application' : 'New application', submitLabel: app ? 'Save' : 'Add application',
    content: el('div', { class: 'stack' }, field('Company or vessel', company), field('Role', role), field('Stage', status), field('Link to the advert', link),
      field('Location', location), field('Applied on', applied), field('Follow up on', follow), field('Contact', contact), field('Notes', notes)),
    onSave: () => onSave({ company: company.value, role: role.value, status: status.value, link: link.value, location: location.value,
      appliedOn: applied.value, followUp: follow.value, contactId: contact.value, notes: notes.value }),
    onDelete: app ? onDelete : null,
    deleteWarning: app ? `Delete the application to ${app.company}? This cannot be undone.` : '',
  });
}

/* openContactForm({ contact?, onSave, onDelete? }) */
export function openContactForm({ contact = null, onSave, onDelete }) {
  const name = text('ctName', contact?.name, 'Full name', 60);
  const kind = select('ctKind', CONTACT_KINDS, contact?.kind || 'agent');
  const org = text('ctOrg', contact?.org, 'Agency or vessel', 80);
  const phone = text('ctPhone', contact?.phone, '', 30);
  const email = text('ctEmail', contact?.email, '', 100);
  const last = day('ctLast', contact?.lastContact);
  const follow = day('ctFollow', contact?.followUp);
  const notes = area('ctNotes', contact?.notes, 'How you met, what they said, what to ask next…');
  return openFormDialog({
    title: contact ? 'Edit contact' : 'New contact', submitLabel: contact ? 'Save' : 'Add contact',
    content: el('div', { class: 'stack' }, field('Name', name), field('Type', kind), field('Agency or vessel', org), field('Phone', phone), field('Email', email),
      field('Last in touch', last), field('Get in touch again on', follow), field('Notes', notes)),
    onSave: () => onSave({ name: name.value, kind: kind.value, org: org.value, phone: phone.value, email: email.value, lastContact: last.value, followUp: follow.value, notes: notes.value }),
    onDelete: contact ? onDelete : null,
    deleteWarning: contact ? `Delete ${contact.name}? Applications that mention them are kept.` : '',
  });
}

/* openSkillForm({ skill?, onSave, onDelete? }) */
export function openSkillForm({ skill = null, onSave, onDelete }) {
  const title = text('skTitle', skill?.title, 'For example: STCW Basic Safety Training', 80);
  const status = select('skStatus', SKILL_STATUS, skill?.status || 'want');
  const issued = day('skIssued', skill?.issued);
  const expires = day('skExpires', skill?.expires);
  const notes = area('skNotes', skill?.notes, 'Provider, cost, certificate number…', 300);
  return openFormDialog({
    title: skill ? 'Edit certificate or skill' : 'New certificate or skill', submitLabel: skill ? 'Save' : 'Add',
    content: el('div', { class: 'stack' }, field('Name', title), field('Where you are with it', status), field('Issued on', issued), field('Expires on', expires), field('Notes', notes)),
    onSave: () => onSave({ title: title.value, status: status.value, issued: issued.value, expires: expires.value, notes: notes.value }),
    onDelete: skill ? onDelete : null,
    deleteWarning: skill ? `Delete "${skill.title}"? This cannot be undone.` : '',
  });
}

/* openDocForm({ doc?, onSave, onDelete? }): a note about a document. No file is stored. */
export function openDocForm({ doc = null, onSave, onDelete }) {
  const title = text('dcTitle', doc?.title, 'For example: Deckhand CV', 80);
  const kind = select('dcKind', DOC_KINDS, doc?.kind || 'cv');
  const version = text('dcVersion', doc?.version, 'For example: v3, with sea-time section', 60);
  const updated = day('dcUpdated', doc?.updatedOn);
  const notes = area('dcNotes', doc?.notes, 'Where the file lives, what changed, who has seen it…');
  return openFormDialog({
    title: doc ? 'Edit document note' : 'New document note', submitLabel: doc ? 'Save' : 'Add',
    content: el('div', { class: 'stack' }, field('Name', title), field('Type', kind), field('Version', version), field('Last updated', updated), field('Notes', notes)),
    onSave: () => onSave({ title: title.value, kind: kind.value, version: version.value, updatedOn: updated.value, notes: notes.value }),
    onDelete: doc ? onDelete : null,
    deleteWarning: doc ? `Delete the note "${doc.title}"? This cannot be undone.` : '',
  });
}

/* openQuestionForm({ q?, onSave, onDelete? }) */
export function openQuestionForm({ q = null, onSave, onDelete }) {
  const question = text('iqQuestion', q?.question, 'For example: Why do you want to work on yachts?', 200);
  const answer = area('iqAnswer', q?.answer, 'Write your answer in your own words. Aim for 30 to 60 seconds when spoken.', 1500);
  return openFormDialog({
    title: q ? 'Edit question' : 'New question', submitLabel: q ? 'Save' : 'Add question',
    content: el('div', { class: 'stack' }, field('Question', question), field('Your answer', answer)),
    onSave: () => onSave({ question: question.value, answer: answer.value, practised: q?.practised }),
    onDelete: q ? onDelete : null,
    deleteWarning: 'Delete this question? This cannot be undone.',
  });
}

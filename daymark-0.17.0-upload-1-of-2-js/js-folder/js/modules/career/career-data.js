/* ==========================================================================
   career-data.js: saving and loading Career data (through ctx.db).
   Stores (created by migration 6), all keyed by id:
     applications  { id, company, role, link, location, status, appliedOn, followUp, contactId, notes, createdAt, updatedAt }
     contacts      { id, name, kind, org, phone, email, lastContact, followUp, notes, createdAt }
     skills        { id, title, status, issued, expires, notes, createdAt }
     careerdocs    { id, title, kind, version, updatedOn, notes, createdAt }
     interviewqs   { id, question, answer, practised, createdAt }
   ========================================================================== */

import { uid, todayISO } from '../../core/utils.js';
import { validateApplication, validateContact, validateSkill, validateDoc, validateQuestion } from './career-logic.js';

const now = () => new Date().toISOString();
const KINDS = {
  application: { store: 'applications', prefix: 'app',   validate: validateApplication, gone: 'That application no longer exists.' },
  contact:     { store: 'contacts',     prefix: 'cont',  validate: validateContact,     gone: 'That contact no longer exists.' },
  skill:       { store: 'skills',       prefix: 'skill', validate: validateSkill,       gone: 'That item no longer exists.' },
  doc:         { store: 'careerdocs',   prefix: 'cdoc',  validate: validateDoc,         gone: 'That document no longer exists.' },
  question:    { store: 'interviewqs',  prefix: 'iq',    validate: validateQuestion,    gone: 'That question no longer exists.' },
};
const byCreated = (a, b) => String(a.createdAt).localeCompare(String(b.createdAt));

export async function loadAll(db) {
  const [applications, contacts, skills, docs, questions] = await Promise.all(
    ['applications', 'contacts', 'skills', 'careerdocs', 'interviewqs'].map((s) => db.getAll(s)));
  return {
    applications: applications.sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt))),
    contacts: contacts.sort((a, b) => a.name.localeCompare(b.name)),
    skills: skills.sort(byCreated), docs: docs.sort(byCreated), questions: questions.sort(byCreated),
  };
}

export async function add(db, kind, input) {
  const k = KINDS[kind];
  const r = k.validate(input);
  if (!r.ok) throw new Error(r.error);
  const rec = { id: uid(k.prefix), ...r.value, createdAt: now(), ...(kind === 'application' ? { updatedAt: now() } : {}) };
  if (kind === 'application' && rec.status !== 'wishlist' && !rec.appliedOn) rec.appliedOn = todayISO();
  await db.put(k.store, rec);
  return rec;
}

export async function update(db, kind, id, input) {
  const k = KINDS[kind];
  const old = await db.get(k.store, id);
  if (!old) throw new Error(k.gone);
  const r = k.validate({ ...old, ...input });
  if (!r.ok) throw new Error(r.error);
  const rec = { ...old, ...r.value, ...(kind === 'application' ? { updatedAt: now() } : {}) };
  await db.put(k.store, rec);
  return rec;
}

/* Moving to any stage after the wishlist fills in the applied date if it is empty. */
export async function moveApplication(db, id, status) {
  const old = await db.get('applications', id);
  if (!old) throw new Error(KINDS.application.gone);
  return update(db, 'application', id, { status, appliedOn: old.appliedOn || (status === 'wishlist' ? '' : todayISO()) });
}

/* Deleting a contact keeps the applications that mentioned it (the link is cleared). */
export async function remove(db, kind, id) {
  const k = KINDS[kind];
  const old = await db.get(k.store, id);
  if (!old) return null;
  await db.remove(k.store, id);
  if (kind === 'contact') {
    for (const a of await db.getAll('applications')) if (a.contactId === id) await db.put('applications', { ...a, contactId: '' });
  }
  return old;
}

export async function togglePractised(db, id, practised) {
  const q = await db.get('interviewqs', id);
  if (!q) throw new Error(KINDS.question.gone);
  await db.put('interviewqs', { ...q, practised: !!practised });
}

/* Adds suggested items that are not there yet (by name). Returns how many were added. */
export async function addSuggestions(db, kind, titles) {
  const k = KINDS[kind];
  const existing = new Set((await db.getAll(k.store)).map((x) => (x.title || x.question).toLowerCase()));
  let n = 0;
  for (const t of titles) {
    if (existing.has(t.toLowerCase())) continue;
    await add(db, kind, kind === 'skill' ? { title: t, status: 'want' } : { question: t });
    n++;
  }
  return n;
}

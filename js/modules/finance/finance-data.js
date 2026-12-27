/* ==========================================================================
   finance-data.js: saving and loading Finance data (through ctx.db).
   Stores (created by migration 5):
     transactions  { id, type, amount (cents), date, category, note, goalId, createdAt }
     budgets       { category, amount (cents) }           keyed by category name
     savingsgoals  { id, title, target (cents, 0 = none), createdAt }
   ========================================================================== */

import { uid } from '../../core/utils.js';
import { validateTransaction, validateSavingsGoal } from './finance-logic.js';

const now = () => new Date().toISOString();

export async function loadAll(db) {
  const [transactions, budgets, goals] = await Promise.all([db.getAll('transactions'), db.getAll('budgets'), db.getAll('savingsgoals')]);
  return { transactions, budgets, goals: goals.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))) };
}

const goalIds = async (db) => (await db.getAll('savingsgoals')).map((g) => g.id);

export async function addTransaction(db, input) {
  const r = validateTransaction(input, { goalIds: await goalIds(db) });
  if (!r.ok) throw new Error(r.error);
  const t = { id: uid('tx'), ...r.value, createdAt: now() };
  await db.put('transactions', t);
  return t;
}

export async function updateTransaction(db, id, input) {
  const old = await db.get('transactions', id);
  if (!old) throw new Error('That entry no longer exists.');
  // keep an old goal link even if that goal was deleted, as long as the type stays "saving"
  const ids = await goalIds(db);
  if (old.type === 'saving' && old.goalId && input.type === 'saving' && input.goalId === old.goalId) ids.push(old.goalId);
  const r = validateTransaction(input, { goalIds: ids });
  if (!r.ok) throw new Error(r.error);
  const t = { ...old, ...r.value };
  await db.put('transactions', t);
  return { old, entry: t };
}

export async function deleteTransaction(db, id) {
  const old = await db.get('transactions', id);
  if (old) await db.remove('transactions', id);
  return old;
}

export async function setBudget(db, category, cents) {
  if (!cents || cents < 1) { await db.remove('budgets', category); return; }
  await db.put('budgets', { category, amount: Math.round(cents) });
}
export const removeBudget = (db, category) => db.remove('budgets', category);

export async function addSavingsGoal(db, input) {
  const r = validateSavingsGoal(input);
  if (!r.ok) throw new Error(r.error);
  const g = { id: uid('save'), ...r.value, createdAt: now() };
  await db.put('savingsgoals', g);
  return g;
}
export async function updateSavingsGoal(db, id, input) {
  const old = await db.get('savingsgoals', id);
  if (!old) throw new Error('That goal no longer exists.');
  const r = validateSavingsGoal(input);
  if (!r.ok) throw new Error(r.error);
  const g = { ...old, ...r.value };
  await db.put('savingsgoals', g);
  return g;
}
/* Deleting a goal keeps its savings entries (they stay in your history and totals). */
export const deleteSavingsGoal = (db, id) => db.remove('savingsgoals', id);

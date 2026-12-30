/* ==========================================================================
   finance-logic.js: Finance rules and calculations. No screens, no storage.
   Money is always whole cents (see core/money.js).
   ========================================================================== */

import { parseAmount } from '../../core/money.js';
import { weekStart } from '../../core/insights.js';

export { parseAmount };
export const NOTE_MAX = 100;
export const LABEL_MAX = 30;
export const TYPES = [
  { id: 'expense', label: 'Money out' },
  { id: 'income',  label: 'Money in' },
  { id: 'saving',  label: 'Set aside' },
];
export const typeLabel = (id) => TYPES.find((t) => t.id === id)?.label || id;
export const INCOME_LABEL = 'Income';

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + 'T12:00:00').getTime());

/* input: { type, amount (text or cents), date, category, note, goalId } -> { ok, value } or { ok:false, error } */
export function validateTransaction(input, { goalIds = [] } = {}) {
  const type = TYPES.some((t) => t.id === input.type) ? input.type : '';
  if (!type) return { ok: false, error: 'Choose money in, money out or set aside.' };
  const cents = typeof input.amount === 'number' ? Math.round(input.amount) : parseAmount(String(input.amount ?? ''));
  if (!cents || cents < 1) return { ok: false, error: 'Type an amount above zero, for example 250 or 1 234,50.' };
  if (!isDate(input.date || '')) return { ok: false, error: 'Choose a date.' };
  const note = String(input.note || '').trim().slice(0, NOTE_MAX);
  let category = '', goalId = '';
  if (type === 'expense') {
    category = String(input.category || '').trim();
    if (!category) return { ok: false, error: 'Choose a category.' };
    if (category.length > LABEL_MAX) return { ok: false, error: `Keep the category under ${LABEL_MAX} characters.` };
  } else if (type === 'income') {
    category = INCOME_LABEL;
  } else {
    goalId = String(input.goalId || '');
    if (!goalIds.includes(goalId)) return { ok: false, error: 'Choose a savings goal. Create one on the Savings tab first.' };
    category = 'Savings';
  }
  return { ok: true, value: { type, amount: cents, date: input.date, category, note, goalId } };
}

export function validateSavingsGoal(input) {
  const title = String(input.title || '').trim();
  if (!title) return { ok: false, error: 'Give the goal a name.' };
  if (title.length > 60) return { ok: false, error: 'Keep the name under 60 characters.' };
  const raw = String(input.target ?? '').trim();
  let target = 0;
  if (raw) { target = parseAmount(raw); if (!target) return { ok: false, error: 'The target must be an amount above zero, or leave it empty.' }; }
  return { ok: true, value: { title, target } };
}

export function validateCategory(label, existing) {
  const t = String(label || '').trim();
  if (!t) return { ok: false, error: 'Type a category name.' };
  if (t.length > LABEL_MAX) return { ok: false, error: `Keep it under ${LABEL_MAX} characters.` };
  if (existing.some((c) => c.toLowerCase() === t.toLowerCase())) return { ok: false, error: 'You already have that category.' };
  if (existing.length >= 30) return { ok: false, error: 'That is plenty of categories already (30 is the limit).' };
  return { ok: true, value: t };
}

/* ---------- Long-term goals ---------- */
export const HORIZONS = [
  { id: 'y1',  years: 1,  label: '1 year' },
  { id: 'y3',  years: 3,  label: '3 years' },
  { id: 'y5',  years: 5,  label: '5 years' },
  { id: 'y10', years: 10, label: '10 years' },
];

/* How far total savings have come toward a target. target 0 = not decided yet.
   perMonth = what it would take, from today, to get there on time. */
export function horizonStatus(saved, target, years) {
  if (!target) return { decided: false };
  const remaining = Math.max(0, target - saved);
  return { decided: true, pct: Math.min(100, Math.floor((saved / target) * 100)), remaining, reached: saved >= target, perMonth: Math.ceil(remaining / (years * 12)) };
}

/* The goals are JOINED: one running total (everything set aside), and each goal
   carries on from the one before it. Reach R100 000 and the 3 year goal starts from
   there. A goal left at 0 is "to be decided" and is skipped over. */
export function goalLadder(saved, targets) {
  const stages = [];
  let from = 0, currentId = null;
  for (const hz of HORIZONS) {
    const target = targets[hz.id] || 0;
    if (!target) { stages.push({ ...hz, decided: false, from }); continue; }
    const reached = saved >= target;
    const span = target - from;
    const pct = reached ? 100 : (saved <= from || span <= 0 ? 0 : Math.floor(((saved - from) / span) * 100));
    const remaining = Math.max(0, target - saved);
    if (!reached && !currentId) currentId = hz.id;
    stages.push({ ...hz, decided: true, from, target, reached, pct, remaining, perMonth: Math.ceil(remaining / (hz.years * 12)) });
    from = Math.max(from, target);
  }
  const decided = stages.filter((s) => s.decided);
  const end = decided.length ? decided[decided.length - 1].target : 0;
  const markers = end ? decided.map((s) => ({ id: s.id, label: `${s.years}y`, at: Math.round((s.target / end) * 100) })) : [];
  return { stages, currentId, end, overallPct: end ? Math.min(100, Math.floor((saved / end) * 100)) : 0, markers, allReached: !!end && saved >= end };
}

/* ---------- Budgets ---------- */

/* spent vs budget -> { state: 'ok' | 'near' | 'over', pct, remaining } (remaining may be negative) */
export function budgetStatus(spent, budget) {
  const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  return { state: spent > budget ? 'over' : pct >= 80 ? 'near' : 'ok', pct, remaining: budget - spent };
}

/* ---------- Lists ---------- */

/* Entries of one month, newest first, grouped by day: [{ date, items: [...] }] */
export function groupByDay(transactions) {
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt).localeCompare(String(a.createdAt)));
  const groups = [];
  for (const t of sorted) {
    const g = groups[groups.length - 1];
    if (g && g.date === t.date) g.items.push(t); else groups.push({ date: t.date, items: [t] });
  }
  return groups;
}

/* Money saved per goal. */
export function savedPerGoal(transactions) {
  const map = new Map();
  for (const t of transactions) if (t.type === 'saving') map.set(t.goalId, (map.get(t.goalId) || 0) + t.amount);
  return map;
}

export { weekStart };

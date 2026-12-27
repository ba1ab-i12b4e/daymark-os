/* ==========================================================================
   insights.js: read-only calculations shared by more than one module.
   Levels, pledge status and goal progress are shown in several places (their
   own module and the Dashboard), so the rules live here once. Modules import
   from core, never from each other.
   No screens and no storage in this file: plain functions only.
   ========================================================================== */

import { todayISO } from './utils.js';

/* ---------- Dates ---------- */
function parse(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(iso, n) { const d = parse(iso); d.setDate(d.getDate() + n); return todayISO(d); }
export function weekStart(iso) { return addDays(iso, -((parse(iso).getDay() + 6) % 7)); }
export const localDate = (isoDateTime) => todayISO(new Date(isoDateTime));

/* ---------- Levels ---------- */
export const RANKS = ['Amateur', 'Beginner', 'Apprentice', 'Intermediate', 'Skilled', 'Expert', 'Veteran', 'Elite', 'Master', 'Legend'];

/* Total XP needed to REACH a level. Level 1 starts at 0.
   rules = { levelBase, levelStep } (from settings.progress). */
export function xpToReach(level, rules) {
  const n = level - 1;
  return rules.levelBase * n + (rules.levelStep * n * (n + 1)) / 2;
}

export function rankFor(level) { return RANKS[Math.min(Math.max(level, 1), RANKS.length) - 1]; }

/* ledger = the list of XP records. The total is never below 0. */
export function totalXp(ledger) {
  return Math.max(0, ledger.reduce((sum, e) => sum + e.amount, 0));
}

export function levelInfo(total, rules) {
  let level = 1;
  while (xpToReach(level + 1, rules) <= total) level++;
  const start = xpToReach(level, rules);
  const next = xpToReach(level + 1, rules);
  return { level, rank: rankFor(level), total, start, next, into: total - start, needed: next - start, pct: Math.round(((total - start) / (next - start)) * 100) };
}

/* ---------- Pledges ---------- */

/* Tasks completed for a "tasks" pledge, counted from the XP history. */
export function pledgeCount(pledge, ledger) {
  if (pledge.type !== 'tasks') return 0;
  const from = localDate(pledge.createdAt);
  return ledger.filter((e) => e.source === 'task' && e.date >= from && e.date <= pledge.deadline).length;
}

/* phase: 'open' (running), 'met' (tasks pledge reached its target), 'due' (deadline passed, waiting for a decision) */
export function pledgePhase(pledge, ledger, today) {
  if (pledge.type === 'tasks') {
    const count = pledgeCount(pledge, ledger);
    if (count >= pledge.target) return { phase: 'met', count };
    return { phase: today > pledge.deadline ? 'due' : 'open', count };
  }
  return { phase: today > pledge.deadline ? 'due' : 'open', count: 0 };
}

/* ---------- Goals ---------- */

/* A milestone WITH tasks is complete when all its tasks are done; one without is ticked by hand. */
export function milestoneState(milestone, tasks) {
  const mine = tasks.filter((t) => t.milestoneId === milestone.id);
  if (mine.length) {
    const done = mine.filter((t) => t.doneAt).length;
    return { hasTasks: true, done: done === mine.length, tasksDone: done, tasksTotal: mine.length };
  }
  return { hasTasks: false, done: !!milestone.doneAt, tasksDone: 0, tasksTotal: 0 };
}

/* Steps = every milestone + every task linked to the goal but to no milestone. */
export function goalProgress(goal, milestones, tasks) {
  const ms = milestones.filter((m) => m.goalId === goal.id);
  const loose = tasks.filter((t) => t.goalId === goal.id && !t.milestoneId);
  const total = ms.length + loose.length;
  const done = ms.filter((m) => milestoneState(m, tasks).done).length + loose.filter((t) => t.doneAt).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, complete: total > 0 && done === total };
}

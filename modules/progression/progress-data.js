/* ==========================================================================
   progress-data.js: saving and loading XP, pledges and achievements.
   The only Progress file that talks to the database (through ctx.db).

   Stores (created by migration 4), all keyed by `id`:
     xp            { id, at, date, amount, source, ref, label, tag }
     pledges       { id, title, type, target, stake, deadline, status, createdAt, resolvedAt, excusedAt, xpChange }
     achievements  { id, unlockedAt }
   ========================================================================== */

import { uid, todayISO } from '../../core/utils.js';
import {
  baseXp, capFor, earnedToday, lostThisWeek, totalXp, lossAmount, validatePledge, pledgePhase, ACHIEVEMENTS, buildStats,
  mercyAvailable, canCancel,
} from './progress-logic.js';

const now = () => new Date().toISOString();
const byAt = (a, b) => String(a.at).localeCompare(String(b.at));

export async function loadAll(db) {
  const [ledger, pledges, achievements] = await Promise.all([db.getAll('xp'), db.getAll('pledges'), db.getAll('achievements')]);
  return { ledger: ledger.sort(byAt), pledges: pledges.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))), achievements };
}

/* Records XP for something done. Each `id` is recorded only once.
   Daily limits are applied here: the amount may be reduced, even to 0. */
export async function awardXp(db, rules, { id, source, ref, label, size = null, today = todayISO() }) {
  if (await db.get('xp', id)) return null;
  const ledger = await db.getAll('xp');
  const room = Math.max(0, capFor(rules, source) - earnedToday(ledger, source, today));
  const amount = Math.min(baseXp(rules, source, size), room);
  const entry = { id, at: now(), date: today, amount, source, ref, label, tag: size || null };
  await db.put('xp', entry);
  return entry;
}

/* Takes back the XP of something that was un-done. */
export async function revokeXp(db, id) {
  const entry = await db.get('xp', id);
  if (!entry) return null;
  await db.remove('xp', id);
  return entry;
}

/* ---------- Pledges ---------- */

export async function addPledge(db, rules, input, today = todayISO()) {
  const pledges = await db.getAll('pledges');
  const result = validatePledge(input, { today, rules, activeCount: pledges.filter((p) => p.status === 'active').length });
  if (!result.ok) throw new Error(result.error);
  const pledge = { id: uid('pledge'), ...result.value, status: 'active', createdAt: now(), resolvedAt: null, excusedAt: null, xpChange: 0 };
  await db.put('pledges', pledge);
  return pledge;
}

export async function cancelPledge(db, id) {
  const p = await db.get('pledges', id);
  if (!p || p.status !== 'active') throw new Error('That pledge is not active.');
  if (!canCancel(p, Date.now())) throw new Error('A pledge can only be cancelled in its first 10 minutes.');
  await db.remove('pledges', id);
}

/* Settles an active pledge.
     outcome 'won'     the promise was kept: you gain the stake again
     outcome 'lost'    it was missed: you lose the stake (within the weekly cap and your XP)
     outcome 'excused' "Life happened": cancelled, no change (one per month)
   Returns { pledge, entry }. */
export async function settlePledge(db, rules, id, outcome, today = todayISO()) {
  const pledge = await db.get('pledges', id);
  if (!pledge || pledge.status !== 'active') throw new Error('That pledge is already settled.');
  const [ledger, pledges] = await Promise.all([db.getAll('xp'), db.getAll('pledges')]);
  const phase = pledgePhase(pledge, ledger, today).phase;
  let entry = null;
  let status = outcome;

  if (outcome === 'won') {
    if (pledge.type === 'tasks' && phase !== 'met') throw new Error('The task target has not been reached yet.');
    entry = { id: `pledge:${id}:win`, at: now(), date: today, amount: pledge.stake, source: 'pledge', ref: id, label: `Pledge kept: ${pledge.title}`, tag: null };
  } else if (outcome === 'lost') {
    if (phase === 'open') throw new Error('A pledge can only be missed after its deadline.');
    if (phase === 'met') throw new Error('That pledge was met. Claim the win instead.');
    const amount = lossAmount(pledge, ledger, rules, today);
    entry = { id: `pledge:${id}:loss`, at: now(), date: today, amount: -amount, source: 'pledge', ref: id, label: `Pledge missed: ${pledge.title}`, tag: null };
  } else if (outcome === 'excused') {
    if (phase === 'open') throw new Error('Wait until the deadline has passed.');
    if (phase === 'met') throw new Error('That pledge was met. Claim the win instead.');
    if (!mercyAvailable(pledges, today)) throw new Error('You have already used this month\'s "Life happened" token.');
  } else {
    throw new Error('Unknown outcome.');
  }

  if (entry && !(await db.get('xp', entry.id))) await db.put('xp', entry);
  const updated = { ...pledge, status, resolvedAt: now(), excusedAt: outcome === 'excused' ? now() : null, xpChange: entry ? entry.amount : 0 };
  await db.put('pledges', updated);
  return { pledge: updated, entry };
}

/* ---------- Achievements ---------- */

/* Unlocks anything newly earned. Unlocked achievements are permanent, even if XP later drops. */
export async function unlockAchievements(db, today = todayISO()) {
  const { ledger, pledges, achievements } = await loadAll(db);
  const have = new Set(achievements.map((a) => a.id));
  const stats = buildStats(ledger, pledges, today);
  const fresh = ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.check(stats));
  for (const a of fresh) await db.put('achievements', { id: a.id, unlockedAt: now() });
  return fresh;
}

export { totalXp, lostThisWeek };

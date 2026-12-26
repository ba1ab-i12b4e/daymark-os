/* ==========================================================================
   progress-logic.js: the rules of Progress. No screens, no storage.

   XP is a HISTORY (ledger): every gain or loss is one record. Your total XP is
   the sum of the history (never below 0), and your level is worked out from
   the total. So levels can rise AND fall, and nothing is ever "stuck".

   Each source of XP is recorded once (its record has a fixed id such as
   "task:abc"), so ticking, un-ticking and ticking again cannot farm points.
   ========================================================================== */

import { todayISO } from '../../core/utils.js';

export const RANKS = ['Amateur', 'Beginner', 'Apprentice', 'Intermediate', 'Skilled', 'Expert', 'Veteran', 'Elite', 'Master', 'Legend'];
export const STAKES = [25, 50, 100, 200];
export const MAX_ACTIVE_PLEDGES = 3;
export const CANCEL_WINDOW_MS = 10 * 60 * 1000;   // a new pledge can be cancelled, free, for 10 minutes
export const PLEDGE_TITLE_MAX = 100;
export const HISTORY_LIMIT = 100;

/* The settings the Rules tab edits: key in settings.progress.<key>, label, limits. */
export const RULE_FIELDS = [
  { key: 'habitXp',      label: 'Habit tick',                     min: 0,  max: 500,  group: 'Earning XP' },
  { key: 'taskSmallXp',  label: 'Small task',                     min: 0,  max: 500,  group: 'Earning XP' },
  { key: 'taskMediumXp', label: 'Medium task',                    min: 0,  max: 500,  group: 'Earning XP' },
  { key: 'taskBigXp',    label: 'Big task',                       min: 0,  max: 500,  group: 'Earning XP' },
  { key: 'milestoneXp',  label: 'Milestone reached',              min: 0,  max: 2000, group: 'Earning XP' },
  { key: 'goalXp',       label: 'Goal achieved',                  min: 0,  max: 5000, group: 'Earning XP' },
  { key: 'capHabits',    label: 'Most habit XP in one day',       min: 10, max: 5000, group: 'Daily limits' },
  { key: 'capTasks',     label: 'Most task XP in one day',        min: 10, max: 5000, group: 'Daily limits' },
  { key: 'levelBase',    label: 'Level cost: starting amount',    min: 20, max: 2000, group: 'Levels' },
  { key: 'levelStep',    label: 'Level cost: extra per level',    min: 0,  max: 500,  group: 'Levels' },
  { key: 'weeklyLossCap', label: 'Most XP pledges can take per week', min: 0, max: 5000, group: 'Pledges' },
];

/* ---------- Dates (small copies; modules never import each other) ---------- */
function parse(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(iso, n) { const d = parse(iso); d.setDate(d.getDate() + n); return todayISO(d); }
export function weekStart(iso) { return addDays(iso, -((parse(iso).getDay() + 6) % 7)); }
export function monthOf(iso) { return String(iso).slice(0, 7); }
export const localDate = (isoDateTime) => todayISO(new Date(isoDateTime));

/* ---------- Rules ---------- */

/* Reads the numbers from settings, e.g. rulesFrom((p) => settings.get(p)) */
export function rulesFrom(get) {
  const r = { pledgesEnabled: get('progress.pledgesEnabled') !== false };
  for (const f of RULE_FIELDS) r[f.key] = get(`progress.${f.key}`);
  return r;
}

export function baseXp(rules, source, size) {
  if (source === 'habit') return rules.habitXp;
  if (source === 'milestone') return rules.milestoneXp;
  if (source === 'goal') return rules.goalXp;
  if (source === 'task') return size === 'small' ? rules.taskSmallXp : size === 'big' ? rules.taskBigXp : rules.taskMediumXp;
  return 0;
}
export const capFor = (rules, source) => (source === 'habit' ? rules.capHabits : source === 'task' ? rules.capTasks : Infinity);

/* ---------- Levels ---------- */

/* Total XP needed to REACH a level. Level 1 starts at 0. */
export function xpToReach(level, rules) {
  const n = level - 1;
  return rules.levelBase * n + (rules.levelStep * n * (n + 1)) / 2;
}

export function rankFor(level) { return RANKS[Math.min(Math.max(level, 1), RANKS.length) - 1]; }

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

/* ---------- Reading the history ---------- */

export const sumAmounts = (entries) => entries.reduce((s, e) => s + e.amount, 0);
export const todaysXp = (ledger, today) => sumAmounts(ledger.filter((e) => e.date === today));
export const weeksXp = (ledger, today) => { const ws = weekStart(today); return sumAmounts(ledger.filter((e) => e.date >= ws)); };

/* XP already earned today from one source (for the daily limits). */
export function earnedToday(ledger, source, today) {
  return ledger.filter((e) => e.source === source && e.date === today && e.amount > 0).reduce((s, e) => s + e.amount, 0);
}

/* How much XP pledges have taken this week. */
export function lostThisWeek(ledger, today) {
  const ws = weekStart(today);
  return -ledger.filter((e) => e.source === 'pledge' && e.amount < 0 && e.date >= ws).reduce((s, e) => s + e.amount, 0);
}

/* ---------- Pledges ---------- */

export function validatePledge(input, { today, rules, activeCount }) {
  if (!rules.pledgesEnabled) return { ok: false, error: 'Pledges are switched off in Rules.' };
  if (activeCount >= MAX_ACTIVE_PLEDGES) return { ok: false, error: `You can have ${MAX_ACTIVE_PLEDGES} active pledges at a time.` };
  const type = input.type === 'tasks' ? 'tasks' : 'manual';
  let title = String(input.title ?? '').trim().replace(/\s+/g, ' ');
  let target = null;
  if (type === 'tasks') {
    target = Number(input.target);
    if (!Number.isInteger(target) || target < 1 || target > 100) return { ok: false, error: 'Choose between 1 and 100 tasks.' };
    if (!title) title = `Complete ${target} task${target === 1 ? '' : 's'}`;
  }
  if (!title) return { ok: false, error: 'Describe what you promise to do.' };
  if (title.length > PLEDGE_TITLE_MAX) return { ok: false, error: `Keep it under ${PLEDGE_TITLE_MAX + 1} characters.` };
  const stake = Number(input.stake);
  if (!STAKES.includes(stake)) return { ok: false, error: 'Choose a stake.' };
  const deadline = String(input.deadline || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(parse(deadline).getTime())) return { ok: false, error: 'Choose a deadline.' };
  if (deadline < today) return { ok: false, error: 'The deadline cannot be in the past.' };
  return { ok: true, value: { title, type, target, stake, deadline } };
}

/* Tasks completed for a "tasks" pledge: counted from the XP history, between
   the day the pledge was made and its deadline. */
export function pledgeCount(pledge, ledger) {
  if (pledge.type !== 'tasks') return 0;
  const from = localDate(pledge.createdAt);
  return ledger.filter((e) => e.source === 'task' && e.date >= from && e.date <= pledge.deadline).length;
}

/* What can be done with an active pledge right now.
     phase: 'open'    still running
            'met'     tasks pledge already reached its target: can be claimed
            'due'     deadline has passed and it was not met: waiting for your decision */
export function pledgePhase(pledge, ledger, today) {
  if (pledge.type === 'tasks') {
    const count = pledgeCount(pledge, ledger);
    if (count >= pledge.target) return { phase: 'met', count };
    return { phase: today > pledge.deadline ? 'due' : 'open', count };
  }
  return { phase: today > pledge.deadline ? 'due' : 'open', count: 0 };
}

export const canCancel = (pledge, nowMs) => nowMs - new Date(pledge.createdAt).getTime() <= CANCEL_WINDOW_MS;

/* One "Life happened" token per calendar month. */
export function mercyAvailable(pledges, today) {
  return !pledges.some((p) => p.status === 'excused' && p.excusedAt && monthOf(localDate(p.excusedAt)) === monthOf(today));
}

/* What a missed pledge would actually cost: the stake, limited by the weekly cap and by your XP. */
export function lossAmount(pledge, ledger, rules, today) {
  if (!rules.pledgesEnabled) return 0;
  const room = Math.max(0, rules.weeklyLossCap - lostThisWeek(ledger, today));
  return Math.max(0, Math.min(pledge.stake, room, totalXp(ledger)));
}

/* ---------- Achievements ---------- */

export function buildStats(ledger, pledges, today) {
  const count = (source) => ledger.filter((e) => e.source === source).length;
  const activeDays = new Map();   // week -> Set of dates with any activity
  for (const e of ledger) {
    if (e.source === 'pledge') continue;
    const w = weekStart(e.date);
    if (!activeDays.has(w)) activeDays.set(w, new Set());
    activeDays.get(w).add(e.date);
  }
  return {
    total: ledger.length,
    habits: count('habit'), tasks: count('task'), milestones: count('milestone'), goals: count('goal'),
    bigTasks: ledger.filter((e) => e.source === 'task' && e.tag === 'big').length,
    pledgesWon: pledges.filter((p) => p.status === 'won').length,
    busiestWeek: Math.max(0, ...[...activeDays.values()].map((s) => s.size)),
    totalXp: totalXp(ledger),
  };
}

export const ACHIEVEMENTS = [
  { id: 'first_xp',     name: 'First steps',     text: 'Earn your first XP.',                       check: (s) => s.total >= 1 },
  { id: 'habit_10',     name: 'Habit forming',   text: 'Tick habits 10 times.',                     check: (s) => s.habits >= 10 },
  { id: 'habit_50',     name: 'In the groove',   text: 'Tick habits 50 times.',                     check: (s) => s.habits >= 50 },
  { id: 'habit_200',    name: 'Second nature',   text: 'Tick habits 200 times.',                    check: (s) => s.habits >= 200 },
  { id: 'task_1',       name: 'Getting it done', text: 'Complete your first task.',                 check: (s) => s.tasks >= 1 },
  { id: 'task_10',      name: 'On a roll',       text: 'Complete 10 tasks.',                        check: (s) => s.tasks >= 10 },
  { id: 'task_50',      name: 'Workhorse',       text: 'Complete 50 tasks.',                        check: (s) => s.tasks >= 50 },
  { id: 'big_task',     name: 'Heavy lifting',   text: 'Complete a Big task.',                      check: (s) => s.bigTasks >= 1 },
  { id: 'milestone_1',  name: 'Checkpoint',      text: 'Reach your first milestone.',               check: (s) => s.milestones >= 1 },
  { id: 'goal_1',       name: 'Goal getter',     text: 'Achieve a goal.',                           check: (s) => s.goals >= 1 },
  { id: 'steady_week',  name: 'Steady week',     text: 'Be active on 5 different days in one week.', check: (s) => s.busiestWeek >= 5 },
  { id: 'pledge_1',     name: 'Word kept',       text: 'Win a pledge.',                             check: (s) => s.pledgesWon >= 1 },
  { id: 'pledge_3',     name: 'Reliable',        text: 'Win 3 pledges.',                            check: (s) => s.pledgesWon >= 3 },
  { id: 'xp_1000',      name: 'Four digits',     text: 'Reach 1,000 total XP.',                     check: (s) => s.totalXp >= 1000 },
  { id: 'xp_5000',      name: 'Going places',    text: 'Reach 5,000 total XP.',                     check: (s) => s.totalXp >= 5000 },
];

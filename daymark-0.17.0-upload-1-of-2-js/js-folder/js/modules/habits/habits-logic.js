/* ==========================================================================
   habits-logic.js: the rules of Habits, with no screens and no storage.
   Everything here is plain functions that take values and return values, so it
   is easy to test and safe to change.

   The big idea: every habit becomes a WEEKLY TARGET.
     Every day        -> 7 a week
     Chosen weekdays  -> as many as you chose (Mon, Wed, Fri = 3)
     "X times a week" -> X
   Progress = ticks that week / target, capped at 100%. A week runs Monday to
   Sunday. A tick on ANY day counts. There are no daily streaks to lose.

   Dates are text like "2026-12-28" (local time). Weekdays are numbered
   Monday = 0 ... Sunday = 6.
   ========================================================================== */

import { todayISO } from '../../core/utils.js';

export const TIMES_OF_DAY = [
  { id: 'morning',   label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening',   label: 'Evening' },
  { id: 'anytime',   label: 'Anytime' },
];

export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const NAME_MAX = 60;
export const LOOK_BACK_DAYS = 7;   // you can tick today and the 7 days before it

/* ---------- Dates ---------- */

/* "2026-12-28" -> a Date at midday (midday avoids daylight-saving surprises). */
export function parseISO(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return todayISO(d);
}

/* Monday = 0 ... Sunday = 6 */
export function weekdayIndex(iso) {
  return (parseISO(iso).getDay() + 6) % 7;
}

/* The Monday of the week containing this date. */
export function weekStart(iso) {
  return addDays(iso, -weekdayIndex(iso));
}

/* The 8 days you can tick, oldest first, ending with today. */
export function recentDays(today) {
  const days = [];
  for (let i = LOOK_BACK_DAYS; i >= 0; i--) days.push(addDays(today, -i));
  return days;
}

export function isTickableDate(date, today) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(date)) && date <= today && date >= addDays(today, -LOOK_BACK_DAYS);
}

/* The date a habit was created, as a local date. */
export function createdDate(habit) {
  return todayISO(new Date(habit.createdAt));
}

/* ---------- Schedules ---------- */

/* schedule is one of:
     { type: 'daily' }
     { type: 'days',  days: [0, 2, 4] }     (Mon, Wed, Fri)
     { type: 'times', times: 3 }            (3 times a week, any days) */

export function weeklyTarget(schedule) {
  if (schedule.type === 'days') return schedule.days.length;
  if (schedule.type === 'times') return schedule.times;
  return 7;
}

/* Does this habit show on the Today list for this date? */
export function isScheduledOn(habit, iso) {
  const s = habit.schedule;
  if (s.type === 'days') return s.days.includes(weekdayIndex(iso));
  return true;   // daily and "X times a week" habits are always on the list
}

export function describeSchedule(schedule) {
  if (schedule.type === 'days') return schedule.days.map((d) => DAY_SHORT[d]).join(', ');
  if (schedule.type === 'times') return schedule.times === 1 ? 'Once a week' : `${schedule.times} times a week`;
  return 'Every day';
}

/* ---------- Weekly progress ---------- */

/* Progress for one habit in one week.
     ticks: a Set of dates this habit was ticked
     ws:    the Monday of the week to measure
   Returns null if the habit did not exist yet that week (so nothing is shown),
   otherwise { done, target, pct, met }.
   In the week a habit is created, the target is trimmed to the days that were
   actually left, so a habit made on a Friday is never "behind" before it began. */
export function weekStats(habit, ticks, ws) {
  const created = createdDate(habit);
  const createdWeek = weekStart(created);
  if (ws < createdWeek) return null;

  const full = weeklyTarget(habit.schedule);
  const end = addDays(ws, 6);
  let done = 0;
  for (const d of ticks) if (d >= ws && d <= end) done++;

  let target = full;
  if (ws === createdWeek) {
    // Trim to the days left, but never below the ticks already made (so it never reads "2 of 1").
    target = Math.min(full, Math.max(7 - weekdayIndex(created), done));
  }
  target = Math.max(target, 1);

  const pct = Math.min(100, Math.round((done / target) * 100));
  return { done, target, pct, met: done >= target };
}

/* The Mondays of this week and the last `count` weeks, newest first. */
export function recentWeeks(today, count = 4) {
  const first = weekStart(today);
  const weeks = [];
  for (let i = 0; i <= count; i++) weeks.push(addDays(first, -7 * i));
  return weeks;
}

/* ---------- Checking what the user typed ---------- */

/* Returns { ok: true, value } with a clean habit, or { ok: false, error }. */
export function validateHabit(input) {
  const name = String(input?.name ?? '').trim().replace(/\s+/g, ' ');
  if (!name) return { ok: false, error: 'Give the habit a name.' };
  if (name.length > NAME_MAX) return { ok: false, error: `Keep the name under ${NAME_MAX + 1} characters.` };

  const timeOfDay = TIMES_OF_DAY.some((t) => t.id === input.timeOfDay) ? input.timeOfDay : 'anytime';

  const s = input.schedule || { type: 'daily' };
  let schedule;
  if (s.type === 'daily') {
    schedule = { type: 'daily' };
  } else if (s.type === 'days') {
    const days = [...new Set((s.days || []).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
    if (days.length === 0) return { ok: false, error: 'Choose at least one day.' };
    schedule = { type: 'days', days };
  } else if (s.type === 'times') {
    const times = Number(s.times);
    if (!Number.isInteger(times) || times < 1 || times > 7) return { ok: false, error: 'Choose between 1 and 7 times a week.' };
    schedule = { type: 'times', times };
  } else {
    return { ok: false, error: 'Choose how often.' };
  }
  return { ok: true, value: { name, timeOfDay, schedule } };
}

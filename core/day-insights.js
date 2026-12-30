/* ==========================================================================
   core/day-insights.js: "what is on my plate" calculations shared by the
   Dashboard and the Assistant (so they always agree). Plain functions only.
   ========================================================================== */

import { goalProgress } from './insights.js';

const weekday = (iso) => { const [y, m, d] = iso.split('-').map(Number); return (new Date(y, m - 1, d, 12).getDay() + 6) % 7; };

/* Habits that belong on today's list, each marked done or not. */
export function habitsForToday(habits, checkins, today) {
  const done = new Set(checkins.filter((c) => c.date === today).map((c) => c.habitId));
  const order = { morning: 0, afternoon: 1, evening: 2, anytime: 3 };
  return habits
    .filter((h) => h.status !== 'archived' && (h.schedule.type !== 'days' || h.schedule.days.includes(weekday(today))))
    .map((h) => ({ id: h.id, name: h.name, timeOfDay: h.timeOfDay, done: done.has(h.id) }))
    .sort((a, b) => (order[a.timeOfDay] ?? 3) - (order[b.timeOfDay] ?? 3));
}

/* Open tasks due today or earlier, plus important undated ones (same rule as the Tasks "Today" view). */
export function tasksForToday(tasks, today, limit = 5) {
  const list = tasks
    .filter((t) => !t.doneAt && ((t.due && t.due <= today) || (!t.due && t.priority === 'high')))
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (b.priority === 'high') - (a.priority === 'high') || String(a.createdAt).localeCompare(String(b.createdAt)));
  return { list: list.slice(0, limit), more: Math.max(0, list.length - limit), total: list.length };
}

/* ---------- Goals ---------- */
export function activeGoals(goals, milestones, tasks, limit = 4) {
  return goals
    .filter((g) => g.status !== 'achieved')
    .map((g) => ({ goal: g, progress: goalProgress(g, milestones, tasks) }))
    .sort((a, b) => (a.goal.targetDate || '9999').localeCompare(b.goal.targetDate || '9999') || String(a.goal.createdAt).localeCompare(String(b.goal.createdAt)))
    .slice(0, limit);
}

/* Open tasks, soonest first, undated last. */
export function upcomingTasks(tasks, today, limit = 5) {
  const list = tasks.filter((t) => !t.doneAt)
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (b.priority === 'high') - (a.priority === 'high') || String(a.createdAt).localeCompare(String(b.createdAt)));
  return { list: list.slice(0, limit), more: Math.max(0, list.length - limit) };
}


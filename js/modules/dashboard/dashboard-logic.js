/* ==========================================================================
   dashboard-logic.js: what the Dashboard shows, worked out from saved data.
   Plain functions, no screens and no storage. Levels, pledges and goal
   progress come from core/insights.js so every screen agrees.
   ========================================================================== */

import { addDays, weekStart, goalProgress } from '../../core/insights.js';

/* The widgets, in their default order. `needs` = modules that must be switched on.
   `span` = how many of 12 columns it takes on a wide screen. */
export const WIDGETS = [
  { id: 'life',      name: 'Life progress',            needs: ['goals'],       span: 5 },
  { id: 'today',     name: "Today's focus",            needs: ['goals'],       span: 4 },
  { id: 'assistant', name: 'AI assistant',             needs: [],              span: 3 },
  { id: 'upcoming',  name: 'Upcoming tasks',           needs: ['goals'],       span: 5 },
  { id: 'stats',     name: 'Quick stats',              needs: ['progression'], span: 3 },
  { id: 'hero',      name: 'Level and XP',             needs: ['progression'], span: 4 },
  { id: 'quote',     name: 'Daily line',               needs: [],              span: 3 },
  { id: 'habits',    name: 'Habit tracker',            needs: ['habits'],      span: 5 },
  { id: 'controls',  name: 'System controls',          needs: [],              span: 4 },
  { id: 'money',     name: 'Money this month',         needs: ['finance'],     span: 4 },
  { id: 'projects',  name: 'Projects',                 needs: ['projects'],    span: 4 },
  { id: 'career',    name: 'Career',                   needs: ['career'],      span: 4 },
  { id: 'goals',     name: 'Goals',                    needs: ['goals'],       span: 4 },
  { id: 'pledges',   name: 'Pledges',                  needs: ['progression'], span: 4 },
  { id: 'week',      name: 'XP this week',             needs: ['progression'], span: 4 },
];

/* Saved order first (ignoring unknown ids), then any widget not mentioned, minus hidden ones. */
export function arrangeWidgets(order, hidden) {
  const known = WIDGETS.map((w) => w.id);
  const ids = [...order.filter((id) => known.includes(id)), ...known.filter((id) => !order.includes(id))];
  return [...new Set(ids)].filter((id) => !hidden.includes(id));
}

export const greeting = (hour) => (hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening');
export const greetingFor = (hour, name) => (name && name.trim() ? `${greeting(hour)}, ${name.trim()}` : greeting(hour));
export const clockText = (d, h24 = true) => {
  const m = String(d.getMinutes()).padStart(2, '0');
  if (h24) return `${String(d.getHours()).padStart(2, '0')}:${m}`;
  const h = d.getHours() % 12 || 12;
  return `${h}:${m} ${d.getHours() < 12 ? 'am' : 'pm'}`;
};

const LINES = [
  'Small steps, taken daily, move a ship across an ocean.',
  'Start with the next thing, not the whole voyage.',
  'A tidy deck is built one knot at a time.',
  'Progress counts even when it is quiet.',
  'You do not need a perfect day, only a started one.',
  'Steady hands keep a steady course.',
  'Today is a good day to make tomorrow easier.',
  'What you repeat, you become.',
  'Rest is part of the work. So is starting again.',
  'Keep the promise you made to yourself yesterday.',
  'Aim at the horizon, work on the next wave.',
  'Done and imperfect beats perfect and waiting.',
  'Every checked box is a vote for who you are becoming.',
  'Calm seas never made a good sailor.',
  'Ten honest minutes are worth an hour of planning.',
  'Look after the basics and the rest follows.',
  'Discipline is a kindness to your future self.',
  'Begin where you are, with what you have.',
  'A short list, finished, beats a long list, admired.',
  'Check the weather, then set the sails.',
  'Courage is mostly showing up on time.',
  'Make the next action obvious and the rest gets easy.',
  'Keep going, the shoreline is closer than it looks.',
  'You are building something that lasts longer than a mood.',
];
export function dailyLine(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return LINES[dayNumber % LINES.length];
}

/* ---------- Habits and tasks for today ---------- */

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

/* ---------- XP ---------- */

/* XP earned on each of the last 7 days, oldest first. Only gains are charted. */
export function xpPerDay(ledger, today) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = addDays(today, -i);
    days.push({ date, earned: ledger.filter((e) => e.date === date && e.amount > 0).reduce((s, e) => s + e.amount, 0) });
  }
  return days;
}
export const sumFrom = (ledger, from) => ledger.filter((e) => e.date >= from).reduce((s, e) => s + e.amount, 0);
export const todayXp = (ledger, today) => sumFrom(ledger.filter((e) => e.date === today), today);
export const weekXp = (ledger, today) => sumFrom(ledger, weekStart(today));

/* ---------- The line under the greeting ---------- */
export function focusLine({ pledgesWaiting, tasks, habits, hasHabits, hasTasks }) {
  if (pledgesWaiting) return pledgesWaiting === 1 ? 'A pledge is waiting for your decision.' : `${pledgesWaiting} pledges are waiting for your decision.`;
  if (tasks.list.length) return `Start with: ${tasks.list[0].title}`;
  const next = habits.find((h) => !h.done);
  if (next) return `Next habit: ${next.name}`;
  if (!hasHabits && !hasTasks) return 'Add a habit or a task to give today a shape.';
  return 'Everything planned for today is done. Rest well, or get ahead.';
}

/* "today", "yesterday", "3 days ago" for the backup line. */
export function ago(iso, now = Date.now()) {
  if (!iso) return 'Never';
  const days = Math.floor((now - new Date(iso).getTime()) / 86400000);
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
}


/* ---------- Upcoming tasks ---------- */

/* "Today", "Tomorrow", "Overdue", or a short date. */
export function dueLabel(due, today) {
  if (!due) return 'No date';
  if (due < today) return 'From earlier';
  if (due === today) return 'Today';
  if (due === addDays(today, 1)) return 'Tomorrow';
  return new Date(due + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
/* Dot colour for a task: soon / important / later. */
export function dueTone(task, today) {
  if (task.priority === 'high' || (task.due && task.due <= today)) return 'hot';
  if (task.due && task.due <= addDays(today, 2)) return 'warm';
  return 'cool';
}
/* Open tasks, soonest first, undated last. */
export function upcomingTasks(tasks, today, limit = 5) {
  const list = tasks.filter((t) => !t.doneAt)
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (b.priority === 'high') - (a.priority === 'high') || String(a.createdAt).localeCompare(String(b.createdAt)));
  return { list: list.slice(0, limit), more: Math.max(0, list.length - limit) };
}

/* ---------- Life progress ---------- */
const AREA_LABELS = { career: 'Career', money: 'Money', growth: 'Growth', health: 'Health', productivity: 'Productivity', projects: 'Projects', longterm: 'Long-term' };
export const AREA_ICONS = { career: 'career', money: 'finance', growth: 'star', health: 'leaf', productivity: 'bolt', projects: 'projects', longterm: 'goals' };

/* Overall percentage across all goals, and the five busiest life areas. */
export function lifeProgress(goals, milestones, tasks) {
  const rows = goals.map((g) => ({ area: g.area || '', pct: g.status === 'achieved' ? 100 : goalProgress(g, milestones, tasks).pct }));
  const overall = rows.length ? Math.round(rows.reduce((s, r) => s + r.pct, 0) / rows.length) : 0;
  const by = new Map();
  for (const r of rows) {
    const key = r.area || 'other';
    const e = by.get(key) || { id: key, label: AREA_LABELS[key] || 'Other', total: 0, count: 0 };
    e.total += r.pct; e.count++; by.set(key, e);
  }
  const areas = [...by.values()].map((e) => ({ id: e.id, label: e.label, count: e.count, pct: Math.round(e.total / e.count) }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, 5);
  return { overall, areas, hasGoals: rows.length > 0 };
}

/* ---------- Habit tracker icon ---------- */
export function habitIcon(name) {
  const n = name.toLowerCase();
  if (/sleep|bed|wake|rest/.test(n)) return 'bed';
  if (/gym|exercis|run|walk|workout|train|swim|stretch|fit/.test(n)) return 'dumbbell';
  if (/read|study|learn|book|course/.test(n)) return 'book';
  if (/meditat|pray|journal|breath|calm|nutrition|eat|water|diet|food/.test(n)) return 'leaf';
  return 'target';
}

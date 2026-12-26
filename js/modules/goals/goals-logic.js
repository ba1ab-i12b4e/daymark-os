/* ==========================================================================
   goals-logic.js: the rules of Goals & Tasks. No screens, no storage.

   Three kinds of record:
     goal       a bigger outcome ("Get my first deckhand job")
     milestone  a checkpoint inside a goal ("Finish STCW course")
     task       one thing to do; may belong to a goal and/or a milestone

   Progress of a goal counts "steps": every milestone is one step, and every
   task linked to the goal but to no milestone is one step.
     - A milestone WITH tasks is complete when all its tasks are done.
     - A milestone WITHOUT tasks is ticked by hand.
   ========================================================================== */

import { todayISO } from '../../core/utils.js';

export const AREAS = [
  { id: 'career',       label: 'Career' },
  { id: 'money',        label: 'Money' },
  { id: 'growth',       label: 'Personal growth' },
  { id: 'health',       label: 'Health' },
  { id: 'productivity', label: 'Productivity' },
  { id: 'projects',     label: 'Projects' },
  { id: 'longterm',     label: 'Long-term' },
];
export const TASK_SIZES = [
  { id: 'small',  label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'big',    label: 'Big' },
];
export const TITLE_MAX = 100;
export const NOTE_MAX = 500;
export const DONE_LIST_LIMIT = 40;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function validDate(s) {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function cleanTitle(value) {
  const title = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!title) return { error: 'Give it a title.' };
  if (title.length > TITLE_MAX) return { error: `Keep the title under ${TITLE_MAX + 1} characters.` };
  return { title };
}

function cleanDate(value, what) {
  const s = String(value ?? '').trim();
  if (!s) return { date: null };
  if (!validDate(s)) return { error: `That ${what} is not a valid date.` };
  return { date: s };
}

export function validateTask(input) {
  const t = cleanTitle(input?.title); if (t.error) return { ok: false, error: t.error };
  const d = cleanDate(input.due, 'due date'); if (d.error) return { ok: false, error: d.error };
  return { ok: true, value: {
    title: t.title, due: d.date,
    priority: input.priority === 'high' ? 'high' : 'normal',
    size: TASK_SIZES.some((s) => s.id === input.size) ? input.size : 'medium',
    goalId: input.goalId || null,
    milestoneId: input.milestoneId || null,
  } };
}

export function validateGoal(input) {
  const t = cleanTitle(input?.title); if (t.error) return { ok: false, error: t.error };
  const d = cleanDate(input.targetDate, 'target date'); if (d.error) return { ok: false, error: d.error };
  const area = AREAS.some((a) => a.id === input.area) ? input.area : '';
  const note = String(input.note ?? '').trim();
  if (note.length > NOTE_MAX) return { ok: false, error: `Keep the note under ${NOTE_MAX + 1} characters.` };
  return { ok: true, value: { title: t.title, area, targetDate: d.date, note } };
}

export function validateMilestone(input) {
  const t = cleanTitle(input?.title); if (t.error) return { ok: false, error: t.error };
  return { ok: true, value: { title: t.title } };
}

/* ---------- Dates ---------- */
function parse(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); }
function addDays(iso, n) { const d = parse(iso); d.setDate(d.getDate() + n); return todayISO(d); }

export function formatDate(iso) {
  return parse(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/* "Today", "Tomorrow", "From 22 Dec" (earlier), or "Thu 31 Dec". */
export function dueLabel(due, today) {
  if (!due) return '';
  if (due === today) return 'Today';
  if (due === addDays(today, 1)) return 'Tomorrow';
  if (due < today) return 'From ' + parse(due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return formatDate(due);
}

/* ---------- Task lists ---------- */

const byDueThenPriority = (a, b) =>
  (a.due || '9999').localeCompare(b.due || '9999')
  || (b.priority === 'high') - (a.priority === 'high')
  || String(a.createdAt).localeCompare(String(b.createdAt));

/* Splits tasks into the four views.
   today:    open tasks due today, open tasks from earlier, and open high-priority tasks with no date
   upcoming: open tasks due after today
   all:      every open task, dated first
   done:     the most recently finished */
export function taskViews(tasks, today) {
  const open = tasks.filter((t) => !t.doneAt);
  const earlier = open.filter((t) => t.due && t.due < today).sort(byDueThenPriority);
  const dueToday = open.filter((t) => t.due === today).sort(byDueThenPriority);
  const important = open.filter((t) => !t.due && t.priority === 'high').sort(byDueThenPriority);
  const upcoming = open.filter((t) => t.due && t.due > today).sort(byDueThenPriority);
  const all = [...open].sort(byDueThenPriority);
  const done = tasks.filter((t) => t.doneAt).sort((a, b) => b.doneAt.localeCompare(a.doneAt)).slice(0, DONE_LIST_LIMIT);
  return { today: { earlier, dueToday, important }, upcoming, all, done };
}

/* ---------- Goal progress ---------- */

export function milestoneState(milestone, tasks) {
  const mine = tasks.filter((t) => t.milestoneId === milestone.id);
  if (mine.length) {
    const done = mine.filter((t) => t.doneAt).length;
    return { hasTasks: true, done: done === mine.length, tasksDone: done, tasksTotal: mine.length };
  }
  return { hasTasks: false, done: !!milestone.doneAt, tasksDone: 0, tasksTotal: 0 };
}

export function goalProgress(goal, milestones, tasks) {
  const ms = milestones.filter((m) => m.goalId === goal.id);
  const loose = tasks.filter((t) => t.goalId === goal.id && !t.milestoneId);
  const total = ms.length + loose.length;
  const done = ms.filter((m) => milestoneState(m, tasks).done).length + loose.filter((t) => t.doneAt).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, complete: total > 0 && done === total };
}

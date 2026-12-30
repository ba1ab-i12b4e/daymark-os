/* ==========================================================================
   goals-data.js: saving and loading goals, milestones and tasks.
   The only Goals file that talks to the database (through ctx.db).

   Stores (created by migration 3), all keyed by `id`:
     goals       { id, title, area, targetDate, note, status, achievedAt, createdAt }
     milestones  { id, goalId, title, doneAt, createdAt }
     tasks       { id, title, due, priority, goalId, milestoneId, doneAt, createdAt }
   Deleting a goal removes its milestones but KEEPS its tasks (they just lose
   the link), so finished work is never lost by tidying up.
   ========================================================================== */

import { uid } from '../../core/utils.js';
import { validateTask, validateGoal, validateMilestone } from './goals-logic.js';

const now = () => new Date().toISOString();
const byCreated = (a, b) => String(a.createdAt).localeCompare(String(b.createdAt));

export async function loadAll(db) {
  const [goals, milestones, tasks] = await Promise.all([db.getAll('goals'), db.getAll('milestones'), db.getAll('tasks')]);
  return { goals: goals.sort(byCreated), milestones: milestones.sort(byCreated), tasks: tasks.sort(byCreated) };
}

/* Checks a task's links and makes them consistent. */
async function resolveLinks(db, value) {
  let { goalId, milestoneId } = value;
  if (milestoneId) {
    const m = await db.get('milestones', milestoneId);
    if (!m) throw new Error('That milestone no longer exists.');
    goalId = m.goalId;
  }
  if (goalId && !(await db.get('goals', goalId))) throw new Error('That goal no longer exists.');
  return { ...value, goalId: goalId || null, milestoneId: milestoneId || null };
}

/* ---------- Tasks ---------- */
export async function addTask(db, input) {
  const r = validateTask(input); if (!r.ok) throw new Error(r.error);
  const task = { id: uid('task'), ...(await resolveLinks(db, r.value)), doneAt: null, createdAt: now() };
  await db.put('tasks', task);
  return task;
}

export async function updateTask(db, id, input) {
  const r = validateTask(input); if (!r.ok) throw new Error(r.error);
  const existing = await db.get('tasks', id);
  if (!existing) throw new Error('That task no longer exists.');
  const links = await resolveLinks(db, r.value);
  if (existing.projectId && !links.goalId && !links.milestoneId) links.milestoneId = existing.milestoneId || null;   // project tasks keep their milestone
  const task = { ...existing, ...links };
  await db.put('tasks', task);
  return task;
}

export async function setTaskDone(db, id, done) {
  const existing = await db.get('tasks', id);
  if (!existing) throw new Error('That task no longer exists.');
  const task = { ...existing, doneAt: done ? now() : null };
  await db.put('tasks', task);
  return task;
}

export const deleteTask = (db, id) => db.remove('tasks', id);

/* ---------- Goals ---------- */
export async function addGoal(db, input) {
  const r = validateGoal(input); if (!r.ok) throw new Error(r.error);
  const goal = { id: uid('goal'), ...r.value, status: 'active', achievedAt: null, createdAt: now() };
  await db.put('goals', goal);
  return goal;
}

export async function updateGoal(db, id, input) {
  const r = validateGoal(input); if (!r.ok) throw new Error(r.error);
  const existing = await db.get('goals', id);
  if (!existing) throw new Error('That goal no longer exists.');
  const goal = { ...existing, ...r.value };
  await db.put('goals', goal);
  return goal;
}

export async function setGoalAchieved(db, id, achieved) {
  const existing = await db.get('goals', id);
  if (!existing) throw new Error('That goal no longer exists.');
  const goal = { ...existing, status: achieved ? 'achieved' : 'active', achievedAt: achieved ? now() : null };
  await db.put('goals', goal);
  return goal;
}

/* Removes the goal and its milestones. Tasks stay, unlinked. */
export async function deleteGoal(db, id) {
  const tasks = (await db.getAll('tasks')).filter((t) => t.goalId === id);
  for (const t of tasks) await db.put('tasks', { ...t, goalId: null, milestoneId: null });
  const ms = (await db.getAll('milestones')).filter((m) => m.goalId === id);
  for (const m of ms) await db.remove('milestones', m.id);
  await db.remove('goals', id);
  return { milestones: ms.length, tasksKept: tasks.length };
}

/* ---------- Milestones ---------- */
export async function addMilestone(db, goalId, input) {
  const r = validateMilestone(input); if (!r.ok) throw new Error(r.error);
  if (!(await db.get('goals', goalId))) throw new Error('That goal no longer exists.');
  const m = { id: uid('ms'), goalId, ...r.value, doneAt: null, createdAt: now() };
  await db.put('milestones', m);
  return m;
}

export async function updateMilestone(db, id, input) {
  const r = validateMilestone(input); if (!r.ok) throw new Error(r.error);
  const existing = await db.get('milestones', id);
  if (!existing) throw new Error('That milestone no longer exists.');
  const m = { ...existing, ...r.value };
  await db.put('milestones', m);
  return m;
}

export async function setMilestoneDone(db, id, done) {
  const existing = await db.get('milestones', id);
  if (!existing) throw new Error('That milestone no longer exists.');
  const m = { ...existing, doneAt: done ? now() : null };
  await db.put('milestones', m);
  return m;
}

/* Removes the milestone. Its tasks stay on the goal, without the milestone. */
export async function deleteMilestone(db, id) {
  const tasks = (await db.getAll('tasks')).filter((t) => t.milestoneId === id);
  for (const t of tasks) await db.put('tasks', { ...t, milestoneId: null });
  await db.remove('milestones', id);
  return tasks.length;
}

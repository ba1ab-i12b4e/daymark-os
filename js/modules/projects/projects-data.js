/* ==========================================================================
   projects-data.js: saving and loading projects, plus the milestones and tasks
   that belong to them. The only Projects file that talks to the database.
   Stores: projects (new, migration 7); milestones and tasks (shared with Goals).
   Deleting a project removes its milestones but KEEPS its tasks (unlinked),
   so finished work is never lost by tidying up.
   ========================================================================== */

import { uid } from '../../core/utils.js';
import { validateProject, validateMilestone, validateTask, milestoneState } from './projects-logic.js';

const now = () => new Date().toISOString();
const byCreated = (a, b) => String(a.createdAt).localeCompare(String(b.createdAt));

export async function loadAll(db) {
  const [projects, milestones, tasks] = await Promise.all([db.getAll('projects'), db.getAll('milestones'), db.getAll('tasks')]);
  return {
    projects: projects.sort(byCreated),
    milestones: milestones.filter((m) => m.projectId).sort(byCreated),
    tasks: tasks.filter((t) => t.projectId).sort(byCreated),
  };
}

const must = async (db, store, id, gone) => { const r = await db.get(store, id); if (!r) throw new Error(gone); return r; };

/* ---------- Projects ---------- */
export async function addProject(db, input) {
  const r = validateProject(input); if (!r.ok) throw new Error(r.error);
  const p = { id: uid('proj'), ...r.value, doneAt: null, createdAt: now() };
  await db.put('projects', p);
  return p;
}
export async function updateProject(db, id, input) {
  const old = await must(db, 'projects', id, 'That project no longer exists.');
  const r = validateProject({ ...input, status: old.status === 'done' ? 'active' : input.status });
  if (!r.ok) throw new Error(r.error);
  const p = { ...old, ...r.value, status: old.status === 'done' ? 'done' : r.value.status };
  await db.put('projects', p);
  return p;
}
export async function setProjectDone(db, id, done) {
  const old = await must(db, 'projects', id, 'That project no longer exists.');
  const p = { ...old, status: done ? 'done' : 'active', doneAt: done ? now() : null };
  await db.put('projects', p);
  return p;
}
export async function deleteProject(db, id) {
  const tasks = (await db.getAll('tasks')).filter((t) => t.projectId === id);
  for (const t of tasks) await db.put('tasks', { ...t, projectId: null, milestoneId: null });
  const ms = (await db.getAll('milestones')).filter((m) => m.projectId === id);
  for (const m of ms) await db.remove('milestones', m.id);
  await db.remove('projects', id);
  return { milestones: ms.length, tasksKept: tasks.length };
}

/* ---------- Milestones ---------- */
export async function addMilestone(db, projectId, input) {
  const r = validateMilestone(input); if (!r.ok) throw new Error(r.error);
  await must(db, 'projects', projectId, 'That project no longer exists.');
  const m = { id: uid('ms'), goalId: null, projectId, ...r.value, doneAt: null, createdAt: now() };
  await db.put('milestones', m);
  return m;
}
export async function updateMilestone(db, id, input) {
  const r = validateMilestone(input); if (!r.ok) throw new Error(r.error);
  const m = { ...(await must(db, 'milestones', id, 'That milestone no longer exists.')), ...r.value };
  await db.put('milestones', m);
  return m;
}
export async function setMilestoneDone(db, id, done) {
  const m = { ...(await must(db, 'milestones', id, 'That milestone no longer exists.')), doneAt: done ? now() : null };
  await db.put('milestones', m);
  return m;
}
export async function deleteMilestone(db, id) {
  const tasks = (await db.getAll('tasks')).filter((t) => t.milestoneId === id);
  for (const t of tasks) await db.put('tasks', { ...t, milestoneId: null });
  await db.remove('milestones', id);
  return tasks.length;
}

/* ---------- Tasks ---------- */
async function links(db, projectId, milestoneId) {
  if (!milestoneId) return null;
  const m = await must(db, 'milestones', milestoneId, 'That milestone no longer exists.');
  if (m.projectId !== projectId) throw new Error('That milestone belongs to another project.');
  return milestoneId;
}
export async function addTask(db, projectId, input) {
  const r = validateTask(input); if (!r.ok) throw new Error(r.error);
  await must(db, 'projects', projectId, 'That project no longer exists.');
  const t = { id: uid('task'), ...r.value, goalId: null, projectId, milestoneId: await links(db, projectId, r.value.milestoneId), doneAt: null, createdAt: now() };
  await db.put('tasks', t);
  return t;
}
export async function updateTask(db, id, input) {
  const r = validateTask(input); if (!r.ok) throw new Error(r.error);
  const old = await must(db, 'tasks', id, 'That task no longer exists.');
  const t = { ...old, ...r.value, milestoneId: await links(db, old.projectId, r.value.milestoneId) };
  await db.put('tasks', t);
  return t;
}
export const deleteTask = (db, id) => db.remove('tasks', id);

/* Ticks or un-ticks a task and announces what changed (the same events Goals uses, so XP works),
   including a milestone completed or reopened as a result. Projects does not depend on Goals being on. */
export async function toggleTask(ctx, id, done) {
  const before = await loadAll(ctx.db);
  const old = before.tasks.find((t) => t.id === id);
  if (!old) throw new Error('That task no longer exists.');
  const task = { ...old, doneAt: done ? now() : null };
  await ctx.db.put('tasks', task);
  const after = await loadAll(ctx.db);
  ctx.events.emit(done ? 'task:completed' : 'task:uncompleted', { taskId: id, goalId: null, projectId: task.projectId, size: task.size || 'medium', title: task.title });
  if (old.milestoneId) {
    const m = after.milestones.find((x) => x.id === old.milestoneId);
    if (m) {
      const was = milestoneState(m, before.tasks).done, nowDone = milestoneState(m, after.tasks).done;
      if (was !== nowDone) ctx.events.emit(nowDone ? 'milestone:reached' : 'milestone:unreached', { milestoneId: m.id, goalId: null, projectId: m.projectId, title: m.title });
    }
  }
  return task;
}

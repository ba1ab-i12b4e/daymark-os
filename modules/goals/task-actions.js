/* ==========================================================================
   task-actions.js: things that change a task AND tell the rest of the app.
   Used by the Goals screen and by requests from other screens (the Dashboard
   asks with events; it never touches Goals' data itself).
   ========================================================================== */

import * as data from './goals-data.js';
import { milestoneState } from './goals-logic.js';
import { toast } from '../../ui/toast.js';

/* Ticks or un-ticks a task and announces what changed, including a milestone
   that was completed or reopened as a result. */
export async function toggleTask(ctx, id, done) {
  const before = await data.loadAll(ctx.db);
  const old = before.tasks.find((t) => t.id === id);
  if (!old) throw new Error('That task no longer exists.');
  const task = await data.setTaskDone(ctx.db, id, done);
  const after = await data.loadAll(ctx.db);

  ctx.events.emit(done ? 'task:completed' : 'task:uncompleted', { taskId: id, goalId: task.goalId, size: task.size || 'medium', title: task.title });

  if (old.milestoneId) {
    const m = after.milestones.find((x) => x.id === old.milestoneId);
    if (m) {
      const was = milestoneState(m, before.tasks).done;
      const now = milestoneState(m, after.tasks).done;
      if (was !== now) ctx.events.emit(now ? 'milestone:reached' : 'milestone:unreached', { milestoneId: m.id, goalId: task.goalId, title: m.title });
    }
  }
  return task;
}

/* Registers the "please do this" events other screens can send. */
export function listenForRequests(ctx) {
  const enabled = () => ctx.registry.get('goals')?.enabled !== false;
  const fail = (err) => toast(err.message || 'Something went wrong.');
  ctx.events.on('task:toggle-request', (d) => { if (enabled()) toggleTask(ctx, d.taskId, d.done).catch(fail); });
  ctx.events.on('task:add-request', (d) => {
    if (!enabled()) return;
    data.addTask(ctx.db, { title: d.title, due: d.due || '', priority: 'normal', size: 'medium' })
      .then((t) => { if (!d.quiet) toast('Task added'); ctx.events.emit('task:added', { taskId: t.id }); })
      .catch(fail);
  });
}

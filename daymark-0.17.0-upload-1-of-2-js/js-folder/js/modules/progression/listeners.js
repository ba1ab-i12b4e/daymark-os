/* ==========================================================================
   listeners.js: turns events from other modules into XP.
   Habits and Goals never know Progress exists; they only announce what
   happened, and this file listens. It only works while the Progress module is
   switched on. Everything runs one after another (a queue), so two quick ticks
   cannot confuse the daily limits.
   ========================================================================== */

import { toast } from '../../ui/toast.js';
import { todayISO } from '../../core/utils.js';
import { rulesFrom, levelInfo, totalXp } from './progress-logic.js';
import { awardXp, revokeXp, unlockAchievements } from './progress-data.js';

export function attachListeners(ctx) {
  let queue = Promise.resolve();
  const rules = () => rulesFrom((p) => ctx.settings.get(p));
  const active = () => ctx.registry.get('progression')?.enabled !== false;

  async function snapshot() {
    const ledger = await ctx.db.getAll('xp');
    return levelInfo(totalXp(ledger), rules());
  }

  /* Runs one change, then reports level changes, achievements and the new total. */
  function change(fn) {
    const run = queue.then(async () => {
      if (!active()) return null;
      const before = await snapshot();
      const result = await fn();
      if (!result) return null;
      const after = await snapshot();
      const delta = after.total - before.total;
      if (result.entry && result.entry.amount > 0 && result.announce !== false) toast(`+${result.entry.amount} XP · ${result.entry.label}`);
      else if (result.entry && result.entry.amount < 0) toast(`${result.entry.amount} XP · ${result.entry.label}`);
      if (after.level > before.level) toast(`Level up! Level ${after.level} · ${after.rank}`, 5000);
      else if (after.level < before.level) toast(`Level ${after.level} · ${after.rank}. You can climb back.`, 5000);
      for (const a of await unlockAchievements(ctx.db)) {
        toast(`Achievement unlocked: ${a.name}`, 5000);
        ctx.events.emit('achievement:unlocked', { id: a.id });
      }
      ctx.events.emit('xp:changed', { delta, total: after.total, level: after.level, rank: after.rank });
      return result;
    });
    queue = run.catch((err) => console.error('[progress] could not record XP', err));
    return run;   // callers that need to show an error can catch it
  }

  const earn = (id, source, ref, label, size) => change(async () => {
    const entry = await awardXp(ctx.db, rules(), { id, source, ref, label, size, today: todayISO() });
    return entry ? { entry } : null;
  }).catch(() => {});
  const undo = (id) => change(async () => ((await revokeXp(ctx.db, id)) ? { entry: null } : null)).catch(() => {});

  const on = ctx.events.on;
  on('habit:completed',   (d) => earn(`habit:${d.habitId}:${d.date}`, 'habit', d.habitId, `Habit: ${d.name || 'ticked'}`, null));
  on('habit:uncompleted', (d) => undo(`habit:${d.habitId}:${d.date}`));
  on('task:completed',    (d) => earn(`task:${d.taskId}`, 'task', d.taskId, `Task: ${d.title || 'completed'}`, d.size || 'medium'));
  on('task:uncompleted',  (d) => undo(`task:${d.taskId}`));
  on('milestone:reached', (d) => earn(`milestone:${d.milestoneId}`, 'milestone', d.milestoneId, `Milestone: ${d.title || 'reached'}`, null));
  on('milestone:unreached', (d) => undo(`milestone:${d.milestoneId}`));
  on('goal:achieved',     (d) => earn(`goal:${d.goalId}`, 'goal', d.goalId, `Goal achieved: ${d.title || ''}`.trim(), null));
  on('goal:reopened',     (d) => undo(`goal:${d.goalId}`));
  on('project:completed', (d) => earn(`project:${d.projectId}`, 'goal', d.projectId, `Project finished: ${d.title || ''}`.trim(), null));
  on('project:reopened',  (d) => undo(`project:${d.projectId}`));
  on('finance:week-logged',   (d) => earn(`finance:${d.weekStart}`, 'finance', d.weekStart, 'Money logged this week', null));
  on('finance:week-unlogged', (d) => undo(`finance:${d.weekStart}`));

  return { flush: () => queue, change };
}

/* ==========================================================================
   goals/index.js: the Goals & Tasks module (screen controller).
   Announces changes with events (ctx.events):
     task:completed / task:uncompleted        { taskId, goalId, size, title }
     milestone:reached / milestone:unreached  { milestoneId, goalId, title }
     goal:achieved / goal:reopened            { goalId, title }
   Other modules (Progress, later) can listen without importing this one.
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { toast } from '../../ui/toast.js';
import * as data from './goals-data.js';
import { milestoneState } from './goals-logic.js';
import { renderTasks } from './tasks-view.js';
import { renderGoals, renderGoalDetail } from './goals-view.js';
import { openTaskForm, openGoalForm, openMilestoneForm } from './forms.js';

// remembered while the app is open
const nav = { tab: 'tasks', view: 'today', goalId: null };

export default {
  async render(container, ctx) {
    let state = { goals: [], milestones: [], tasks: [], today: todayISO() };
    let alive = true;
    const content = el('div', { class: 'goals-content' });
    const addButton = el('button', { type: 'button', class: 'btn btn--primary' });

    function draw() {
      if (!alive) return;
      const goal = nav.tab === 'goals' && nav.goalId ? state.goals.find((g) => g.id === nav.goalId) : null;
      if (nav.goalId && !goal) nav.goalId = null;
      if (nav.tab === 'tasks') content.replaceChildren(renderTasks(state, nav.view, h));
      else content.replaceChildren(goal ? renderGoalDetail(goal, state, h) : renderGoals(state, h));
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === nav.tab)));
      addButton.textContent = nav.tab === 'tasks' ? 'New task' : 'New goal';
      addButton.onclick = () => (nav.tab === 'tasks' ? h.onAddTask(nav.view) : h.onAddGoal());
    }

    async function reload() {
      state = { ...(await data.loadAll(ctx.db)), today: todayISO() };
      draw();
    }

    /* Runs a save, refreshes, and shows a friendly message if it fails. */
    async function run(fn, message) {
      try { const result = await fn(); await reload(); if (message) toast(message); return result; }
      catch (err) { toast(err.message || 'Something went wrong.'); await reload().catch(() => {}); return null; }
    }

    const h = {
      onView(id) { nav.view = id; draw(); },
      onOpenGoal(id) { nav.goalId = id; draw(); },
      onBack() { nav.goalId = null; draw(); },

      async onToggleTask(id, done) {
        const msDone = (msId) => { const m = state.milestones.find((x) => x.id === msId); return m ? milestoneState(m, state.tasks).done : null; };
        const msId = state.tasks.find((t) => t.id === id)?.milestoneId || null;
        const was = msId ? msDone(msId) : null;
        const task = await run(() => data.setTaskDone(ctx.db, id, done));
        if (!task) return;
        ctx.events.emit(done ? 'task:completed' : 'task:uncompleted', { taskId: id, goalId: task.goalId, size: task.size || 'medium', title: task.title });
        if (msId) {
          const now = msDone(msId);
          if (was !== null && now !== null && was !== now) {
            const title = state.milestones.find((x) => x.id === msId).title;
            ctx.events.emit(now ? 'milestone:reached' : 'milestone:unreached', { milestoneId: msId, goalId: task.goalId, title });
          }
        }
      },
      onQuickAdd(title, view) {
        return run(() => data.addTask(ctx.db, { title, due: view === 'today' ? state.today : '', priority: 'normal' }), 'Task added');
      },
      onAddTask(arg) {
        const defaults = typeof arg === 'string' ? { due: arg === 'today' ? state.today : '' } : (arg || {});
        openTaskForm({ defaults, goals: state.goals, milestones: state.milestones,
          onSave: async (input) => { await data.addTask(ctx.db, input); await reload(); toast('Task added'); } });
      },
      onEditTask(task) {
        openTaskForm({ task, goals: state.goals, milestones: state.milestones,
          onSave: async (input) => { await data.updateTask(ctx.db, task.id, input); await reload(); toast('Task saved'); },
          onDelete: async () => { await data.deleteTask(ctx.db, task.id); await reload(); toast('Task deleted'); } });
      },

      onAddGoal() {
        openGoalForm({ onSave: async (input) => { const g = await data.addGoal(ctx.db, input); nav.tab = 'goals'; nav.goalId = g.id; await reload(); toast('Goal added'); } });
      },
      onEditGoal(goal) {
        openGoalForm({ goal,
          milestoneCount: state.milestones.filter((m) => m.goalId === goal.id).length,
          taskCount: state.tasks.filter((t) => t.goalId === goal.id).length,
          onSave: async (input) => { await data.updateGoal(ctx.db, goal.id, input); await reload(); toast('Goal saved'); },
          onDelete: async () => { await data.deleteGoal(ctx.db, goal.id); nav.goalId = null; await reload(); toast('Goal deleted'); } });
      },
      async onAchieve(goal, achieved) {
        const g = await run(() => data.setGoalAchieved(ctx.db, goal.id, achieved), achieved ? 'Goal achieved. Well done.' : 'Goal reopened');
        if (g) ctx.events.emit(achieved ? 'goal:achieved' : 'goal:reopened', { goalId: goal.id, title: goal.title });
      },

      onAddMilestone(goal) {
        openMilestoneForm({ onSave: async (input) => { await data.addMilestone(ctx.db, goal.id, input); await reload(); toast('Milestone added'); } });
      },
      onEditMilestone(m) {
        openMilestoneForm({ milestone: m,
          onSave: async (input) => { await data.updateMilestone(ctx.db, m.id, input); await reload(); toast('Milestone saved'); },
          onDelete: async () => { await data.deleteMilestone(ctx.db, m.id); await reload(); toast('Milestone deleted'); } });
      },
      async onToggleMilestone(id, done) {
        const m = await run(() => data.setMilestoneDone(ctx.db, id, done));
        if (m) ctx.events.emit(done ? 'milestone:reached' : 'milestone:unreached', { milestoneId: id, goalId: m.goalId, title: m.title });
      },
    };

    const tabs = el('div', { class: 'seg', role: 'tablist' },
      [['tasks', 'Tasks'], ['goals', 'Goals']].map(([id, label]) => el('button', {
        type: 'button', role: 'tab', class: 'seg__btn', dataset: { tab: id },
        onclick: () => { nav.tab = id; draw(); },
      }, label)));

    container.replaceChildren(pageWrap(
      pageHeader('Goals & Tasks', 'Turn what you want into what you do next.'),
      el('div', { class: 'row row--between goals-bar' }, tabs, addButton),
      content));

    try { await reload(); }
    catch (err) { content.replaceChildren(el('section', { class: 'card' }, el('p', { text: `Goals & Tasks could not load: ${err.message}` }))); }

    this._stop = () => { alive = false; };
  },
  destroy() { this._stop?.(); },
};

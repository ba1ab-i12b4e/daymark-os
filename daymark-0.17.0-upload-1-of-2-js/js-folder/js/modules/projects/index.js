/* ==========================================================================
   projects/index.js: the Projects module (screen controller).
   Project -> milestones -> tasks. Milestones and tasks live in the same stores
   as Goals (they just point at a project), so project tasks show on Today and
   earn the usual XP. Projects works even if Goals is switched off.
   Announces (ctx.events):
     task:completed / task:uncompleted, milestone:reached / milestone:unreached (same as Goals)
     project:completed / project:reopened   { projectId, title }
     project:changed                        { }   (for the Dashboard)
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { toast } from '../../ui/toast.js';
import * as data from './projects-data.js';
import { renderList, renderDetail } from './projects-view.js';
import { openProjectForm, openMilestoneForm, openTaskForm } from './forms.js';

const nav = { view: 'active', projectId: null };   // remembered while the app is open

export default {
  async render(container, ctx) {
    let state = { projects: [], milestones: [], tasks: [], today: todayISO(), hide: false };
    let alive = true;
    const content = el('div', { class: 'goals-content' });
    const addButton = el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'New project');
    const hideButton = el('button', { type: 'button', class: 'btn btn--ghost', title: 'Hide project names, for when others can see your screen', onclick: () => h.onToggleHide() }, 'Hide names');

    function draw() {
      if (!alive) return;
      state = { ...state, today: todayISO(), hide: !!ctx.settings.get('privacy.hideNames') };
      const project = nav.projectId ? state.projects.find((p) => p.id === nav.projectId) : null;
      if (nav.projectId && !project) nav.projectId = null;
      content.replaceChildren(project ? renderDetail(project, state, h) : renderList(state, nav.view, h));
      hideButton.textContent = state.hide ? 'Show names' : 'Hide names';
      hideButton.setAttribute('aria-pressed', String(state.hide));
      addButton.textContent = project ? 'New task' : 'New project';
    }
    async function reload() { state = { ...state, ...(await data.loadAll(ctx.db)) }; draw(); }
    async function run(fn, message) {
      try { const r = await fn(); await reload(); if (message) toast(message); ctx.events.emit('project:changed', {}); return r; }
      catch (err) { toast(err.message || 'Something went wrong.'); await reload().catch(() => {}); return null; }
    }
    const current = () => state.projects.find((p) => p.id === nav.projectId);
    const here = () => state.milestones.filter((m) => m.projectId === nav.projectId);

    const h = {
      onView(id) { nav.view = id; draw(); },
      onOpen(id) { nav.projectId = id; draw(); },
      onBack() { nav.projectId = null; draw(); },
      onAdd() {
        if (nav.projectId) return h.onAddTask({});
        openProjectForm({ categories: [...new Set(state.projects.map((p) => p.category).filter(Boolean))],
          onSave: async (input) => { const p = await data.addProject(ctx.db, input); nav.view = p.status === 'idea' ? 'idea' : p.status === 'paused' ? 'paused' : 'active'; nav.projectId = p.id; await reload(); toast('Project added'); ctx.events.emit('project:changed', {}); } });
      },
      onEdit(p) {
        openProjectForm({ project: p, categories: [...new Set(state.projects.map((x) => x.category).filter(Boolean))],
          milestoneCount: state.milestones.filter((m) => m.projectId === p.id).length, taskCount: state.tasks.filter((t) => t.projectId === p.id).length,
          onSave: async (input) => { await data.updateProject(ctx.db, p.id, input); await reload(); toast('Project saved'); ctx.events.emit('project:changed', {}); },
          onDelete: async () => { await data.deleteProject(ctx.db, p.id); nav.projectId = null; await reload(); toast('Project deleted'); ctx.events.emit('project:changed', {}); } });
      },
      async onFinish(p, done) {
        const r = await run(() => data.setProjectDone(ctx.db, p.id, done), done ? 'Project finished. Well done.' : 'Project reopened');
        if (r) ctx.events.emit(done ? 'project:completed' : 'project:reopened', { projectId: p.id, title: p.title });
      },
      onAddMilestone() {
        openMilestoneForm({ onSave: async (input) => { await data.addMilestone(ctx.db, nav.projectId, input); await reload(); toast('Milestone added'); ctx.events.emit('project:changed', {}); } });
      },
      onEditMilestone(m) {
        openMilestoneForm({ milestone: m,
          onSave: async (input) => { await data.updateMilestone(ctx.db, m.id, input); await reload(); toast('Milestone saved'); },
          onDelete: async () => { await data.deleteMilestone(ctx.db, m.id); await reload(); toast('Milestone deleted'); ctx.events.emit('project:changed', {}); } });
      },
      async onToggleMilestone(id, done) {
        const m = await run(() => data.setMilestoneDone(ctx.db, id, done));
        if (m) ctx.events.emit(done ? 'milestone:reached' : 'milestone:unreached', { milestoneId: id, goalId: null, projectId: m.projectId, title: m.title });
      },
      onAddTask(defaults) {
        openTaskForm({ milestones: here(), defaults,
          onSave: async (input) => { await data.addTask(ctx.db, nav.projectId, input); await reload(); toast('Task added'); ctx.events.emit('project:changed', {}); } });
      },
      onEditTask(t) {
        openTaskForm({ task: t, milestones: here(),
          onSave: async (input) => { await data.updateTask(ctx.db, t.id, input); await reload(); toast('Task saved'); ctx.events.emit('project:changed', {}); },
          onDelete: async () => { await data.deleteTask(ctx.db, t.id); await reload(); toast('Task deleted'); ctx.events.emit('project:changed', {}); } });
      },
      onToggleTask(id, done) { return run(() => data.toggleTask(ctx, id, done)); },
      async onToggleHide() { await ctx.settings.set('privacy.hideNames', !ctx.settings.get('privacy.hideNames')); draw(); },
    };

    container.replaceChildren(pageWrap(
      pageHeader('Projects', 'Bigger things you are building, broken into milestones and tasks.'),
      el('div', { class: 'row row--between goals-bar' }, el('span', {}), el('div', { class: 'row' }, hideButton, addButton)),
      content));
    try { await reload(); }
    catch (err) { content.replaceChildren(el('section', { class: 'card' }, el('p', { text: `Projects could not load: ${err.message}` }))); }
    this._stop = () => { alive = false; };
  },
  destroy() { this._stop?.(); },
};

/* ==========================================================================
   projects-view.js: the project list and the project detail screen. Pure drawing.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { VIEWS, statusLabel, priorityLabel, sortProjects, milestoneState, projectProgress } from './projects-logic.js';

const MASK = '\u2022\u2022\u2022\u2022';
export const nm = (state, t) => (state.hide && t ? MASK : t);
const fmtDay = (iso) => (iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const bar = (p) => el('div', { class: 'progress' }, el('div', { class: 'progress__bar', style: `--value: ${p.pct}` }));

function projectCard(project, state, h) {
  const p = projectProgress(project, state.milestones, state.tasks);
  return el('article', { class: 'goal card', dataset: { layoutKey: `project-${project.id}` } },
    el('div', { class: 'row row--between' },
      el('h3', { class: 'goal__title', text: nm(state, project.title) }),
      project.category ? el('span', { class: 'badge', text: nm(state, project.category) }) : null),
    el('div', { class: 'goal__meta muted' },
      el('span', { text: p.total ? `${p.done} of ${p.total} steps` : 'No steps yet' }),
      el('span', { text: `${priorityLabel(project.priority)} priority` }),
      project.deadline ? el('span', { text: `By ${fmtDay(project.deadline)}` }) : null),
    p.total ? bar(p) : null,
    el('button', { type: 'button', class: 'btn btn--sm goal__open', onclick: () => h.onOpen(project.id) }, 'Open'));
}

export function renderList(state, view, h) {
  const tabs = el('div', { class: 'seg', role: 'tablist', 'aria-label': 'Project views' }, VIEWS.map((v) => el('button', {
    type: 'button', role: 'tab', class: 'seg__btn', 'aria-selected': String(view === v.id), onclick: () => h.onView(v.id) },
    `${v.label} (${state.projects.filter(v.test).length})`)));
  if (!state.projects.length) {
    return el('section', { class: 'card tasks-empty' },
      el('h2', { text: 'Start your first project' }),
      el('p', { class: 'muted', text: 'A project is something bigger than a task, like "Build Speck". Give it milestones and tasks, and watch the bar fill. Not ready yet? Save it as an Idea.' }),
      el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'Add a project'));
  }
  const test = VIEWS.find((v) => v.id === view).test;
  const list = sortProjects(state.projects.filter(test));
  return el('div', { class: 'stack' }, tabs, list.length
    ? el('div', { class: 'grid' }, list.map((p) => projectCard(p, state, h)))
    : el('section', { class: 'card tasks-empty' }, el('p', { class: 'muted', text: { active: 'No active projects. Move an idea to Active when you are ready to start.', idea: 'No ideas saved. An idea is a project you are not ready to start.', paused: 'Nothing paused.', done: 'Finished projects will appear here.' }[view] })));
}

function taskRow(t, state, h) {
  const done = !!t.doneAt;
  return el('article', { class: `task${done ? ' is-done' : ''}` },
    el('button', { type: 'button', class: `task__check${done ? ' is-done' : ''}`, 'aria-pressed': String(done), 'aria-label': `${nm(state, t.title)}: ${done ? 'done, tap to reopen' : 'mark done'}`, onclick: () => h.onToggleTask(t.id, !done) }, '\u2713'),
    el('div', { class: 'task__body' },
      el('div', { class: 'task__title', text: nm(state, t.title) }),
      el('div', { class: 'task__meta' },
        t.due ? el('span', { class: t.due < state.today && !done ? 'task__due task__due--earlier' : 'task__due', text: fmtDay(t.due) }) : null,
        t.priority === 'high' ? el('span', { class: 'badge', text: 'High' }) : null,
        t.size && t.size !== 'medium' ? el('span', { class: 'faint', text: t.size === 'big' ? 'Big task' : 'Small task' }) : null)),
    el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Edit ${nm(state, t.title)}`, onclick: () => h.onEditTask(t) }, 'Edit'));
}

export function renderDetail(project, state, h) {
  const p = projectProgress(project, state.milestones, state.tasks);
  const ms = state.milestones.filter((m) => m.projectId === project.id);
  const loose = state.tasks.filter((t) => t.projectId === project.id && !t.milestoneId);
  const done = project.status === 'done';

  const header = el('section', { class: 'card stack', dataset: { layoutKey: 'project-header' } },
    el('div', { class: 'row row--between' },
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: h.onBack }, '\u2190 All projects'),
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onEdit(project) }, 'Edit project')),
    el('h2', { class: 'goal__title', text: nm(state, project.title) }),
    el('div', { class: 'goal__meta muted' },
      project.category ? el('span', { text: nm(state, project.category) }) : null,
      el('span', { class: done ? 'badge badge--success' : 'badge', text: statusLabel(project.status) }),
      el('span', { text: `${priorityLabel(project.priority)} priority` }),
      project.deadline ? el('span', { text: `By ${fmtDay(project.deadline)}` }) : null),
    project.note ? el('p', { text: nm(state, project.note) }) : null,
    p.total ? el('div', { class: 'stack' }, el('strong', { text: `${p.done} of ${p.total} steps done` }), bar(p)) : el('p', { class: 'muted', text: 'Add milestones or tasks to track progress.' }),
    el('div', { class: 'row' },
      done
        ? el('button', { type: 'button', class: 'btn', onclick: () => h.onFinish(project, false) }, 'Reopen project')
        : el('button', { type: 'button', class: `btn ${p.complete ? 'btn--primary' : ''}`, onclick: () => h.onFinish(project, true) }, 'Mark as finished'),
      p.complete && !done ? el('span', { class: 'badge badge--success', text: 'All steps done' }) : null));

  const blocks = ms.map((m) => {
    const s = milestoneState(m, state.tasks);
    const tasks = state.tasks.filter((t) => t.milestoneId === m.id);
    return el('section', { class: 'card milestone stack', dataset: { layoutKey: `ms-${m.id}` } },
      el('div', { class: 'row row--between' },
        el('div', { class: 'row milestone__head' },
          s.hasTasks
            ? el('span', { class: `milestone__mark${s.done ? ' is-done' : ''}`, 'aria-hidden': 'true' }, '\u2713')
            : el('button', { type: 'button', class: `task__check${s.done ? ' is-done' : ''}`, 'aria-pressed': String(s.done), 'aria-label': `${nm(state, m.title)}: ${s.done ? 'reached, tap to reopen' : 'mark as reached'}`, onclick: () => h.onToggleMilestone(m.id, !s.done) }, '\u2713'),
          el('div', {}, el('div', { class: 'task__title', text: nm(state, m.title) }), el('div', { class: 'faint', text: s.hasTasks ? `${s.tasksDone} of ${s.tasksTotal} tasks` : 'Tick when reached' }))),
        el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Edit milestone ${nm(state, m.title)}`, onclick: () => h.onEditMilestone(m) }, 'Edit')),
      tasks.length ? el('div', { class: 'tasks-list' }, tasks.map((t) => taskRow(t, state, h))) : null,
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onAddTask({ milestoneId: m.id }) }, 'Add task'));
  });

  return el('div', { class: 'stack' }, header,
    el('div', { class: 'row row--between' }, el('h2', { class: 'card__title', text: 'Milestones' }),
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onAddMilestone() }, 'Add milestone')),
    blocks.length ? blocks : el('p', { class: 'faint', text: 'No milestones yet. They are checkpoints on the way, like "First working prototype".' }),
    el('section', { class: 'card stack', dataset: { layoutKey: 'project-loose' } },
      el('div', { class: 'row row--between' }, el('h2', { class: 'card__title', text: 'Other tasks' }),
        el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onAddTask({ milestoneId: '' }) }, 'Add task')),
      loose.length ? el('div', { class: 'tasks-list' }, loose.map((t) => taskRow(t, state, h))) : el('p', { class: 'faint', text: 'None yet.' })));
}

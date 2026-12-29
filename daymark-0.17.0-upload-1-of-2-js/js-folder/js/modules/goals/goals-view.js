/* ==========================================================================
   goals-view.js: the Goals tab (list of goals) and the goal detail screen
   (milestones with their tasks). Pure drawing.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { AREAS, goalProgress, milestoneState, formatDate } from './goals-logic.js';
import { taskRow } from './tasks-view.js';

const areaLabel = (id) => AREAS.find((a) => a.id === id)?.label || '';

function progressBar(p) {
  return el('div', { class: 'progress' }, el('div', { class: 'progress__bar', style: `--value: ${p.pct}` }));
}

function goalCard(goal, state, h) {
  const p = goalProgress(goal, state.milestones, state.tasks);
  return el('article', { class: 'goal card' },
    el('div', { class: 'row row--between' },
      el('h3', { class: 'goal__title', text: goal.title }),
      goal.area ? el('span', { class: 'badge', text: areaLabel(goal.area) }) : null),
    el('div', { class: 'goal__meta muted' },
      el('span', { text: p.total ? `${p.done} of ${p.total} steps` : 'No steps yet' }),
      goal.targetDate ? el('span', { text: `Target ${formatDate(goal.targetDate)}` }) : null),
    p.total ? progressBar(p) : null,
    el('button', { type: 'button', class: 'btn btn--sm goal__open', onclick: () => h.onOpenGoal(goal.id) }, 'Open'));
}

export function renderGoals(state, h) {
  const active = state.goals.filter((g) => g.status !== 'achieved');
  const achieved = state.goals.filter((g) => g.status === 'achieved');
  if (!state.goals.length) {
    return el('section', { class: 'card tasks-empty' },
      el('h2', { text: 'Set a goal worth working towards' }),
      el('p', { class: 'muted', text: 'A goal is a bigger outcome, like "Get my first deckhand job". Break it into milestones and tasks, and watch it fill up.' }),
      el('button', { type: 'button', class: 'btn btn--primary', onclick: h.onAddGoal }, 'Add your first goal'));
  }
  return el('div', { class: 'stack' },
    el('div', { class: 'grid' }, active.map((g) => goalCard(g, state, h))),
    achieved.length ? el('section', { class: 'tasks-group' },
      el('h2', { class: 'card__title', text: 'Achieved' }),
      el('div', { class: 'grid' }, achieved.map((g) => goalCard(g, state, h)))) : null);
}

export function renderGoalDetail(goal, state, h) {
  const p = goalProgress(goal, state.milestones, state.tasks);
  const ms = state.milestones.filter((m) => m.goalId === goal.id);
  const loose = state.tasks.filter((t) => t.goalId === goal.id && !t.milestoneId);
  const achieved = goal.status === 'achieved';

  const header = el('section', { class: 'card stack' },
    el('div', { class: 'row row--between' },
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: h.onBack }, '← All goals'),
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onEditGoal(goal) }, 'Edit goal')),
    el('h2', { class: 'goal__title', text: goal.title }),
    el('div', { class: 'goal__meta muted' },
      goal.area ? el('span', { text: areaLabel(goal.area) }) : null,
      goal.targetDate ? el('span', { text: `Target ${formatDate(goal.targetDate)}` }) : null,
      achieved ? el('span', { class: 'badge badge--success', text: 'Achieved' }) : null),
    goal.note ? el('p', { text: goal.note }) : null,
    p.total ? el('div', { class: 'stack' }, el('strong', { text: `${p.done} of ${p.total} steps done` }), progressBar(p)) : el('p', { class: 'muted', text: 'Add milestones or tasks to track progress.' }),
    el('div', { class: 'row' },
      achieved
        ? el('button', { type: 'button', class: 'btn', onclick: () => h.onAchieve(goal, false) }, 'Reopen goal')
        : el('button', { type: 'button', class: `btn ${p.complete ? 'btn--primary' : ''}`, onclick: () => h.onAchieve(goal, true) }, 'Mark as achieved'),
      p.complete && !achieved ? el('span', { class: 'badge badge--success', text: 'All steps done' }) : null));

  const milestoneBlocks = ms.map((m) => {
    const s = milestoneState(m, state.tasks);
    const tasks = state.tasks.filter((t) => t.milestoneId === m.id);
    return el('section', { class: 'card milestone stack' },
      el('div', { class: 'row row--between' },
        el('div', { class: 'row milestone__head' },
          s.hasTasks
            ? el('span', { class: `milestone__mark${s.done ? ' is-done' : ''}`, 'aria-hidden': 'true' }, '✓')
            : el('button', { type: 'button', class: `task__check${s.done ? ' is-done' : ''}`, 'aria-pressed': String(s.done),
                'aria-label': `${m.title}: ${s.done ? 'reached, tap to reopen' : 'mark as reached'}`,
                onclick: () => h.onToggleMilestone(m.id, !s.done) }, '✓'),
          el('div', {},
            el('div', { class: 'task__title', text: m.title }),
            el('div', { class: 'faint', text: s.hasTasks ? `${s.tasksDone} of ${s.tasksTotal} tasks` : 'Tick when reached' }))),
        el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Edit milestone ${m.title}`, onclick: () => h.onEditMilestone(m) }, 'Edit')),
      tasks.length ? el('div', { class: 'tasks-list' }, tasks.map((t) => taskRow(t, state, h, { showGoal: false }))) : null,
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onAddTask({ goalId: goal.id, milestoneId: m.id }) }, 'Add task'));
  });

  return el('div', { class: 'stack' }, header,
    el('div', { class: 'row row--between' },
      el('h2', { class: 'card__title', text: 'Milestones' }),
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onAddMilestone(goal) }, 'Add milestone')),
    milestoneBlocks.length ? milestoneBlocks : el('p', { class: 'faint', text: 'No milestones yet. They are checkpoints on the way, like "Finish the course".' }),
    el('section', { class: 'card stack' },
      el('div', { class: 'row row--between' },
        el('h2', { class: 'card__title', text: 'Other tasks for this goal' }),
        el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onAddTask({ goalId: goal.id, milestoneId: '' }) }, 'Add task')),
      loose.length ? el('div', { class: 'tasks-list' }, loose.map((t) => taskRow(t, state, h, { showGoal: false }))) : el('p', { class: 'faint', text: 'None yet.' })));
}

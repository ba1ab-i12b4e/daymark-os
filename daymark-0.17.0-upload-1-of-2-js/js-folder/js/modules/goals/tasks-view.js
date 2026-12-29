/* ==========================================================================
   tasks-view.js: the Tasks tab (quick add, Today / Upcoming / All / Done).
   Also exports taskRow, which the goal screen reuses.
   Pure drawing: data and callbacks come in, nothing is stored here.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { taskViews, dueLabel } from './goals-logic.js';

export function taskRow(task, { goals, today }, h, { showGoal = true } = {}) {
  const goal = showGoal && task.goalId ? goals.find((g) => g.id === task.goalId) : null;
  const done = !!task.doneAt;
  return el('article', { class: `task${done ? ' is-done' : ''}` },
    el('button', {
      type: 'button', class: `task__check${done ? ' is-done' : ''}`, 'aria-pressed': String(done),
      'aria-label': `${task.title}: ${done ? 'done, tap to reopen' : 'mark done'}`,
      onclick: () => h.onToggleTask(task.id, !done),
    }, '✓'),
    el('div', { class: 'task__body' },
      el('div', { class: 'task__title', text: task.title }),
      el('div', { class: 'task__meta' },
        task.due ? el('span', { class: task.due < today && !done ? 'task__due task__due--earlier' : 'task__due', text: dueLabel(task.due, today) }) : null,
        task.priority === 'high' ? el('span', { class: 'badge', text: 'High' }) : null,
        task.size && task.size !== 'medium' ? el('span', { class: 'faint', text: task.size === 'big' ? 'Big task' : 'Small task' }) : null,
        goal ? el('span', { class: 'faint', text: goal.title }) : null)),
    el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Edit ${task.title}`, onclick: () => h.onEditTask(task) }, 'Edit'));
}

const VIEWS = [['today', 'Today'], ['upcoming', 'Upcoming'], ['all', 'All'], ['done', 'Done']];

function group(title, tasks, state, h) {
  if (!tasks.length) return null;
  return el('section', { class: 'tasks-group' },
    el('h2', { class: 'card__title', text: title }),
    el('div', { class: 'card tasks-list' }, tasks.map((t) => taskRow(t, state, h))));
}

export function renderTasks(state, view, h) {
  const v = taskViews(state.tasks, state.today);

  const input = el('input', {
    class: 'input', type: 'text', maxlength: 100, autocomplete: 'off', 'aria-label': 'New task',
    placeholder: view === 'today' ? 'Add a task for today…' : 'Add a task…',
  });
  const quick = el('form', { class: 'task-quick', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const title = input.value;
    if (!title.trim()) return;
    input.value = '';
    h.onQuickAdd(title, view);
  } }, input,
    el('button', { type: 'submit', class: 'btn btn--primary' }, 'Add'),
    el('button', { type: 'button', class: 'btn', onclick: () => h.onAddTask(view) }, 'More options'));

  const tabs = el('div', { class: 'seg', role: 'tablist', 'aria-label': 'Task views' },
    VIEWS.map(([id, label]) => el('button', {
      type: 'button', role: 'tab', class: 'seg__btn', 'aria-selected': String(view === id), dataset: { view: id },
      onclick: () => h.onView(id),
    }, label)));

  let body;
  if (view === 'today') {
    const t = v.today;
    const empty = !t.earlier.length && !t.dueToday.length && !t.important.length;
    body = empty
      ? el('section', { class: 'card tasks-empty' }, el('p', { class: 'muted', text: 'Nothing due today. Add a task above, or enjoy the space.' }))
      : el('div', { class: 'stack' }, group('From earlier', t.earlier, state, h), group('Today', t.dueToday, state, h), group('Important', t.important, state, h));
  } else {
    const list = view === 'upcoming' ? v.upcoming : view === 'all' ? v.all : v.done;
    const emptyText = { upcoming: 'Nothing scheduled ahead.', all: 'No open tasks.', done: 'Finished tasks will appear here.' }[view];
    body = list.length
      ? el('div', { class: 'card tasks-list' }, list.map((t) => taskRow(t, state, h)))
      : el('section', { class: 'card tasks-empty' }, el('p', { class: 'muted', text: emptyText }));
  }
  return el('div', { class: 'stack' }, quick, tabs, body);
}

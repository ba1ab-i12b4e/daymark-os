/* ==========================================================================
   forms.js: the add / edit pop-ups for tasks, goals and milestones.
   They build the fields and hand the typed values to the callbacks.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { openFormDialog, field } from '../../ui/form-dialog.js';
import { AREAS, TASK_SIZES, TITLE_MAX, NOTE_MAX } from './goals-logic.js';

const text = (id, value, attrs = {}) => el('input', { class: 'input', id, type: 'text', maxlength: TITLE_MAX, value: value || '', autocomplete: 'off', ...attrs });
const option = (value, label, selected) => el('option', { value, text: label, selected });

/* openTaskForm({ task?, defaults?, goals, milestones, onSave(input), onDelete? }) */
export function openTaskForm({ task = null, defaults = {}, goals, milestones, onSave, onDelete }) {
  const start = task || defaults;
  const title = text('taskTitle', start.title, { placeholder: 'What needs doing?' });
  const due = el('input', { class: 'input', id: 'taskDue', type: 'date', value: start.due || '' });
  const priority = el('select', { class: 'select', id: 'taskPriority' },
    option('normal', 'Normal', start.priority !== 'high'), option('high', 'High (show on Today)', start.priority === 'high'));
  const size = el('select', { class: 'select', id: 'taskSize' },
    TASK_SIZES.map((s) => option(s.id, s.label, (start.size || 'medium') === s.id)));
  const activeGoals = goals.filter((g) => g.status !== 'achieved' || g.id === start.goalId);
  const goal = el('select', { class: 'select', id: 'taskGoal' },
    option('', 'No goal', !start.goalId), activeGoals.map((g) => option(g.id, g.title, g.id === start.goalId)));
  const milestone = el('select', { class: 'select', id: 'taskMilestone' });

  function fillMilestones() {
    const list = milestones.filter((m) => m.goalId === goal.value);
    milestone.replaceChildren(option('', 'No milestone', true),
      ...list.map((m) => option(m.id, m.title, m.id === start.milestoneId && goal.value === start.goalId)));
    milestone.closest('.field').hidden = list.length === 0;
  }
  const content = el('div', { class: 'stack' },
    field('Task', title), field('Due date (optional)', due), field('Priority', priority), field('Size (bigger tasks earn more XP)', size),
    field('Goal (optional)', goal), field('Milestone (optional)', milestone));
  goal.addEventListener('change', fillMilestones);
  fillMilestones();
  if (start.milestoneId) milestone.value = start.milestoneId;

  return openFormDialog({
    title: task ? 'Edit task' : 'New task', submitLabel: task ? 'Save' : 'Add task', content,
    onSave: () => onSave({ title: title.value, due: due.value, priority: priority.value, size: size.value, goalId: goal.value, milestoneId: milestone.value }),
    onDelete: task ? onDelete : null,
    deleteWarning: task ? `Delete "${task.title}"? This cannot be undone.` : '',
  });
}

/* openGoalForm({ goal?, onSave(input), onDelete?, milestoneCount?, taskCount? }) */
export function openGoalForm({ goal = null, onSave, onDelete, milestoneCount = 0, taskCount = 0 }) {
  const title = text('goalTitle', goal?.title, { placeholder: 'For example: Get my first deckhand job' });
  const area = el('select', { class: 'select', id: 'goalArea' },
    option('', 'No area', !goal?.area), AREAS.map((a) => option(a.id, a.label, goal?.area === a.id)));
  const target = el('input', { class: 'input', id: 'goalTarget', type: 'date', value: goal?.targetDate || '' });
  const note = el('textarea', { class: 'textarea', id: 'goalNote', rows: '3', maxlength: NOTE_MAX, placeholder: 'Why does this matter to you? (optional)' });
  note.value = goal?.note || '';
  return openFormDialog({
    title: goal ? 'Edit goal' : 'New goal', submitLabel: goal ? 'Save' : 'Add goal',
    content: el('div', { class: 'stack' }, field('Goal', title), field('Life area', area), field('Target date (optional)', target), field('Note', note)),
    onSave: () => onSave({ title: title.value, area: area.value, targetDate: target.value, note: note.value }),
    onDelete: goal ? onDelete : null,
    deleteWarning: goal ? `Delete "${goal.title}"${milestoneCount ? ` and its ${milestoneCount} milestone${milestoneCount === 1 ? '' : 's'}` : ''}? ${taskCount ? `Its ${taskCount} task${taskCount === 1 ? '' : 's'} will be kept.` : ''} This cannot be undone.` : '',
  });
}

/* openMilestoneForm({ milestone?, onSave(input), onDelete? }) */
export function openMilestoneForm({ milestone = null, onSave, onDelete }) {
  const title = text('msTitle', milestone?.title, { placeholder: 'For example: Finish the safety course' });
  return openFormDialog({
    title: milestone ? 'Edit milestone' : 'New milestone', submitLabel: milestone ? 'Save' : 'Add milestone',
    content: field('Milestone', title),
    onSave: () => onSave({ title: title.value }),
    onDelete: milestone ? onDelete : null,
    deleteWarning: milestone ? `Delete "${milestone.title}"? Its tasks stay on the goal. This cannot be undone.` : '',
  });
}

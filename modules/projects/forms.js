/* ==========================================================================
   projects/forms.js: the add / edit pop-ups for Projects.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { openFormDialog, field } from '../../ui/form-dialog.js';
import { STATUSES, PRIORITIES, SIZES, SUGGESTED_CATEGORIES } from './projects-logic.js';

const opt = (value, label, selected) => el('option', { value, text: label, selected });
const input = (id, value, max, ph = '', type = 'text') => el('input', { class: 'input', id, type, maxlength: type === 'text' ? max : null, autocomplete: 'off', placeholder: ph, value: value || '' });
const select = (id, list, current) => el('select', { class: 'select', id }, list.map((x) => opt(x.id, x.label, x.id === current)));

/* openProjectForm({ project?, categories, taskCount?, milestoneCount?, onSave, onDelete? }) */
export function openProjectForm({ project = null, categories = [], taskCount = 0, milestoneCount = 0, onSave, onDelete }) {
  const title = input('prTitle', project?.title, 100, 'For example: Speck personal AI');
  const list = el('datalist', { id: 'prCategories' }, [...new Set([...SUGGESTED_CATEGORIES, ...categories])].map((c) => el('option', { value: c })));
  const category = input('prCategory', project?.category, 30, 'Speck, Creative, Technical…'); category.setAttribute('list', 'prCategories');
  const status = select('prStatus', STATUSES.filter((s) => s.id !== 'done'), project?.status || 'active');
  const priority = select('prPriority', PRIORITIES, project?.priority || 'medium');
  const deadline = input('prDeadline', project?.deadline, 0, '', 'date');
  const note = el('textarea', { class: 'input', id: 'prNote', rows: 4, maxlength: 1000, placeholder: 'What is it, and what does "finished" look like?' }, project?.note || '');
  return openFormDialog({
    title: project ? 'Edit project' : 'New project', submitLabel: project ? 'Save' : 'Add project',
    content: el('div', { class: 'stack' }, field('Name', title), field('Category', category), list, field('Status', status), field('Priority', priority), field('Deadline (optional)', deadline), field('Notes', note)),
    onSave: () => onSave({ title: title.value, category: category.value, status: status.value, priority: priority.value, deadline: deadline.value, note: note.value }),
    onDelete: project ? onDelete : null,
    deleteWarning: project ? `Delete "${project.title}"? Its ${milestoneCount} milestone${milestoneCount === 1 ? '' : 's'} will be removed. Its ${taskCount} task${taskCount === 1 ? '' : 's'} will be kept, without the project.` : '',
  });
}

export function openMilestoneForm({ milestone = null, onSave, onDelete }) {
  const title = input('pmTitle', milestone?.title, 100, 'For example: First working prototype');
  return openFormDialog({
    title: milestone ? 'Edit milestone' : 'New milestone', submitLabel: milestone ? 'Save' : 'Add milestone',
    content: el('div', { class: 'stack' }, field('Milestone', title)),
    onSave: () => onSave({ title: title.value }),
    onDelete: milestone ? onDelete : null,
    deleteWarning: milestone ? 'Delete this milestone? Its tasks are kept on the project.' : '',
  });
}

/* openTaskForm({ task?, milestones, defaults?, onSave, onDelete? }) */
export function openTaskForm({ task = null, milestones = [], defaults = {}, onSave, onDelete }) {
  const start = { ...defaults, ...(task || {}) };
  const title = input('ptTitle', start.title, 100, 'What is the next step?');
  const due = input('ptDue', start.due, 0, '', 'date');
  const priority = el('select', { class: 'select', id: 'ptPriority' }, opt('normal', 'Normal', start.priority !== 'high'), opt('high', 'High (shows on Today)', start.priority === 'high'));
  const size = select('ptSize', SIZES, start.size || 'medium');
  const milestone = el('select', { class: 'select', id: 'ptMilestone' }, opt('', 'No milestone', !start.milestoneId), milestones.map((m) => opt(m.id, m.title, m.id === start.milestoneId)));
  return openFormDialog({
    title: task ? 'Edit task' : 'New task', submitLabel: task ? 'Save' : 'Add task',
    content: el('div', { class: 'stack' }, field('Task', title), field('Due date (optional)', due), field('Priority', priority), field('Size (bigger tasks earn more XP)', size), field('Milestone (optional)', milestone)),
    onSave: () => onSave({ title: title.value, due: due.value, priority: priority.value, size: size.value, milestoneId: milestone.value }),
    onDelete: task ? onDelete : null,
    deleteWarning: 'Delete this task? This cannot be undone.',
  });
}

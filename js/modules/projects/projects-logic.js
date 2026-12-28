/* ==========================================================================
   projects-logic.js: the rules of Projects. No screens, no storage.

   Three kinds of record (milestones and tasks are the SAME stores Goals uses;
   they just point at a project instead of a goal):
     project    { id, title, category, status, priority, deadline, note, doneAt, createdAt }
     milestone  { id, goalId: null, projectId, title, doneAt, createdAt }
     task       { id, title, due, priority, size, projectId, milestoneId, doneAt, createdAt }
   Progress counts steps: every milestone + every task with no milestone.
   ========================================================================== */

import { isRealDate } from '../../core/profile.js';
import { milestoneState, projectProgress } from '../../core/insights.js';

export const STATUSES = [
  { id: 'idea', label: 'Idea' }, { id: 'active', label: 'Active' }, { id: 'paused', label: 'Paused' }, { id: 'done', label: 'Finished' },
];
export const PRIORITIES = [{ id: 'high', label: 'High' }, { id: 'medium', label: 'Medium' }, { id: 'low', label: 'Low' }];
export const SIZES = [{ id: 'small', label: 'Small' }, { id: 'medium', label: 'Medium' }, { id: 'big', label: 'Big' }];
export const SUGGESTED_CATEGORIES = ['Speck', 'Creative', 'Technical', 'Other'];
export const statusLabel = (id) => STATUSES.find((s) => s.id === id)?.label || id;
export const priorityLabel = (id) => PRIORITIES.find((p) => p.id === id)?.label || id;

const text = (v, max, label, required = false) => {
  const s = String(v ?? '').trim().replace(/[ \t]+/g, ' ');
  if (required && !s) return { error: `Give it ${label}.` };
  if (s.length > max) return { error: `Keep ${label} to ${max} characters or fewer.` };
  return { value: s };
};
const date = (v, label) => {
  const s = String(v ?? '').trim();
  if (!s) return { value: '' };
  return isRealDate(s) ? { value: s } : { error: `That ${label} is not a real date.` };
};
const pick = (v, list, fallback) => (list.some((x) => x.id === v) ? v : fallback);

export function validateProject(i = {}) {
  const t = text(i.title, 100, 'a title', true); if (t.error) return { ok: false, error: t.error };
  const c = text(i.category, 30, 'the category'); if (c.error) return { ok: false, error: c.error };
  const n = text(i.note, 1000, 'the note'); if (n.error) return { ok: false, error: n.error };
  const d = date(i.deadline, 'deadline'); if (d.error) return { ok: false, error: d.error };
  const status = pick(i.status, STATUSES.filter((s) => s.id !== 'done'), 'active');
  return { ok: true, value: { title: t.value, category: c.value, note: n.value, deadline: d.value, status, priority: pick(i.priority, PRIORITIES, 'medium') } };
}
export function validateMilestone(i = {}) {
  const t = text(i.title, 100, 'a title', true); if (t.error) return { ok: false, error: t.error };
  return { ok: true, value: { title: t.value } };
}
export function validateTask(i = {}) {
  const t = text(i.title, 100, 'a title', true); if (t.error) return { ok: false, error: t.error };
  const d = date(i.due, 'due date'); if (d.error) return { ok: false, error: d.error };
  return { ok: true, value: { title: t.value, due: d.value || null, priority: i.priority === 'high' ? 'high' : 'normal', size: pick(i.size, SIZES, 'medium'), milestoneId: i.milestoneId || null } };
}

/* Filters for the list screen. */
export const VIEWS = [
  { id: 'active', label: 'Active', test: (p) => p.status === 'active' },
  { id: 'idea', label: 'Ideas', test: (p) => p.status === 'idea' },
  { id: 'paused', label: 'Paused', test: (p) => p.status === 'paused' },
  { id: 'done', label: 'Finished', test: (p) => p.status === 'done' },
];
const rank = { high: 0, medium: 1, low: 2 };
export const sortProjects = (list) => [...list].sort((a, b) =>
  (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1) || (a.deadline || '9999').localeCompare(b.deadline || '9999') || String(a.createdAt).localeCompare(String(b.createdAt)));

export { milestoneState, projectProgress };

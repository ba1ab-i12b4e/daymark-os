/* ==========================================================================
   core/data-tools.js: data areas, partial backups, spreadsheet (CSV) exports,
   counting what is stored and erasing chosen areas.
   Pure helpers where possible so they can be tested without a screen.
   ========================================================================== */

import * as db from './db.js';
import * as backup from './backup.js';
import { formatZarReal } from './money.js';
import { emit } from './events.js';

/* The parts of your data you can export or erase on their own. */
export const AREAS = [
  { id: 'habits',   label: 'Habits and check-ins',         stores: ['habits', 'checkins'] },
  { id: 'goals',    label: 'Goals, milestones and tasks (project ones too)',  stores: ['goals', 'milestones', 'tasks'] },
  { id: 'projects', label: 'Projects (the project list)',  stores: ['projects'] },
  { id: 'assistant', label: 'Assistant (saved replies)', stores: ['assistnotes'] },
  { id: 'progress', label: 'XP, pledges and achievements', stores: ['xp', 'pledges', 'achievements'] },
  { id: 'career',   label: 'Career (applications, contacts, certificates, notes)', stores: ['applications', 'contacts', 'skills', 'careerdocs', 'interviewqs'] },
  { id: 'finance',  label: 'Finance (entries, budgets, savings goals)', stores: ['transactions', 'budgets', 'savingsgoals'] },
];
const SETTINGS_AREA = { id: 'settings', label: 'Settings and About you', stores: ['settings'] };

/* ---------- Partial backup ---------- */

export async function buildPartialBackup(areaIds) {
  const full = await backup.buildBackup();
  const wanted = new Set([...AREAS, SETTINGS_AREA].filter((a) => areaIds.includes(a.id)).flatMap((a) => a.stores));
  const stores = {};
  for (const [name, records] of Object.entries(full.stores)) if (wanted.has(name)) stores[name] = records;
  return { ...full, partial: true, stores };
}

export const partialAreas = () => [...AREAS, SETTINGS_AREA];

/* ---------- CSV ---------- */

/* One cell: quotes when needed, and a leading ' on cells a spreadsheet could run as a formula. */
export function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const toCsv = (header, rows) => '\ufeff' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

export async function financeCsv() {
  const tx = (await db.getAll('transactions')).sort((a, b) => (a.date < b.date ? -1 : 1));
  const goals = Object.fromEntries((await db.getAll('savingsgoals')).map((g) => [g.id, g.title]));
  const kind = { income: 'Money in', expense: 'Money out', saving: 'Set aside' };
  return toCsv(['Date', 'Type', 'Category', 'Amount (rand)', 'Savings goal', 'Note'],
    tx.map((t) => [t.date, kind[t.type] || t.type, t.category || '', (t.amount / 100).toFixed(2), goals[t.goalId] || '', t.note || '']));
}

export async function tasksCsv() {
  const tasks = (await db.getAll('tasks')).sort((a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999')));
  return toCsv(['Task', 'Due', 'Size', 'Done on'], tasks.map((t) => [t.title, t.due || '', t.size || '', t.doneAt ? String(t.doneAt).slice(0, 10) : '']));
}

export async function habitsCsv() {
  const names = Object.fromEntries((await db.getAll('habits')).map((h) => [h.id, h.name]));
  const rows = (await db.getAll('checkins')).sort((a, b) => (a.date < b.date ? -1 : 1));
  return toCsv(['Date', 'Habit'], rows.map((c) => [c.date, names[c.habitId] || '(deleted habit)']));
}

export const CSV_EXPORTS = [
  { id: 'finance', label: 'Finance entries', file: 'daymark-finance', build: financeCsv },
  { id: 'tasks',   label: 'Tasks',            file: 'daymark-tasks',   build: tasksCsv },
  { id: 'habits',  label: 'Habit check-ins',  file: 'daymark-habit-checkins', build: habitsCsv },
];

export function saveText(filename, text, type = 'text/csv') {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/* ---------- What is stored ---------- */

export async function storeCounts() {
  const names = Object.keys(await db.schema([]));
  const out = [];
  for (const name of names.sort()) out.push({ name, count: await db.count(name) });
  return out;
}

/* ---------- Erasing ---------- */

/* Empties the stores of the chosen areas. Settings are only touched when 'settings' is chosen. */
export async function eraseAreas(areaIds) {
  const existing = Object.keys(await db.schema([]));
  const targets = partialAreas().filter((a) => areaIds.includes(a.id)).flatMap((a) => a.stores).filter((s) => existing.includes(s));
  for (const store of targets) await db.clear(store);
  emit('data:erased', { stores: targets });
  return targets;
}

/* ---------- Diagnostics (no personal data) ---------- */

export function diagnosticsText({ app, pwa, worker, info, counts }) {
  return [
    `Daymark OS ${app.version}`,
    `Saved copy version: ${worker ? worker.version : 'n/a'}; files cached: ${worker ? `${worker.cached} of ${worker.expected}` : 'n/a'}`,
    `Online: ${pwa.online}; installed as app: ${pwa.standalone}; offline ready: ${pwa.controlled}`,
    `Database: ${info.ok ? `version ${info.version}, ${info.stores.length} stores, persisted ${info.persisted}` : 'unavailable'}`,
    `Records: ${counts.map((c) => `${c.name} ${c.count}`).join(', ')}`,
    `Browser: ${navigator.userAgent}`,
    `Screen: ${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}`,
  ].join('\n');
}

export { formatZarReal };

/* ==========================================================================
   assistant-data.js: reads what the prompts need (read only) and saves notes.
   Store `assistnotes` (migration 8): { id, title, tag, body, createdAt }.
   ========================================================================== */

import { uid, todayISO } from '../../core/utils.js';
import { aboutLines } from '../../core/profile.js';
import { totalXp, levelInfo, projectProgress, weekStart, localDate, monthOf, monthTotals, shiftMonth, runway } from '../../core/insights.js';
import { habitsForToday, upcomingTasks, activeGoals } from '../../core/day-insights.js';
import { stageLabel } from '../../core/career-insights.js';
import { validateNote } from './assistant-logic.js';

const now = () => new Date().toISOString();
const read = (db, store) => db.getAll(store).catch(() => []);

/* Everything the prompt builders need, already tidied. Respects the sharing choice in About you. */
export async function snapshot(ctx, enabled) {
  const db = ctx.db; const today = todayISO(); const ws = weekStart(today);
  const [habits, checkins, tasks, goals, milestones, ledger, projects, applications, contacts, skills, transactions, budgets, savingsgoals] = await Promise.all(
    ['habits', 'checkins', 'tasks', 'goals', 'milestones', 'xp', 'projects', 'applications', 'contacts', 'skills', 'transactions', 'budgets', 'savingsgoals'].map((s) => read(db, s)));
  const rules = { levelBase: ctx.settings.get('progress.levelBase'), levelStep: ctx.settings.get('progress.levelStep') };
  const lvl = levelInfo(totalXp(ledger), rules);
  const mode = ctx.settings.get('profile.shareWithAi');
  const profile = ctx.settings.get('profile') || {};
  const projectName = new Map(projects.map((p) => [p.id, p.title]));
  const doneThisWeek = tasks.filter((t) => t.doneAt && localDate(t.doneAt) >= ws);
  const ym = monthOf(today); const mt = monthTotals(transactions, ym);
  const budgetOf = new Map(budgets.map((b) => [b.category, b.amount]));
  const savedBy = new Map();
  for (const t of transactions) if (t.type === 'saving') savedBy.set(t.goalId, (savedBy.get(t.goalId) || 0) + t.amount);
  const money = enabled.finance !== false && transactions.length ? {
    monthLabel: new Date(`${ym}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    income: mt.income, spent: mt.spent, saved: mt.saved,
    prevSpent: monthTotals(transactions, shiftMonth(ym, -1)).spent,
    runway: runway(transactions, today).months,
    categories: mt.byCategory.slice(0, 6).map((c) => ({ category: c.category, amount: c.amount, budget: budgetOf.get(c.category) || 0 })),
    goals: savingsgoals.slice(0, 5).map((g) => ({ title: g.title, target: g.target || 0, saved: savedBy.get(g.id) || 0 })),
  } : null;
  return {
    money,
    dateText: new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    name: mode === 'none' ? '' : (ctx.settings.get('profile.name') || ''),
    about: aboutLines(profile, mode, today).filter((l) => !l.startsWith('Name: ')),
    targetCareer: mode === 'selected' || mode === 'all' ? (profile.targetCareer || '') : '',
    qualifications: mode === 'selected' || mode === 'all' ? (profile.qualifications || '') : '',
    level: lvl.level, rank: lvl.rank, xp: lvl.total,
    tasks: upcomingTasks(tasks, today, 12).list.map((t) => ({ title: t.title, due: t.due, project: t.projectId ? projectName.get(t.projectId) : '' })),
    habits: enabled.habits === false ? [] : habitsForToday(habits, checkins, today).map((h) => ({ name: h.name, done: h.done })),
    goals: activeGoals(goals, milestones, tasks, 5).map(({ goal, progress }) => ({ title: goal.title, pct: progress.pct, area: goal.area })),
    projects: projects.filter((p) => p.status === 'active').slice(0, 5).map((p) => ({ title: p.title, pct: projectProgress(p, milestones, tasks).pct, deadline: p.deadline })),
    week: {
      xp: ledger.filter((e) => e.date >= ws).reduce((s, e) => s + (e.amount > 0 ? e.amount : 0), 0),
      checkins: checkins.filter((c) => c.date >= ws).length,
      tasksDone: doneThisWeek.slice(0, 15).map((t) => t.title),
    },
    career: {
      applications: applications.filter((a) => !['rejected', 'noreply', 'accepted'].includes(a.status)).slice(0, 12)
        .map((a) => ({ company: a.company, role: a.role, stage: stageLabel(a.status), followUp: a.followUp })),
      skills: skills.slice(0, 15).map((s) => ({ title: s.title, status: { have: 'have it', learning: 'in progress', want: 'want to get' }[s.status] || s.status, expires: s.expires })),
      contacts: contacts.filter((c) => c.followUp).slice(0, 8).map((c) => ({ name: c.name, kind: c.kind, org: c.org, followUp: c.followUp })),
    },
  };
}

/* ---------- Saved replies ---------- */
export async function loadNotes(db) {
  return (await db.getAll('assistnotes')).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}
export async function addNote(db, input) {
  const r = validateNote(input); if (!r.ok) throw new Error(r.error);
  const n = { id: uid('note'), ...r.value, createdAt: now() };
  await db.put('assistnotes', n);
  return n;
}
export async function updateNote(db, id, input) {
  const old = await db.get('assistnotes', id);
  if (!old) throw new Error('That note no longer exists.');
  const r = validateNote(input); if (!r.ok) throw new Error(r.error);
  const n = { ...old, ...r.value };
  await db.put('assistnotes', n);
  return n;
}
export const deleteNote = (db, id) => db.remove('assistnotes', id);

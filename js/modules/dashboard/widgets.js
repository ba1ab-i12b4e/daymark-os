/* ==========================================================================
   widgets.js: the Dashboard's cards. Each function receives the prepared data
   `d` and the callbacks `h`, and returns an element (or null to skip it).
   Pure drawing: nothing here saves anything.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { pledgePhase } from '../../core/insights.js';
import { bezel, ring, weekChart } from './graphics.js';
import { ago } from './dashboard-logic.js';

const signed = (n) => (n > 0 ? `+${n}` : String(n));
const fmtDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const TIME_LABEL = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', anytime: '' };

function card(id, title, link, ...body) {
  return el('section', { class: `card dash-card dash-card--${id}`, dataset: { widget: id } },
    el('header', { class: 'dash-card__head' },
      el('h2', { class: 'dash-card__title', text: title }),
      link ? el('a', { class: 'dash-card__link', href: link.href, text: link.text }) : null),
    ...body);
}

function tickRow(label, meta, done, onclick, aria) {
  return el('li', { class: `dash-row${done ? ' is-done' : ''}` },
    el('button', { type: 'button', class: `tick${done ? ' is-done' : ''}`, 'aria-pressed': String(done), 'aria-label': aria, onclick: (e) => { e.currentTarget.classList.toggle('is-done'); onclick(); } }, '✓'),
    el('div', { class: 'dash-row__body' }, el('div', { class: 'dash-row__label', text: label }), meta ? el('div', { class: 'faint', text: meta }) : null));
}

/* ---------- The level hero ---------- */
export function heroWidget(d) {
  const { info } = d;
  return el('section', { class: 'card dash-card dash-card--hero', dataset: { widget: 'hero' } },
    el('div', { class: 'hero' },
      el('div', { class: 'hero__dial' },
        bezel(info.pct, d.animateBezel),
        el('div', { class: 'hero__core' },
          el('div', { class: 'hero__level-label', text: 'Level' }),
          el('div', { class: 'hero__level', text: String(info.level) }),
          el('div', { class: 'hero__rank', text: info.rank }))),
      el('div', { class: 'hero__facts' },
        el('div', { class: 'hero__fact' }, el('div', { class: 'hero__num', text: `${signed(d.todayXp)}` }), el('div', { class: 'muted', text: 'XP today' })),
        el('div', { class: 'hero__fact' }, el('div', { class: 'hero__num', text: `${signed(d.weekXp)}` }), el('div', { class: 'muted', text: 'XP this week' })),
        el('div', { class: 'hero__fact' }, el('div', { class: 'hero__num', text: String(info.next - info.total) }), el('div', { class: 'muted', text: `XP to level ${info.level + 1}` })),
        el('a', { class: 'btn btn--sm hero__link', href: '#/progression', text: 'Open Progress' }))));
}

/* ---------- Today: tasks and habits ---------- */
export function todayWidget(d, h) {
  const parts = [];
  if (d.enabled.goals) {
    const t = d.tasks;
    parts.push(el('div', { class: 'dash-block' },
      el('h3', { class: 'dash-sub', text: 'Tasks' }),
      t.list.length
        ? el('ul', { class: 'dash-list' }, t.list.map((task) =>
            tickRow(task.title, [task.due && task.due < d.today ? 'From earlier' : task.due ? 'Today' : 'Important', task.priority === 'high' && task.due ? 'High priority' : ''].filter(Boolean).join(' · '), false, () => h.onTask(task.id, true), `${task.title}: mark done`)))
        : el('p', { class: 'muted dash-empty', text: 'No tasks due today.' }),
      t.more ? el('a', { class: 'faint', href: '#/goals', text: `${t.more} more in Tasks` }) : null));
  }
  if (d.enabled.habits) {
    const list = d.habits;
    const left = list.filter((x) => !x.done).length;
    parts.push(el('div', { class: 'dash-block' },
      el('h3', { class: 'dash-sub', text: list.length ? `Habits (${list.length - left} of ${list.length})` : 'Habits' }),
      list.length
        ? el('ul', { class: 'dash-list' }, list.map((hb) => tickRow(hb.name, TIME_LABEL[hb.timeOfDay], hb.done, () => h.onHabit(hb.id, !hb.done), `${hb.name}: ${hb.done ? 'done, tap to undo' : 'mark done'}`)))
        : el('p', { class: 'muted dash-empty' }, d.hasHabits ? 'No habits scheduled today.' : 'No habits yet. ', d.hasHabits ? null : el('a', { href: '#/habits', text: 'Add one' }))));
  }
  if (!parts.length) return null;
  return card('today', 'Today', null, el('div', { class: 'dash-split' }, ...parts));
}

/* ---------- Goals ---------- */
export function goalsWidget(d) {
  const list = d.goals;
  return card('goals', 'Goals', { href: '#/goals', text: 'All goals' },
    list.length
      ? el('ul', { class: 'dash-list' }, list.map(({ goal, progress }) =>
          el('li', { class: 'dash-row' },
            el('a', { class: 'goal-link', href: '#/goals' },
              ring(progress.pct),
              el('div', { class: 'dash-row__body' },
                el('div', { class: 'dash-row__label', text: goal.title }),
                el('div', { class: 'faint', text: [progress.total ? `${progress.done} of ${progress.total} steps` : 'No steps yet', goal.targetDate ? `by ${fmtDay(goal.targetDate)}` : ''].filter(Boolean).join(' · ') }))))))
      : el('p', { class: 'muted dash-empty' }, 'No active goals. ', el('a', { href: '#/goals', text: 'Set your first' })));
}

/* ---------- Pledges ---------- */
export function pledgesWidget(d) {
  const active = d.pledges.filter((p) => p.status === 'active');
  const waiting = active.filter((p) => pledgePhase(p, d.ledger, d.today).phase !== 'open').length;
  return card('pledges', 'Pledges', { href: '#/progression', text: 'Manage' },
    waiting ? el('p', { class: 'dash-alert' }, el('span', { class: 'badge badge--warning', text: 'Needs you' }), ` ${waiting === 1 ? 'A pledge is' : `${waiting} pledges are`} waiting for your decision.`) : null,
    active.length
      ? el('ul', { class: 'dash-list' }, active.slice(0, 3).map((p) => {
          const st = pledgePhase(p, d.ledger, d.today);
          const meta = st.phase === 'open' ? `by ${fmtDay(p.deadline)}` : st.phase === 'met' ? 'Target reached' : 'Deadline passed';
          return el('li', { class: 'dash-row' }, el('div', { class: 'dash-row__body' },
            el('div', { class: 'dash-row__label', text: p.title }),
            el('div', { class: 'faint', text: [`${p.stake} XP at stake`, p.type === 'tasks' ? `${Math.min(st.count, p.target)} of ${p.target} tasks` : '', meta].filter(Boolean).join(' · ') })));
        }))
      : el('p', { class: 'muted dash-empty', text: d.rules.pledgesEnabled ? 'No active pledges. A pledge puts XP behind a promise.' : 'Pledges are switched off.' }));
}

/* ---------- XP chart ---------- */
export function weekWidget(d) {
  const total = d.days.reduce((s, x) => s + x.earned, 0);
  return card('week', 'XP this week', { href: '#/progression', text: 'History' },
    weekChart(d.days), el('p', { class: 'faint', text: total ? `${total} XP earned in the last 7 days.` : 'Your first XP will appear here.' }));
}

/* ---------- Quick add and shortcuts ---------- */
export function quickWidget(d, h) {
  const input = el('input', { class: 'input', type: 'text', maxlength: 100, autocomplete: 'off', 'aria-label': 'New task for today', placeholder: 'Add a task for today' });
  const links = [['habits', 'Habits', '#/habits'], ['goals', 'Tasks and goals', '#/goals'], ['progression', 'Progress', '#/progression']]
    .filter(([id]) => d.enabled[id === 'progression' ? 'progression' : id]);
  return card('quick', 'Quick add', null,
    d.enabled.goals ? el('form', { class: 'task-quick', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; h.onQuickAdd(input.value); input.value = ''; } },
      input, el('button', { type: 'submit', class: 'btn btn--primary' }, 'Add task')) : null,
    el('div', { class: 'row dash-links' }, links.map(([, label, href]) => el('a', { class: 'btn btn--sm', href, text: label })),
      el('a', { class: 'btn btn--sm', href: '#/settings', text: 'Back up' })));
}

/* ---------- Status ---------- */
export function statusWidget(d) {
  const overdue = d.backupDays === null || d.backupDays >= 7;
  return card('status', 'Status', null,
    el('ul', { class: 'dash-list dash-list--plain' },
      el('li', { class: 'row row--between' }, el('span', { text: 'Connection' }), el('span', { class: `badge ${d.online ? 'badge--success' : 'badge--warning'}`, text: d.online ? 'Online' : 'Offline' })),
      el('li', { class: 'row row--between' }, el('span', { text: 'Last backup' }), el('span', { class: `badge ${overdue ? 'badge--warning' : 'badge--success'}`, text: ago(d.lastBackupAt) })),
      el('li', { class: 'row row--between' }, el('span', { text: 'Version' }), el('span', { class: 'muted', text: d.version }))));
}

export const WIDGET_BUILDERS = {
  hero: heroWidget, today: todayWidget, goals: goalsWidget, pledges: pledgesWidget,
  week: weekWidget, quick: quickWidget, status: statusWidget,
};

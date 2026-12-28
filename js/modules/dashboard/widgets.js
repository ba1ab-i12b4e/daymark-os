/* ==========================================================================
   widgets.js: the Dashboard's cards. Each function receives the prepared data
   `d` and the callbacks `h`, and returns an element (or null to skip it).
   Pure drawing: nothing here saves anything itself.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { pledgePhase } from '../../core/insights.js';
import { toast } from '../../ui/toast.js';
import { icon } from '../../ui/icons.js';
import { bezel, ring, weekChart, lifeRing, emblem, compass } from './graphics.js';
import { ago, dueLabel, dueTone, habitIcon, AREA_ICONS, dailyLine } from './dashboard-logic.js';
import { PROMPT_KINDS, buildPrompt } from './prompts.js';
import { formatZar } from '../../core/money.js';

const signed = (n) => (n > 0 ? `+${n}` : String(n));
const fmtDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/* A card with an icon + title row and an optional link on the right. */
function card(id, title, iconName, link, ...body) {
  return el('section', { class: `card dash-card dash-card--${id}`, dataset: { widget: id } },
    el('header', { class: 'dash-card__head' },
      el('h2', { class: 'dash-card__title' }, iconName ? icon(iconName, 18) : null, el('span', { text: title })),
      link ? el('a', { class: 'dash-card__link', href: link.href }, link.text, ' ', icon('arrow', 14)) : null),
    ...body);
}

function tickRow(label, meta, done, onclick, aria, tone) {
  return el('li', { class: `dash-row${done ? ' is-done' : ''}` },
    el('button', { type: 'button', class: `tick${done ? ' is-done' : ''}`, 'aria-pressed': String(done), 'aria-label': aria, onclick: (e) => { e.currentTarget.classList.toggle('is-done'); onclick(); } }, '\u2713'),
    el('div', { class: 'dash-row__body' }, el('div', { class: 'dash-row__label', text: label }), meta ? el('div', { class: 'faint', text: meta }) : null),
    tone ? el('span', { class: `dot dot--${tone}`, 'aria-hidden': 'true' }) : null);
}

/* ---------- Life progress ---------- */
export function lifeWidget(d) {
  const L = d.life;
  const cls = ['', 'bar--b', 'bar--c', 'bar--d', 'bar--e'];
  return card('life', 'Your life progress', 'target', { href: '#/goals', text: 'Goals' },
    L.hasGoals
      ? el('div', { class: 'life' },
          el('div', { class: 'life__ring' }, lifeRing(L.overall), el('div', { class: 'muted', text: 'Overall progress' })),
          el('ul', { class: 'life__areas' }, L.areas.map((a, i) =>
            el('li', { class: 'life__area' },
              el('span', { class: 'life__name' }, icon(AREA_ICONS[a.id] || 'star', 16), el('span', { text: a.label })),
              el('span', { class: `progress life__bar ${cls[i]}` }, el('span', { class: 'progress__bar', style: `width:${a.pct}%` })),
              el('span', { class: 'life__pct', text: `${a.pct}%` })))))
      : el('p', { class: 'muted dash-empty' }, 'Add a goal in any life area and your progress will build up here. ', el('a', { href: '#/goals', text: 'Set a goal' })));
}

/* ---------- Today's focus (tasks) ---------- */
export function todayWidget(d, h) {
  const t = d.tasks;
  return card('today', "Today's focus", 'target', null,
    el('div', { class: 'focus' },
      el('div', { class: 'focus__list' },
        t.list.length
          ? el('ul', { class: 'dash-list' }, t.list.map((task) =>
              tickRow(task.title, task.due && task.due < d.today ? 'From earlier' : task.due ? '' : 'Important', false, () => h.onTask(task.id, true), `${task.title}: mark done`)))
          : el('p', { class: 'muted dash-empty', text: 'Nothing due today. Add something below, or enjoy the space.' }),
        t.more ? el('a', { class: 'faint', href: '#/goals', text: `${t.more} more in Tasks` }) : null,
        el('a', { class: 'btn btn--sm dash-cta', href: '#/goals' }, 'View full plan ', icon('arrow', 14))),
      el('div', { class: 'focus__emblem' }, emblem())));
}

/* ---------- AI assistant: builds a prompt to paste into Claude ---------- */
let lastPrompt = '';   // survives a redraw so the text does not vanish when XP changes

export function assistantWidget(d) {
  const panel = el('div', { class: 'assist__out', hidden: lastPrompt ? null : true });
  const text = el('textarea', { class: 'textarea assist__text', readonly: true, rows: 8, 'aria-label': 'Prompt ready to paste into Claude' });

  async function copy() {
    try { await navigator.clipboard.writeText(text.value); toast('Prompt copied. Paste it into Claude.'); }
    catch (err) { text.focus(); text.select(); toast('Select the text and copy it.'); }
  }
  function show(kind, question) {
    lastPrompt = buildPrompt(kind, d.promptData, question);
    text.value = lastPrompt; panel.hidden = false;
    copy();
  }
  text.value = lastPrompt;
  panel.append(text, el('div', { class: 'row' },
    el('button', { type: 'button', class: 'btn btn--sm btn--primary', onclick: copy }, icon('copy', 14), ' Copy'),
    el('a', { class: 'btn btn--sm', href: 'https://claude.ai/new', target: '_blank', rel: 'noopener noreferrer' }, 'Open Claude'),
    el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => { lastPrompt = ''; panel.hidden = true; } }, 'Close')));

  const input = el('input', { class: 'input', type: 'text', maxlength: 300, autocomplete: 'off', 'aria-label': 'Ask anything', placeholder: 'Ask anything\u2026' });
  return card('assistant', 'AI assistant', 'claude', null,
    el('div', { class: 'assist' },
      el('div', { class: 'assist__top' },
        el('span', { class: 'assist__orb', 'aria-hidden': 'true' }, icon('claude', 26)),
        el('div', { class: 'assist__bubble', text: `How can I help${d.name ? `, ${d.name}` : ''}?` })),
      el('div', { class: 'assist__chips' }, PROMPT_KINDS.map((k) =>
        el('button', { type: 'button', class: 'chip', onclick: () => show(k.id) }, k.label))),
      el('form', { class: 'assist__ask', novalidate: true, onsubmit: (e) => { e.preventDefault(); show('ask', input.value); input.value = ''; } },
        input, el('button', { type: 'submit', class: 'btn btn--primary assist__send', 'aria-label': 'Build prompt' }, icon('send', 18))),
      el('p', { class: 'faint assist__note', text: 'Builds a prompt from your data and copies it. Nothing is sent anywhere until you paste it.' }),
      panel));
}

/* ---------- Upcoming tasks + quick add ---------- */
export function upcomingWidget(d, h) {
  const u = d.upcoming;
  const input = el('input', { class: 'input', type: 'text', maxlength: 100, autocomplete: 'off', 'aria-label': 'New task for today', placeholder: 'Add a task for today' });
  return card('upcoming', 'Upcoming tasks', 'tasks', { href: '#/goals', text: 'View all' },
    u.list.length
      ? el('ul', { class: 'dash-list dash-list--ruled' }, u.list.map((task) =>
          el('li', { class: 'dash-row' },
            el('button', { type: 'button', class: 'tick', 'aria-label': `${task.title}: mark done`, onclick: (e) => { e.currentTarget.classList.add('is-done'); h.onTask(task.id, true); } }, '\u2713'),
            el('div', { class: 'dash-row__body' }, el('div', { class: 'dash-row__label', text: task.title })),
            el('span', { class: `due due--${dueTone(task, d.today)}` }, dueLabel(task.due, d.today), el('span', { class: `dot dot--${dueTone(task, d.today)}`, 'aria-hidden': 'true' })))))
      : el('p', { class: 'muted dash-empty', text: 'No open tasks. Add one below.' }),
    u.more ? el('a', { class: 'faint', href: '#/goals', text: `${u.more} more in Tasks` }) : null,
    el('form', { class: 'task-quick dash-add', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; h.onQuickAdd(input.value); input.value = ''; } },
      input, el('button', { type: 'submit', class: 'btn btn--primary' }, 'Add task')));
}

/* ---------- Quick stats ---------- */
export function statsWidget(d) {
  const tile = (name, label, value, sub) => el('div', { class: 'stat' }, el('span', { class: 'stat__icon' }, icon(name, 22)), el('div', { class: 'stat__label', text: label }), el('div', { class: 'stat__value', text: value }), sub ? el('div', { class: 'faint', text: sub }) : null);
  return card('stats', 'Quick stats', 'stats', null,
    el('div', { class: 'stats' },
      tile('progression', 'Level', String(d.info.level), d.info.rank),
      tile('star', 'XP', String(d.info.total), `${d.info.next - d.info.total} to next`),
      tile('habits', 'Habits today', d.enabled.habits ? `${d.habits.filter((x) => x.done).length}/${d.habits.length}` : '\u2013', 'done'),
      tile('check', 'Tasks today', String(d.tasksDoneToday), 'finished')));
}

/* ---------- Level hero ---------- */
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
        el('div', { class: 'hero__fact' }, el('div', { class: 'hero__num', text: signed(d.todayXp) }), el('div', { class: 'muted', text: 'XP today' })),
        el('div', { class: 'hero__fact' }, el('div', { class: 'hero__num', text: signed(d.weekXp) }), el('div', { class: 'muted', text: 'XP this week' })),
        el('div', { class: 'hero__fact' }, el('div', { class: 'hero__num', text: String(info.next - info.total) }), el('div', { class: 'muted', text: `XP to level ${info.level + 1}` })),
        el('a', { class: 'btn btn--sm hero__link', href: '#/progression', text: 'Open Progress' }))));
}

/* ---------- Daily line ---------- */
export function quoteWidget(d) {
  return el('section', { class: 'card dash-card dash-card--quote', dataset: { widget: 'quote' } },
    compass(),
    el('div', {}, el('p', { class: 'quote__text', text: `\u201C${dailyLine(d.today)}\u201D` }), el('p', { class: 'faint', text: 'Today\u2019s line' })));
}

/* ---------- Habit tracker ---------- */
export function habitsWidget(d, h) {
  const list = d.habits.slice(0, 6);
  return card('habits', 'Habit tracker', 'leaf', { href: '#/habits', text: 'View habits' },
    list.length
      ? el('ul', { class: 'hab-strip' }, list.map((hb) =>
          el('li', {}, el('button', { type: 'button', class: `hab${hb.done ? ' is-done' : ''}`, 'aria-pressed': String(hb.done), 'aria-label': `${hb.name}: ${hb.done ? 'done, tap to undo' : 'mark done'}`, onclick: () => h.onHabit(hb.id, !hb.done) },
            el('span', { class: 'hab__ring' }, icon(hb.done ? 'check' : habitIcon(hb.name), 26)),
            el('span', { class: 'hab__name', text: hb.name })))))
      : el('p', { class: 'muted dash-empty' }, d.hasHabits ? 'No habits scheduled today.' : 'No habits yet. ', d.hasHabits ? null : el('a', { href: '#/habits', text: 'Add one' })));
}

/* ---------- System controls ---------- */
export function controlsWidget(d, h) {
  const btn = (name, label, onclick, sub) => el('button', { type: 'button', class: 'ctl', onclick },
    el('span', { class: 'ctl__icon' }, icon(name, 24)), el('span', { class: 'ctl__label', text: label }), sub ? el('span', { class: 'ctl__sub faint', text: sub }) : null);
  const styleName = { glass: 'Glass', hud: 'HUD', classic: 'Classic' }[d.style] || d.style;
  return card('controls', 'System controls', 'settings', null,
    el('div', { class: 'ctls' },
      btn('theme', 'Theme', h.onTheme, d.theme === 'dark' ? 'Dark' : 'Light'),
      btn('style', 'Style', h.onStyle, styleName),
      btn('layout', 'Layout', h.onLayout, 'Customise'),
      btn('backup', 'Backup', h.onBackup, ago(d.lastBackupAt)),
      el('a', { class: 'ctl', href: '#/settings' }, el('span', { class: 'ctl__icon' }, icon('settings', 24)), el('span', { class: 'ctl__label', text: 'Settings' }), el('span', { class: 'ctl__sub faint', text: d.version }))));
}

/* ---------- Money this month ---------- */
export function moneyWidget(d) {
  const m = d.money;
  const months = m.run.months;
  return card('money', 'Money this month', 'finance', { href: '#/finance', text: 'Finance' },
    m.any
      ? el('div', { class: 'money' },
          el('div', { class: 'money__row' }, el('span', { class: 'muted', text: 'Money in' }), el('strong', { text: formatZar(m.income) })),
          el('div', { class: 'money__row' }, el('span', { class: 'muted', text: 'Money out' }), el('strong', { text: formatZar(m.spent) })),
          el('div', { class: 'money__row' }, el('span', { class: 'muted', text: m.left < 0 ? 'Over by' : 'Left' }), el('strong', { class: m.left < 0 ? 'money__warn' : '', text: formatZar(Math.abs(m.left)) })),
          el('p', { class: 'faint', text: months === null ? `${formatZar(m.run.saved)} set aside.` : `${formatZar(m.run.saved)} set aside, about ${months < 1 ? '<1' : months.toFixed(1).replace('.', ',')} months of spending.` }))
      : el('p', { class: 'muted dash-empty' }, 'Nothing logged yet. ', el('a', { href: '#/finance', text: 'Add your first entry' })));
}

/* ---------- Projects ---------- */
export function projectsWidget(d) {
  const list = d.projects;
  const mask = (t) => (d.hideNames && t ? '\u2022\u2022\u2022\u2022' : t);
  return card('projects', 'Projects', 'projects', { href: '#/projects', text: 'All projects' },
    list.length
      ? el('ul', { class: 'dash-list' }, list.map(({ project, progress }) =>
          el('li', { class: 'dash-row' },
            el('a', { class: 'goal-link', href: '#/projects' },
              ring(progress.pct),
              el('div', { class: 'dash-row__body' },
                el('div', { class: 'dash-row__label', text: mask(project.title) }),
                el('div', { class: 'faint', text: [progress.total ? `${progress.done} of ${progress.total} steps` : 'No steps yet', project.deadline ? `by ${fmtDay(project.deadline)}` : ''].filter(Boolean).join(' \u00B7 ') }))))))
      : el('p', { class: 'muted dash-empty' }, 'No active projects. ', el('a', { href: '#/projects', text: 'Start one' })));
}

/* ---------- Career ---------- */
export function careerWidget(d) {
  const c = d.career;
  const hide = d.hideNames;
  const mask = (t) => (hide && t ? '\u2022\u2022\u2022\u2022' : t);
  return card('career', 'Career', 'career', { href: '#/career', text: 'Career' },
    c.total || c.certsTotal
      ? el('div', { class: 'money' },
          el('div', { class: 'money__row' }, el('span', { class: 'muted', text: 'Applications in progress' }), el('strong', { text: String(c.active) })),
          el('div', { class: 'money__row' }, el('span', { class: 'muted', text: 'At interview stage or later' }), el('strong', { text: String(c.interviews) })),
          el('div', { class: 'money__row' }, el('span', { class: 'muted', text: 'Certificates held' }), el('strong', { text: `${c.certsHave} of ${c.certsTotal}` })),
          c.next.length
            ? el('ul', { class: 'dash-list' }, c.next.map((x) => el('li', { class: 'dash-row' }, el('div', { class: 'dash-row__body' },
                el('div', { class: 'dash-row__label', text: x.kind === 'skill' ? x.title : mask(x.title) }),
                el('div', { class: 'faint', text: x.days === 0 ? 'Today' : x.days === 1 ? 'Tomorrow' : x.days < 0 ? `${-x.days} days ago` : `In ${x.days} days` })))))
            : el('p', { class: 'faint', text: 'Nothing needs you right now.' }))
      : el('p', { class: 'muted dash-empty' }, 'Nothing here yet. ', el('a', { href: '#/career', text: 'Add your first application' })));
}

/* ---------- Goals ---------- */
export function goalsWidget(d) {
  const list = d.goals;
  return card('goals', 'Goals', 'goals', { href: '#/goals', text: 'All goals' },
    list.length
      ? el('ul', { class: 'dash-list' }, list.map(({ goal, progress }) =>
          el('li', { class: 'dash-row' },
            el('a', { class: 'goal-link', href: '#/goals' },
              ring(progress.pct),
              el('div', { class: 'dash-row__body' },
                el('div', { class: 'dash-row__label', text: goal.title }),
                el('div', { class: 'faint', text: [progress.total ? `${progress.done} of ${progress.total} steps` : 'No steps yet', goal.targetDate ? `by ${fmtDay(goal.targetDate)}` : ''].filter(Boolean).join(' \u00B7 ') }))))))
      : el('p', { class: 'muted dash-empty' }, 'No active goals. ', el('a', { href: '#/goals', text: 'Set your first' })));
}

/* ---------- Pledges ---------- */
export function pledgesWidget(d) {
  const active = d.pledges.filter((p) => p.status === 'active');
  const waiting = active.filter((p) => pledgePhase(p, d.ledger, d.today).phase !== 'open').length;
  return card('pledges', 'Pledges', 'progression', { href: '#/progression', text: 'Manage' },
    waiting ? el('p', { class: 'dash-alert' }, el('span', { class: 'badge badge--warning', text: 'Needs you' }), ` ${waiting === 1 ? 'A pledge is' : `${waiting} pledges are`} waiting for your decision.`) : null,
    active.length
      ? el('ul', { class: 'dash-list' }, active.slice(0, 3).map((p) => {
          const st = pledgePhase(p, d.ledger, d.today);
          const meta = st.phase === 'open' ? `by ${fmtDay(p.deadline)}` : st.phase === 'met' ? 'Target reached' : 'Deadline passed';
          return el('li', { class: 'dash-row' }, el('div', { class: 'dash-row__body' },
            el('div', { class: 'dash-row__label', text: p.title }),
            el('div', { class: 'faint', text: [`${p.stake} XP at stake`, p.type === 'tasks' ? `${Math.min(st.count, p.target)} of ${p.target} tasks` : '', meta].filter(Boolean).join(' \u00B7 ') })));
        }))
      : el('p', { class: 'muted dash-empty', text: d.rules.pledgesEnabled ? 'No active pledges. A pledge puts XP behind a promise.' : 'Pledges are switched off.' }));
}

/* ---------- XP chart ---------- */
export function weekWidget(d) {
  const total = d.days.reduce((s, x) => s + x.earned, 0);
  return card('week', 'XP this week', 'stats', { href: '#/progression', text: 'History' },
    weekChart(d.days), el('p', { class: 'faint', text: total ? `${total} XP earned in the last 7 days.` : 'Your first XP will appear here.' }));
}

export const WIDGET_BUILDERS = {
  life: lifeWidget, today: todayWidget, assistant: assistantWidget, upcoming: upcomingWidget, stats: statsWidget,
  hero: heroWidget, quote: quoteWidget, habits: habitsWidget, controls: controlsWidget,
  goals: goalsWidget, pledges: pledgesWidget, week: weekWidget, money: moneyWidget, career: careerWidget, projects: projectsWidget,
};

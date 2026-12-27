/* ==========================================================================
   dashboard/index.js: the Dashboard (your command centre).
   It READS data from the other modules' stores and shows it. It never changes
   their data itself: ticking something sends a request event, and the owning
   module (Habits or Goals) does the saving and announces the result. That is
   how XP is awarded the same way wherever you tick.
   Requests sent:  habit:toggle-request, task:toggle-request, task:add-request
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap } from '../../ui/page.js';
import * as backup from '../../core/backup.js';
import * as pwa from '../../core/pwa.js';
import { levelInfo, totalXp } from '../../core/insights.js';
import {
  WIDGETS, arrangeWidgets, greeting, dailyLine, habitsForToday, tasksForToday, activeGoals, xpPerDay, todayXp, weekXp, focusLine,
} from './dashboard-logic.js';
import { WIDGET_BUILDERS } from './widgets.js';
import { pledgePhase } from '../../core/insights.js';

const REFRESH_EVENTS = [
  'habit:completed', 'habit:uncompleted', 'task:completed', 'task:uncompleted', 'task:added', 'xp:changed',
  'milestone:reached', 'milestone:unreached', 'goal:achieved', 'goal:reopened', 'pwa:status', 'registry:changed',
];
let lastBezelPct = null;   // the dial animates only when the level progress changed

export default {
  async render(container, ctx) {
    let alive = true;
    let editing = false;
    let timer = null;
    const grid = el('div', { class: 'dash-grid' });
    const head = el('header', { class: 'dash-head' });
    const panel = el('div', { class: 'dash-customise' });

    const enabledModule = (id) => { const e = ctx.registry.get(id); return !!e && e.enabled && e.status === 'ready'; };
    const rules = () => ({ levelBase: ctx.settings.get('progress.levelBase'), levelStep: ctx.settings.get('progress.levelStep'), pledgesEnabled: ctx.settings.get('progress.pledgesEnabled') !== false });

    async function gather() {
      const read = (store) => ctx.db.getAll(store).catch(() => []);
      const [habits, checkins, tasks, goals, milestones, ledger, pledges, info] = await Promise.all(
        ['habits', 'checkins', 'tasks', 'goals', 'milestones', 'xp', 'pledges'].map(read).concat(backup.getInfo().catch(() => ({}))));
      const today = todayISO();
      const r = rules();
      const lvl = levelInfo(totalXp(ledger), r);
      const todaysHabits = habitsForToday(habits, checkins, today);
      const todaysTasks = tasksForToday(tasks, today, 5);
      const waiting = pledges.filter((p) => p.status === 'active' && pledgePhase(p, ledger, today).phase !== 'open').length;
      const lastBackupAt = info.lastBackupAt || null;
      return {
        today, rules: r, ledger, pledges, info: lvl,
        todayXp: todayXp(ledger, today), weekXp: weekXp(ledger, today), days: xpPerDay(ledger, today),
        habits: todaysHabits, tasks: todaysTasks, hasHabits: habits.length > 0, hasTasks: tasks.length > 0,
        goals: activeGoals(goals, milestones, tasks, 4),
        lastBackupAt, backupDays: lastBackupAt ? Math.floor((Date.now() - new Date(lastBackupAt).getTime()) / 86400000) : null,
        online: pwa.getState().online !== false, version: ctx.app.version, waiting,
        enabled: { habits: enabledModule('habits'), goals: enabledModule('goals'), progression: enabledModule('progression') },
        animateBezel: lastBezelPct !== lvl.pct,
      };
    }

    const handlers = {
      onHabit: (habitId, done) => ctx.events.emit('habit:toggle-request', { habitId, date: todayISO(), done }),
      onTask: (taskId, done) => ctx.events.emit('task:toggle-request', { taskId, done }),
      onQuickAdd: (title) => ctx.events.emit('task:add-request', { title, due: todayISO() }),
    };

    function visibleWidgets(d) {
      const ids = arrangeWidgets(ctx.settings.get('dashboard.order'), ctx.settings.get('dashboard.hidden'));
      return ids.filter((id) => WIDGETS.find((w) => w.id === id).needs.every((m) => d.enabled[m]));
    }

    function drawHead(d) {
      const now = new Date();
      head.replaceChildren(
        el('div', { class: 'dash-head__top' },
          el('div', {},
            el('h1', { class: 'dash-greeting', text: greeting(now.getHours()) }),
            el('p', { class: 'dash-date', text: now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) })),
          el('button', { type: 'button', class: 'btn btn--sm', 'aria-pressed': String(editing), onclick: () => { editing = !editing; drawPanel(); } }, editing ? 'Done' : 'Customise')),
        el('p', { class: 'dash-focus', text: focusLine({ pledgesWaiting: d.enabled.progression ? d.waiting : 0, tasks: d.enabled.goals ? d.tasks : { list: [] }, habits: d.enabled.habits ? d.habits : [], hasHabits: d.hasHabits, hasTasks: d.hasTasks }) }),
        el('p', { class: 'faint dash-line', text: dailyLine(d.today) }));
    }

    async function saveLayout(order, hidden) {
      await ctx.settings.set('dashboard.order', order);
      await ctx.settings.set('dashboard.hidden', hidden);
    }

    function drawPanel() {
      if (!editing) { panel.replaceChildren(); panel.hidden = true; drawHead(data); return; }
      panel.hidden = false;
      const hidden = ctx.settings.get('dashboard.hidden');
      const order = arrangeWidgets(ctx.settings.get('dashboard.order'), []);
      const move = async (id, dir) => {
        const i = order.indexOf(id); const j = i + dir;
        if (j < 0 || j >= order.length) return;
        [order[i], order[j]] = [order[j], order[i]];
        await saveLayout(order, hidden); drawPanel(); drawGrid();
      };
      const toggle = async (id) => {
        const next = hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id];
        await saveLayout(order, next); drawPanel(); drawGrid();
      };
      panel.replaceChildren(el('section', { class: 'card stack' },
        el('h2', { class: 'dash-card__title', text: 'Customise the Dashboard' }),
        el('ul', { class: 'dash-list dash-list--plain' }, order.map((id, i) => {
          const w = WIDGETS.find((x) => x.id === id);
          const shown = !hidden.includes(id);
          return el('li', { class: 'row row--between' },
            el('span', { class: shown ? '' : 'muted', text: w.name }),
            el('span', { class: 'row' },
              el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Move ${w.name} earlier`, disabled: i === 0, onclick: () => move(id, -1) }, '↑'),
              el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Move ${w.name} later`, disabled: i === order.length - 1, onclick: () => move(id, 1) }, '↓'),
              el('button', { type: 'button', class: `btn btn--sm${shown ? ' btn--primary' : ''}`, 'aria-pressed': String(shown), onclick: () => toggle(id) }, shown ? 'Shown' : 'Hidden')));
        })),
        el('button', { type: 'button', class: 'btn btn--sm', onclick: async () => { await saveLayout([], []); drawPanel(); drawGrid(); } }, 'Reset layout')));
      drawHead(data);
    }

    let data = null;
    function drawGrid() {
      if (!alive || !data) return;
      const nodes = visibleWidgets(data).map((id) => WIDGET_BUILDERS[id](data, handlers)).filter(Boolean);
      grid.replaceChildren(...(nodes.length ? nodes : [el('section', { class: 'card tasks-empty' }, el('p', { class: 'muted', text: 'Every widget is hidden. Tap Customise to bring some back.' }))]));
      lastBezelPct = data.info.pct;
    }

    async function refresh() {
      try { data = await gather(); } catch (err) { grid.replaceChildren(el('section', { class: 'card' }, el('p', { text: `The Dashboard could not load: ${err.message}` }))); return; }
      if (!alive) return;
      drawHead(data); drawGrid();
    }
    const soon = () => { clearTimeout(timer); timer = setTimeout(refresh, 200); };

    panel.hidden = true;
    container.replaceChildren(pageWrap(head, panel, grid));
    await refresh();

    const watch = (name) => ctx.events.on(name, soon);
    const stops = [...REFRESH_EVENTS.map(watch), ctx.events.on('settings:changed', ({ path }) => { if (/^(dashboard|progress)\./.test(path)) soon(); })];
    this._stop = () => { alive = false; clearTimeout(timer); stops.forEach((s) => typeof s === 'function' && s()); };
  },

  destroy() { this._stop?.(); },
};

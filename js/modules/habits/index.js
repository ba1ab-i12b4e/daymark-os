/* ==========================================================================
   habits/index.js: the Habits module (screen controller).
   Loads data, shows the Today or Week tab, and saves changes.
   Announces ticks to the rest of the app with events (ctx.events):
     habit:completed   { habitId, date, name }
     habit:uncompleted { habitId, date, name }
   Other modules (for example Progress) can listen without importing this one.
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { toast } from '../../ui/toast.js';
import { loadAll, addHabit, updateHabit, deleteHabit, setCheckin } from './habits-data.js';
import { renderToday } from './today-view.js';
import { renderWeek } from './week-view.js';
import { openHabitForm } from './edit-form.js';

let tab = 'today';   // remembered while the app is open

export default {
  /* Other screens (the Dashboard) can ask for a tick with an event. */
  init(ctx) {
    ctx.events.on('habit:toggle-request', async ({ habitId, date, done }) => {
      if (ctx.registry.get('habits')?.enabled === false) return;
      try {
        await setCheckin(ctx.db, habitId, date, done, todayISO());
        const habit = await ctx.db.get('habits', habitId);
        ctx.events.emit(done ? 'habit:completed' : 'habit:uncompleted', { habitId, date, name: habit?.name || '' });
      } catch (err) { toast(err.message || 'Could not save that tick.'); }
    });
  },

  async render(container, ctx) {
    let state = { habits: [], ticks: new Map(), today: todayISO() };
    let alive = true;
    const content = el('div', { class: 'habits-content' });

    function draw() {
      if (!alive) return;
      const handlers = { onToggle: toggle, onEdit: edit, onAdd: add };
      content.replaceChildren(tab === 'today' ? renderToday(state, handlers) : renderWeek(state));
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    }

    async function reload() {
      const data = await loadAll(ctx.db);
      state = { ...data, today: todayISO() };
      draw();
    }

    async function toggle(habitId, date, done) {
      const set = state.ticks.get(habitId);
      if (!set) return;
      if (done) set.add(date); else set.delete(date);   // show it at once
      draw();
      try {
        await setCheckin(ctx.db, habitId, date, done, state.today);
        ctx.events.emit(done ? 'habit:completed' : 'habit:uncompleted', { habitId, date, name: state.habits.find((h) => h.id === habitId)?.name || '' });
      } catch (err) {
        if (done) set.delete(date); else set.add(date);   // put it back
        draw();
        toast(err.message || 'Could not save that tick.');
      }
    }

    function add() {
      openHabitForm({
        onSave: async (input) => { await addHabit(ctx.db, input); await reload(); toast('Habit added'); },
      });
    }

    function edit(habit) {
      openHabitForm({
        habit,
        tickCount: (state.ticks.get(habit.id) || new Set()).size,
        onSave: async (input) => { await updateHabit(ctx.db, habit.id, input); await reload(); toast('Habit saved'); },
        onDelete: async () => { await deleteHabit(ctx.db, habit.id); await reload(); toast('Habit deleted'); },
      });
    }

    const tabs = el('div', { class: 'habits-tabs', role: 'tablist' },
      ['today', 'week'].map((id) => el('button', {
        type: 'button', role: 'tab', class: 'habits-tab', dataset: { tab: id },
        onclick: () => { tab = id; draw(); },
      }, id === 'today' ? 'Today' : 'Week')));

    const addButton = el('button', { type: 'button', class: 'btn btn--primary', onclick: add }, 'Add habit');

    container.replaceChildren(pageWrap(
      pageHeader(ctx.meta.name, 'Small steps, counted by the week.'),
      el('div', { class: 'row row--between habits-bar' }, tabs, addButton),
      content));

    try {
      await reload();
    } catch (err) {
      content.replaceChildren(el('section', { class: 'card' }, el('p', { text: `Habits could not load: ${err.message}` })));
    }

    this._stop = () => { alive = false; };
  },

  destroy() { this._stop?.(); },
};

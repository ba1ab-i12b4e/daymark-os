/* ==========================================================================
   finance/index.js: the Finance module (screen controller). Rand (ZAR), kept on this device.
   Announces (ctx.events), for Progress to listen to:
     finance:week-logged    { weekStart, days }   money logged on 3 or more days of a week
     finance:week-unlogged  { weekStart }         it dropped below 3 days (entry removed or moved)
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { toast } from '../../ui/toast.js';
import { openFormDialog } from '../../ui/form-dialog.js';
import { parseAmount } from '../../core/money.js';
import { loggedDays, weekStart } from '../../core/insights.js';
import * as data from './finance-data.js';
import { validateCategory } from './finance-logic.js';
import { openTransactionForm, openSavingsGoalForm, openHorizonsForm } from './forms.js';
import { monthBar, renderOverview, renderTransactions, renderBudget, renderSavings } from './finance-view.js';

export const LOG_DAYS_NEEDED = 3;
const nav = { tab: 'overview', ym: null, filter: 'all' };   // remembered while the app is open

export default {
  async render(container, ctx) {
    const today = todayISO();
    if (!nav.ym) nav.ym = today.slice(0, 7);
    let state = { transactions: [], budgets: [], goals: [], categories: [], ym: nav.ym, today, filter: nav.filter };
    let alive = true;
    const content = el('div', { class: 'fin-content' });
    const monthHost = el('div');
    const addButton = el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'Add entry');

    const categories = () => ctx.settings.get('finance.categories');
    const horizons = () => ({ y1: ctx.settings.get('finance.goals.y1'), y3: ctx.settings.get('finance.goals.y3'), y5: ctx.settings.get('finance.goals.y5'), y10: ctx.settings.get('finance.goals.y10') });

    function draw() {
      if (!alive) return;
      state = { ...state, ym: nav.ym, filter: nav.filter, categories: categories(), horizons: horizons(), showGoals: ctx.settings.get('finance.showGoals'), today };
      const hidden = ctx.settings.get('privacy.hideAmounts');
      privacyBtn.textContent = hidden ? 'Show amounts' : 'Hide amounts';
      privacyBtn.setAttribute('aria-pressed', String(hidden));
      const view = { overview: renderOverview, transactions: renderTransactions, budget: renderBudget, savings: renderSavings }[nav.tab];
      content.replaceChildren(view(state, h));
      monthHost.replaceChildren(nav.tab === 'savings' ? '' : monthBar(state, h));
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === nav.tab)));
    }
    async function reload() { state = { ...state, ...(await data.loadAll(ctx.db)) }; draw(); }

    /* After a change, tell Progress whether each affected week now counts as "logged". */
    async function announceWeeks(dates) {
      const all = await ctx.db.getAll('transactions');
      for (const ws of new Set(dates.filter(Boolean).map(weekStart))) {
        const days = loggedDays(all, ws);
        if (days >= LOG_DAYS_NEEDED) ctx.events.emit('finance:week-logged', { weekStart: ws, days });
        else ctx.events.emit('finance:week-unlogged', { weekStart: ws });
      }
    }
    async function run(fn, message) {
      try { const r = await fn(); await reload(); if (message) toast(message); return r; }
      catch (err) { toast(err.message || 'Something went wrong.'); await reload().catch(() => {}); return null; }
    }

    const h = {
      onTab(id) { nav.tab = id; draw(); },
      onMonth(ym) { nav.ym = ym; draw(); },
      onFilter(id) { nav.filter = id; draw(); },

      onAdd(defaults = {}) {
        openTransactionForm({ defaults: { date: today, ...defaults }, categories: categories(), goals: state.goals, today,
          onSave: async (input) => { const t = await data.addTransaction(ctx.db, input); nav.ym = t.date.slice(0, 7); await reload(); await announceWeeks([t.date]); toast('Entry added'); } });
      },
      onAddSaving(goalId) { h.onAdd({ type: 'saving', goalId }); },
      onEdit(tx) {
        openTransactionForm({ tx, categories: categories(), goals: state.goals, today,
          onSave: async (input) => { const { old, entry } = await data.updateTransaction(ctx.db, tx.id, input); await reload(); await announceWeeks([old.date, entry.date]); toast('Entry saved'); },
          onDelete: async () => { const old = await data.deleteTransaction(ctx.db, tx.id); await reload(); await announceWeeks([old?.date]); toast('Entry deleted'); } });
      },

      async onBudget(category, text) {
        const cents = text.trim() ? parseAmount(text) : 0;
        if (text.trim() && !cents) { toast('Type an amount above zero, or clear the box.'); return draw(); }
        await run(() => data.setBudget(ctx.db, category, cents), cents ? 'Budget saved' : 'Budget cleared');
      },
      async onAddCategory(label) {
        const r = validateCategory(label, categories());
        if (!r.ok) { toast(r.error); return; }
        await ctx.settings.set('finance.categories', [...categories(), r.value]);
        draw();
      },
      onRemoveCategory(category) {
        if (categories().length <= 1) { toast('Keep at least one category.'); return; }
        openFormDialog({ title: `Remove "${category}"?`, submitLabel: 'Remove',
          content: el('p', { class: 'muted', text: 'Past entries keep this category name. Its budget is cleared.' }),
          onSave: async () => {
            await ctx.settings.set('finance.categories', categories().filter((c) => c !== category));
            await data.removeBudget(ctx.db, category);
            await reload();
          } });
      },

      async onTogglePrivacy() { await ctx.settings.set('privacy.hideAmounts', !ctx.settings.get('privacy.hideAmounts')); draw(); },
      async onToggleGoals() { await ctx.settings.set('finance.showGoals', !ctx.settings.get('finance.showGoals')); draw(); },
      onEditHorizons() {
        openHorizonsForm({ goals: horizons(), onSave: async (g) => {
          for (const k of ['y1', 'y3', 'y5', 'y10']) await ctx.settings.set(`finance.goals.${k}`, g[k]);
          draw(); toast('Financial goals saved');
        } });
      },
      onAddGoal() {
        openSavingsGoalForm({ onSave: async (input) => { await data.addSavingsGoal(ctx.db, input); nav.tab = 'savings'; await reload(); toast('Savings goal added'); } });
      },
      onEditGoal(goal) {
        openSavingsGoalForm({ goal,
          onSave: async (input) => { await data.updateSavingsGoal(ctx.db, goal.id, input); await reload(); toast('Goal saved'); },
          onDelete: async () => { await data.deleteSavingsGoal(ctx.db, goal.id); await reload(); toast('Goal deleted'); } });
      },
    };

    const tabs = el('div', { class: 'seg', role: 'tablist' },
      [['overview', 'Overview'], ['transactions', 'Entries'], ['budget', 'Budget'], ['savings', 'Savings']].map(([id, label]) => el('button', {
        type: 'button', role: 'tab', class: 'seg__btn', dataset: { tab: id }, onclick: () => h.onTab(id),
      }, label)));
    const privacyBtn = el('button', { type: 'button', class: 'btn btn--ghost', title: 'Hide every rand amount, for when others can see your screen', onclick: () => h.onTogglePrivacy() }, 'Hide amounts');
    const goalButton = el('button', { type: 'button', class: 'btn', onclick: () => h.onAddGoal() }, 'New savings goal');

    container.replaceChildren(pageWrap(
      pageHeader('Finance', 'Rand in, rand out, and what you keep. Stays on this device.'),
      el('div', { class: 'row row--between goals-bar' }, tabs, el('div', { class: 'row' }, privacyBtn, goalButton, addButton)),
      monthHost, content));

    try { await reload(); }
    catch (err) { content.replaceChildren(el('section', { class: 'card' }, el('p', { text: `Finance could not load: ${err.message}` }))); }

    this._stop = () => { alive = false; };
  },
  destroy() { this._stop?.(); },
};

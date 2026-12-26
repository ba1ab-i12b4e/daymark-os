/* ==========================================================================
   progression/index.js: the Progress module (XP, levels, pledges).
   init() starts listening to events from Habits and Goals (see listeners.js).
   render() shows the screens. Announces:
     xp:changed            { delta, total, level, rank }
     achievement:unlocked  { id }
   ========================================================================== */

import { el, todayISO } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { toast } from '../../ui/toast.js';
import { rulesFrom, levelInfo, totalXp } from './progress-logic.js';
import { loadAll, addPledge, cancelPledge, settlePledge } from './progress-data.js';
import { attachListeners } from './listeners.js';
import { renderOverview, renderAchievements, renderHistory } from './overview-view.js';
import { renderPledges, openPledgeForm, confirmDialog } from './pledges-view.js';
import { renderRules } from './rules-view.js';

const TABS = [['overview', 'Overview'], ['pledges', 'Pledges'], ['achievements', 'Achievements'], ['history', 'History'], ['rules', 'Rules']];
let tab = 'overview';
let api = null;   // the XP queue, created in init()

export default {
  init(ctx) { api = attachListeners(ctx); },

  async render(container, ctx) {
    let alive = true;
    let state = null;
    const content = el('div', { class: 'progress-content' });
    const rules = () => rulesFrom((p) => ctx.settings.get(p));

    const h = {
      settings: ctx.settings,
      unlockedCount: 0,
      onTab(id) { tab = id; reload(); },
      onSaved: () => reload(),
      onNewPledge: () => openPledgeForm({ today: state.today,
        onSave: async (input) => { await addPledge(ctx.db, rules(), input, state.today); await reload(); toast('Pledge made. Good luck.'); } }),
      onCancel: async (p) => { try { await cancelPledge(ctx.db, p.id); await reload(); toast('Pledge cancelled'); } catch (e) { toast(e.message); await reload(); } },
      onSettle: (p, outcome) => settle(p, outcome),
      onConfirmLoss: (p, amount) => confirmDialog({
        title: 'Settle as missed?', submitLabel: amount ? `Lose ${amount} XP` : 'Settle', 
        message: amount ? `"${p.title}" will cost you ${amount} XP${amount < p.stake ? ` (the stake was ${p.stake}, limited by your weekly cap or your XP)` : ''}. Your level may change.` : `"${p.title}" will be settled as missed. It costs nothing right now.`,
        onConfirm: () => settle(p, 'lost') }),
      onConfirmExcuse: (p) => confirmDialog({
        title: 'Use your "Life happened" token?', submitLabel: 'Use the token',
        message: `"${p.title}" will be cancelled with no XP lost. You get one token a month.`,
        onConfirm: () => settle(p, 'excused') }),
    };

    async function settle(p, outcome) {
      try {
        const result = await api.change(async () => {
          const r = await settlePledge(ctx.db, rules(), p.id, outcome, state.today);
          return { entry: r.entry };
        });
        if (outcome === 'excused') toast('Pledge cancelled. Take it easy.');
        else if (outcome === 'lost' && result && !result.entry?.amount) toast('Pledge settled');
      } catch (err) { toast(err.message || 'Could not settle that pledge.'); }
      await reload();
    }

    async function reload() {
      await api.flush();
      const data = await loadAll(ctx.db);
      const r = rules();
      state = { ...data, today: todayISO(), rules: r, info: levelInfo(totalXp(data.ledger), r) };
      h.unlockedCount = data.achievements.length;
      draw();
    }

    function draw() {
      if (!alive || !state) return;
      const view = { overview: () => renderOverview(state, h), pledges: () => renderPledges(state, h),
        achievements: () => renderAchievements(state), history: () => renderHistory(state), rules: () => renderRules(state, h) }[tab]();
      content.replaceChildren(view);
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    }

    const tabs = el('div', { class: 'seg', role: 'tablist' },
      TABS.map(([id, label]) => el('button', { type: 'button', role: 'tab', class: 'seg__btn', dataset: { tab: id }, onclick: () => h.onTab(id) }, label)));

    container.replaceChildren(pageWrap(
      pageHeader('Progress', 'Effort turns into XP. Keep your word and it grows faster.'),
      el('div', { class: 'goals-bar' }, tabs),
      content));

    try { await reload(); }
    catch (err) { content.replaceChildren(el('section', { class: 'card' }, el('p', { text: `Progress could not load: ${err.message}` }))); }

    this._stop = () => { alive = false; };
  },
  destroy() { this._stop?.(); },
};

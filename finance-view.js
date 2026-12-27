/* ==========================================================================
   finance-view.js: the four Finance tabs. Pure drawing: they get the loaded
   `state` and the callbacks `h`, and return elements.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { formatZar, amountToInput } from '../../core/money.js';
import { monthTotals, monthSeries, runway, totalSaved, shiftMonth } from '../../core/insights.js';
import { icon } from '../../ui/icons.js';
import { budgetStatus, groupByDay, savedPerGoal, typeLabel, goalLadder } from './finance-logic.js';

const NS = 'http://www.w3.org/2000/svg';
const monthName = (ym) => new Date(ym + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const shortMonth = (ym) => new Date(ym + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'short' });
const dayName = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/* ---------- Shared bits ---------- */

export function monthBar(state, h) {
  const current = state.ym === state.today.slice(0, 7);
  return el('div', { class: 'fin-month' },
    el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': 'Previous month', onclick: () => h.onMonth(shiftMonth(state.ym, -1)) }, '\u2039'),
    el('strong', { class: 'fin-month__label', text: monthName(state.ym) }),
    el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': 'Next month', onclick: () => h.onMonth(shiftMonth(state.ym, 1)) }, '\u203A'),
    current ? null : el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onMonth(state.today.slice(0, 7)) }, 'This month'));
}

function bar(pct, tone = '') {
  return el('span', { class: `progress fin-bar${tone ? ' fin-bar--' + tone : ''}` }, el('span', { class: 'progress__bar', style: `width:${Math.max(0, Math.min(100, pct))}%` }));
}

function emptyCard(title, text, action) {
  return el('section', { class: 'card fin-empty' }, el('h2', { class: 'card__title', text: title }), el('p', { class: 'muted', text }), action || null);
}

function monthsChart(series) {
  const max = Math.max(1, ...series.flatMap((s) => [s.income, s.spent]));
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 300 130');
  svg.setAttribute('class', 'fin-chart');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Money in and money out for the last six months');
  const mk = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) n.setAttribute(k, String(v)); if (text !== undefined) n.textContent = text; return n; };
  series.forEach((s, i) => {
    const x = 10 + i * 48;
    const hi = Math.round((s.income / max) * 90), hs = Math.round((s.spent / max) * 90);
    svg.append(mk('rect', { x, y: 100 - Math.max(hi, s.income ? 3 : 0), width: 17, height: Math.max(hi, s.income ? 3 : 0), rx: 6, class: 'fin-chart__in' }));
    svg.append(mk('rect', { x: x + 20, y: 100 - Math.max(hs, s.spent ? 3 : 0), width: 17, height: Math.max(hs, s.spent ? 3 : 0), rx: 6, class: 'fin-chart__out' }));
    svg.append(mk('text', { x: x + 18, y: 118, 'text-anchor': 'middle', class: 'fin-chart__label' }, shortMonth(s.ym)));
  });
  return svg;
}

/* ---------- Financial goals: 1, 3, 5 and 10 years (joined) ---------- */
export function horizonsCard(state, h) {
  if (!state.showGoals) {
    return el('section', { class: 'card fin-horizons fin-horizons--hidden' },
      el('div', { class: 'row row--between' },
        el('span', { class: 'muted', text: 'Financial goals are hidden.' }),
        el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onToggleGoals() }, 'Show goals')));
  }
  const saved = totalSaved(state.transactions);
  const lad = goalLadder(saved, state.horizons);
  const track = el('div', { class: 'fin-track', role: 'img', 'aria-label': `${lad.overallPct}% of the way to your furthest goal` },
    el('div', { class: 'fin-track__fill', style: `width:${lad.overallPct}%` }),
    lad.markers.map((m) => el('span', { class: 'fin-track__mark' + (saved >= (state.horizons[m.id] || 0) ? ' is-reached' : ''), style: `left:${m.at}%` })),
    lad.markers.map((m) => el('span', { class: 'fin-track__label', style: `left:${m.at}%`, text: m.label })));
  return el('section', { class: 'card fin-horizons' },
    el('div', { class: 'row row--between' },
      el('h2', { class: 'card__title', text: 'Financial goals' }),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onEditHorizons() }, 'Edit goals'),
        el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => h.onToggleGoals() }, 'Hide'))),
    el('p', { class: 'muted', text: `One running total: ${formatZar(saved)} set aside so far. The goals are joined: each one carries on from the one before it.` }),
    lad.end ? track : null,
    el('ul', { class: 'fin-list fin-steps' }, lad.stages.map((st) => {
      const isNow = st.id === lad.currentId;
      if (!st.decided) {
        return el('li', { class: 'fin-hz fin-hz--later' },
          el('div', { class: 'fin-hz__head' }, el('strong', { text: st.label }), el('span', { class: 'fin-hz__target', text: 'To be decided' })),
          el('div', { class: 'faint' }, st.from ? `It will carry on from ${formatZar(st.from)}. ` : '', el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => h.onEditHorizons() }, 'Set target')));
      }
      return el('li', { class: 'fin-hz' + (isNow ? ' is-now' : '') + (st.reached ? ' is-done' : '') },
        el('div', { class: 'fin-hz__head' }, el('strong', { text: st.label }), el('span', { class: 'fin-hz__target', text: formatZar(st.target) })),
        el('div', { class: 'faint', text: st.from ? `Carries on from ${formatZar(st.from)} to ${formatZar(st.target)}` : `From R 0 to ${formatZar(st.target)}` }),
        bar(st.pct, st.reached ? 'done' : ''),
        el('div', { class: 'faint', text: st.reached ? 'Reached. Well done.'
          : isNow ? `You are here: ${st.pct}% of this step. ${formatZar(st.remaining)} to go, about ${formatZar(st.perMonth)} a month from today.`
          : `Starts once you reach ${formatZar(st.from)}. ${formatZar(st.remaining)} to go in total.` }));
    })),
    lad.allReached ? el('p', { class: 'faint', text: 'Every goal reached. Time to set the next one.' }) : null);
}

/* ---------- Overview ---------- */
export function renderOverview(state, h) {
  const t = monthTotals(state.transactions, state.ym);
  const run = runway(state.transactions, state.today);
  if (!state.transactions.length) {
    return el('div', { class: 'stack' }, emptyCard('Start with one entry', 'Add what came in and what went out. A few minutes a week is plenty: logging money on three days in a week even earns a little XP. Everything stays on this device.',
      el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAdd() }, 'Add your first entry'))), horizonsCard(state, h));
  }
  const leftTone = t.left < 0 ? 'warn' : '';
  const sum = (label, value, tone, sub) => el('div', { class: `fin-sum${tone ? ' fin-sum--' + tone : ''}` }, el('div', { class: 'muted', text: label }), el('div', { class: 'fin-sum__value', text: value }), sub ? el('div', { class: 'faint', text: sub }) : null);
  const top = t.byCategory.slice(0, 6);
  const otherTotal = t.byCategory.slice(6).reduce((s, c) => s + c.amount, 0);
  const rows = otherTotal ? [...top, { category: 'Everything else', amount: otherTotal }] : top;
  const maxCat = Math.max(1, ...rows.map((r) => r.amount));
  return el('div', { class: 'stack' },
    el('div', { class: 'fin-sums' },
      sum('Money in', formatZar(t.income), ''),
      sum('Money out', formatZar(t.spent), ''),
      sum(t.left < 0 ? (t.spent > 0 ? 'Spent more than came in' : 'Set aside more than came in') : 'Left this month', formatZar(Math.abs(t.left)), leftTone, t.saved ? `after ${formatZar(t.saved)} set aside` : null)),
    el('div', { class: 'fin-grid' },
      el('section', { class: 'card' },
        el('h2', { class: 'card__title', text: 'Where it went' }),
        rows.length
          ? el('ul', { class: 'fin-list' }, rows.map((r) => el('li', { class: 'fin-cat' },
              el('span', { class: 'fin-cat__name', text: r.category }), bar((r.amount / maxCat) * 100), el('span', { class: 'fin-cat__amt', text: formatZar(r.amount) }))))
          : el('p', { class: 'muted', text: 'No spending logged this month.' })),
      el('section', { class: 'card' },
        el('h2', { class: 'card__title', text: 'The last six months' }),
        monthsChart(monthSeries(state.transactions, state.ym, 6)),
        el('p', { class: 'faint fin-legend' }, el('span', { class: 'fin-key fin-key--in' }), ' Money in  ', el('span', { class: 'fin-key fin-key--out' }), ' Money out'))),
    horizonsCard(state, h),
    el('section', { class: 'card' },
      el('h2', { class: 'card__title', text: 'Savings and breathing room' }),
      el('div', { class: 'fin-runway' },
        el('div', {}, el('div', { class: 'muted', text: 'Set aside so far' }), el('div', { class: 'fin-sum__value', text: formatZar(run.saved) })),
        el('p', { class: 'fin-runway__text', text: runwayText(run) }),
        el('button', { type: 'button', class: 'btn btn--sm', onclick: () => h.onTab('savings') }, 'Open Savings'))));
}

export function runwayText(run) {
  if (run.months === null) return 'Log some spending and I will show how long your savings would last.';
  if (run.saved <= 0) return `You spend about ${formatZar(run.avgSpend)} a month. Setting some money aside gives you breathing room, even a little.`;
  const m = run.months;
  const span = m < 1 ? `about ${Math.max(1, Math.round(m * 30))} days` : `about ${m.toFixed(1).replace('.', ',')} months`;
  return `At about ${formatZar(run.avgSpend)} a month, your savings would cover ${span}.`;
}

/* ---------- Transactions ---------- */
export function renderTransactions(state, h) {
  const month = state.transactions.filter((t) => t.date.slice(0, 7) === state.ym);
  const filters = [['all', 'All'], ['expense', 'Money out'], ['income', 'Money in'], ['saving', 'Set aside']];
  const list = state.filter === 'all' ? month : month.filter((t) => t.type === state.filter);
  const goalName = (id) => state.goals.find((g) => g.id === id)?.title || 'Savings';
  const seg = el('div', { class: 'seg', role: 'tablist' }, filters.map(([id, label]) => el('button', { type: 'button', role: 'tab', class: 'seg__btn', 'aria-selected': String(state.filter === id), onclick: () => h.onFilter(id) }, label)));
  const groups = groupByDay(list);
  return el('div', { class: 'stack' }, seg,
    groups.length
      ? groups.map((g) => el('section', { class: 'card fin-day' },
          el('h2', { class: 'card__title', text: dayName(g.date) }),
          el('ul', { class: 'fin-list' }, g.items.map((t) => el('li', {},
            el('button', { type: 'button', class: 'fin-row', onclick: () => h.onEdit(t) },
              el('span', { class: 'fin-row__main' },
                el('span', { class: 'fin-row__title', text: t.type === 'saving' ? goalName(t.goalId) : t.category }),
                t.note ? el('span', { class: 'faint', text: t.note }) : el('span', { class: 'faint', text: typeLabel(t.type) })),
              el('span', { class: `fin-row__amt fin-row__amt--${t.type}`, text: `${t.type === 'income' ? '+' : t.type === 'expense' ? '\u2212' : ''}${formatZar(t.amount)}` })))))))
      : emptyCard(month.length ? 'Nothing in this view' : 'Nothing logged this month', month.length ? 'Try another filter.' : 'Tap Add entry to log money in, money out or money set aside.'));
}

/* ---------- Budget ---------- */
export function renderBudget(state, h) {
  const t = monthTotals(state.transactions, state.ym);
  const spentBy = new Map(t.byCategory.map((c) => [c.category, c.amount]));
  const budgetOf = new Map(state.budgets.map((b) => [b.category, b.amount]));
  const budgeted = state.categories.reduce((s, c) => s + (budgetOf.get(c) || 0), 0);
  const spentOnBudgeted = state.categories.reduce((s, c) => s + (budgetOf.get(c) ? (spentBy.get(c) || 0) : 0), 0);
  const addInput = el('input', { class: 'input', type: 'text', maxlength: 30, autocomplete: 'off', 'aria-label': 'New category', placeholder: 'Add a category' });

  const rows = state.categories.map((c) => {
    const budget = budgetOf.get(c) || 0;
    const spent = spentBy.get(c) || 0;
    const st = budgetStatus(spent, budget);
    const input = el('input', { class: 'input fin-budget__input', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': `Monthly budget for ${c}`, placeholder: 'No budget', value: budget ? amountToInput(budget) : '',
      onchange: (e) => h.onBudget(c, e.target.value) });
    const message = !budget ? (spent ? `${formatZar(spent)} spent` : 'No budget set')
      : st.state === 'over' ? `${formatZar(-st.remaining)} over. Worth a look, nothing more.`
      : `${formatZar(st.remaining)} left`;
    return el('li', { class: 'fin-budget' },
      el('div', { class: 'fin-budget__head' }, el('strong', { text: c }), el('span', { class: 'fin-budget__set' }, input),
        el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Remove ${c}`, onclick: () => h.onRemoveCategory(c) }, '\u00D7')),
      budget ? bar(st.pct, st.state === 'over' ? 'warn' : st.state === 'near' ? 'near' : '') : null,
      el('div', { class: 'faint', text: message }));
  });

  return el('div', { class: 'stack' },
    el('section', { class: 'card' },
      el('h2', { class: 'card__title', text: 'This month at a glance' }),
      budgeted
        ? el('p', {}, `You planned ${formatZar(budgeted)} and have spent ${formatZar(spentOnBudgeted)} of it. `, spentOnBudgeted > budgeted ? 'A little over, which is fine to notice.' : `${formatZar(budgeted - spentOnBudgeted)} to go.`)
        : el('p', { class: 'muted', text: 'Set a monthly amount for the categories you want to watch. Leave the rest empty.' })),
    el('section', { class: 'card' },
      el('h2', { class: 'card__title', text: 'Categories and budgets' }),
      el('ul', { class: 'fin-list' }, rows),
      el('form', { class: 'task-quick', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (addInput.value.trim()) { h.onAddCategory(addInput.value); addInput.value = ''; } } },
        addInput, el('button', { type: 'submit', class: 'btn' }, 'Add category')),
      el('p', { class: 'faint', text: 'Removing a category keeps your past entries. Budgets apply to every month.' })));
}

/* ---------- Savings ---------- */
export function renderSavings(state, h) {
  const per = savedPerGoal(state.transactions);
  const run = runway(state.transactions, state.today);
  const known = new Set(state.goals.map((g) => g.id));
  const orphan = [...per].filter(([id]) => !known.has(id)).reduce((s, [, v]) => s + v, 0);
  return el('div', { class: 'stack' },
    el('section', { class: 'card' },
      el('h2', { class: 'card__title', text: 'Total set aside' }),
      el('div', { class: 'fin-sum__value', text: formatZar(totalSaved(state.transactions)) }),
      el('p', { class: 'muted', text: runwayText(run) })),
    state.goals.length
      ? el('div', { class: 'fin-grid' }, state.goals.map((g) => {
          const saved = per.get(g.id) || 0;
          const pct = g.target ? Math.min(100, Math.round((saved / g.target) * 100)) : 0;
          return el('section', { class: 'card fin-goal' },
            el('div', { class: 'row row--between' }, el('h2', { class: 'card__title', text: g.title }),
              el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => h.onEditGoal(g) }, 'Edit')),
            el('div', { class: 'fin-sum__value', text: formatZar(saved) }),
            g.target ? [bar(pct), el('p', { class: 'faint', text: saved >= g.target ? 'Target reached. Well done.' : `${pct}% of ${formatZar(g.target)}. ${formatZar(g.target - saved)} to go.` })] : el('p', { class: 'faint', text: 'No target, just a pot.' }),
            el('button', { type: 'button', class: 'btn btn--sm btn--primary', onclick: () => h.onAddSaving(g.id) }, 'Set money aside'));
        }))
      : emptyCard('Nothing to save for yet', 'Create a savings goal, such as "Deckhand courses" or "Emergency pot", then set money aside for it whenever you can.',
          el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--primary', onclick: () => h.onAddGoal() }, 'New savings goal'))),
    orphan ? el('p', { class: 'faint', text: `${formatZar(orphan)} was set aside for a goal you have since removed. It still counts in your total.` }) : null);
}

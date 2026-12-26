/* ==========================================================================
   pledges-view.js: the Pledges tab and the pledge pop-ups.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { openFormDialog, field } from '../../ui/form-dialog.js';
import {
  STAKES, MAX_ACTIVE_PLEDGES, PLEDGE_TITLE_MAX, pledgePhase, canCancel, mercyAvailable, lostThisWeek, lossAmount,
} from './progress-logic.js';

const fmtDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const btn = (text, onclick, cls = '') => el('button', { type: 'button', class: `btn btn--sm ${cls}`.trim(), onclick }, text);

function pledgeCard(p, { ledger, pledges, today, rules }, h) {
  const { phase, count } = pledgePhase(p, ledger, today);
  const lose = lossAmount(p, ledger, rules, today);
  const actions = [];
  if (p.type === 'manual') {
    actions.push(btn('I kept it', () => h.onSettle(p, 'won'), 'btn--primary'));
    if (phase === 'due') actions.push(btn('I missed it', () => h.onConfirmLoss(p, lose), 'btn--danger'));
  } else if (phase === 'met') {
    actions.push(btn('Claim the win', () => h.onSettle(p, 'won'), 'btn--primary'));
  } else if (phase === 'due') {
    actions.push(btn('Settle as missed', () => h.onConfirmLoss(p, lose), 'btn--danger'));
  }
  if (phase === 'due' && mercyAvailable(pledges, today)) actions.push(btn('Life happened', () => h.onConfirmExcuse(p)));
  if (phase === 'open' && canCancel(p, Date.now())) actions.push(btn('Cancel (free for 10 minutes)', () => h.onCancel(p), 'btn--ghost'));

  const status = phase === 'due' ? el('span', { class: 'badge badge--warning', text: 'Deadline passed' })
    : phase === 'met' ? el('span', { class: 'badge badge--success', text: 'Target reached' }) : null;
  return el('article', { class: 'card pledge' },
    el('div', { class: 'row row--between' }, el('h3', { class: 'pledge__title', text: p.title }), status),
    el('div', { class: 'muted pledge__meta' },
      el('span', { text: `Stake ${p.stake} XP` }), el('span', { text: `By ${fmtDate(p.deadline)}` }),
      p.type === 'tasks' ? el('span', { text: `${Math.min(count, p.target)} of ${p.target} tasks` }) : null),
    el('div', { class: 'row' }, actions));
}

export function renderPledges(state, h) {
  const { pledges, ledger, today, rules } = state;
  const active = pledges.filter((p) => p.status === 'active');
  const past = pledges.filter((p) => p.status !== 'active').reverse().slice(0, 10);
  const lost = lostThisWeek(ledger, today);

  const intro = el('section', { class: 'card stack' },
    el('p', { text: 'A pledge is a promise to yourself with something at stake. Keep it and you win the stake again. Miss it and you lose it. Nothing is ever taken until you confirm it here.' }),
    el('div', { class: 'row row--between' },
      el('span', { class: 'faint', text: `Lost to pledges this week: ${lost} of ${rules.weeklyLossCap} XP · Life happened token: ${mercyAvailable(pledges, today) ? 'available' : 'used this month'}` }),
      btn('New pledge', h.onNewPledge, 'btn--primary')),
    !rules.pledgesEnabled ? el('p', { class: 'muted', text: 'Pledges are switched off in Rules. You cannot make new ones, and missed ones cost nothing.' }) : null,
    active.length >= MAX_ACTIVE_PLEDGES ? el('p', { class: 'muted', text: `You have ${MAX_ACTIVE_PLEDGES} active pledges, the most allowed at once.` }) : null);

  return el('div', { class: 'stack' }, intro,
    active.length ? el('div', { class: 'grid' }, active.map((p) => pledgeCard(p, state, h))) : el('section', { class: 'card tasks-empty' }, el('p', { class: 'muted', text: 'No active pledges.' })),
    past.length ? el('section', { class: 'tasks-group' },
      el('h2', { class: 'card__title', text: 'Past pledges' }),
      el('div', { class: 'card' }, el('ul', { class: 'xp-list' }, past.map((p) => el('li', { class: 'xp-row' },
        el('div', { class: 'xp-row__main' }, el('div', { class: 'xp-row__label', text: p.title }), el('div', { class: 'faint', text: p.status === 'won' ? 'Kept' : p.status === 'lost' ? 'Missed' : 'Life happened' })),
        el('div', { class: `xp-row__amount${p.xpChange < 0 ? ' is-loss' : ''}`, text: p.xpChange ? `${p.xpChange > 0 ? '+' : ''}${p.xpChange} XP` : '0 XP' })))))) : null);
}

/* openPledgeForm({ today, onSave(input) }) */
export function openPledgeForm({ today, onSave }) {
  const type = el('select', { class: 'select', id: 'pledgeType' },
    el('option', { value: 'manual', text: 'A promise I report myself' }), el('option', { value: 'tasks', text: 'Complete a number of tasks (counted for me)' }));
  const title = el('input', { class: 'input', id: 'pledgeTitle', type: 'text', maxlength: PLEDGE_TITLE_MAX, autocomplete: 'off', placeholder: 'For example: Apply to 5 jobs' });
  const target = el('input', { class: 'input', id: 'pledgeTarget', type: 'number', min: '1', max: '100', value: '5' });
  const stake = el('select', { class: 'select', id: 'pledgeStake' }, STAKES.map((s) => el('option', { value: String(s), text: `${s} XP`, selected: s === 50 })));
  const deadline = el('input', { class: 'input', id: 'pledgeDeadline', type: 'date', min: today });
  const targetField = field('How many tasks?', target);
  const sync = () => { targetField.hidden = type.value !== 'tasks'; };
  type.addEventListener('change', sync); sync();
  return openFormDialog({
    title: 'New pledge', submitLabel: 'Make the pledge',
    content: el('div', { class: 'stack' }, field('Type', type), field('What do you promise?', title), targetField, field('Stake (win it again, or lose it)', stake), field('Deadline', deadline),
      el('p', { class: 'faint', text: 'You can cancel for free in the first 10 minutes. After that, the stake is on.' })),
    onSave: () => onSave({ type: type.value, title: title.value, target: target.value, stake: stake.value, deadline: deadline.value }),
  });
}

/* A plain confirmation pop-up. */
export function confirmDialog({ title, message, submitLabel, onConfirm }) {
  return openFormDialog({ title, submitLabel, content: el('p', { text: message }), onSave: onConfirm });
}

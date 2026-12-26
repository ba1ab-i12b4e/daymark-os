/* ==========================================================================
   overview-view.js: the Overview, Achievements and History tabs. Pure drawing.
   ========================================================================== */

import { el } from '../../core/utils.js';
import {
  levelInfo, todaysXp, weeksXp, sumAmounts, weekStart, ACHIEVEMENTS, HISTORY_LIMIT, pledgePhase,
} from './progress-logic.js';

const signed = (n) => (n > 0 ? `+${n}` : String(n));
const fmtDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const SOURCE_NAMES = { habit: 'Habits', task: 'Tasks', milestone: 'Milestones', goal: 'Goals', pledge: 'Pledges' };

function stat(label, value) {
  return el('div', { class: 'stat' }, el('div', { class: 'stat__value', text: value }), el('div', { class: 'stat__label', text: label }));
}

function entryRow(e) {
  return el('li', { class: 'xp-row' },
    el('div', { class: 'xp-row__main' }, el('div', { class: 'xp-row__label', text: e.label }), el('div', { class: 'faint', text: fmtDate(e.date) })),
    el('div', { class: `xp-row__amount${e.amount < 0 ? ' is-loss' : ''}`, text: `${signed(e.amount)} XP` }));
}

export function renderOverview({ ledger, pledges, today, info, rules }, h) {
  const due = pledges.filter((p) => p.status === 'active' && pledgePhase(p, ledger, today).phase !== 'open');
  const weekEntries = ledger.filter((e) => e.date >= weekStart(today));
  const bySource = {};
  for (const e of weekEntries) bySource[e.source] = (bySource[e.source] || 0) + e.amount;

  const hero = el('section', { class: 'card level-card' },
    el('div', { class: 'level-card__top' },
      el('div', { class: 'level-card__badge', 'aria-hidden': 'true', text: String(info.level) }),
      el('div', {},
        el('div', { class: 'level-card__rank', text: info.rank }),
        el('div', { class: 'muted', text: `Level ${info.level} · ${info.total.toLocaleString('en-GB')} XP in total` }))),
    el('div', { class: 'progress level-card__bar', role: 'img', 'aria-label': `${info.into} of ${info.needed} XP to the next level` },
      el('div', { class: 'progress__bar', style: `--value: ${info.pct}` })),
    el('div', { class: 'level-card__foot muted' },
      el('span', { text: `${info.into} / ${info.needed} XP` }),
      el('span', { text: `${info.next - info.total} XP to Level ${info.level + 1}` })));

  const stats = el('section', { class: 'card stats' },
    stat('Today', `${signed(todaysXp(ledger, today))} XP`), stat('This week', `${signed(weeksXp(ledger, today))} XP`),
    stat('Achievements', `${h.unlockedCount} of ${ACHIEVEMENTS.length}`));

  const callout = due.length
    ? el('section', { class: 'card callout' },
        el('strong', { text: due.length === 1 ? 'A pledge needs your decision' : `${due.length} pledges need your decision` }),
        el('button', { type: 'button', class: 'btn btn--primary btn--sm', onclick: () => h.onTab('pledges') }, 'Review'))
    : null;

  const sources = Object.keys(bySource).length
    ? el('section', { class: 'card' },
        el('h2', { class: 'card__title', text: 'This week by source' }),
        el('ul', { class: 'xp-list' }, Object.entries(bySource).map(([s, n]) =>
          el('li', { class: 'xp-row' }, el('div', { class: 'xp-row__label', text: SOURCE_NAMES[s] || s }), el('div', { class: `xp-row__amount${n < 0 ? ' is-loss' : ''}`, text: `${signed(n)} XP` })))))
    : null;

  const recent = ledger.length
    ? el('section', { class: 'card' },
        el('h2', { class: 'card__title', text: 'Recent' }),
        el('ul', { class: 'xp-list' }, [...ledger].reverse().slice(0, 5).map(entryRow)),
        el('button', { type: 'button', class: 'btn btn--ghost btn--sm', onclick: () => h.onTab('history') }, 'See all history'))
    : el('section', { class: 'card tasks-empty' },
        el('h2', { text: 'Your journey starts now' }),
        el('p', { class: 'muted', text: 'Tick a habit or finish a task and your first XP will appear here. Only new activity counts.' }));

  return el('div', { class: 'stack' }, hero, callout, stats, sources, recent);
}

export function renderAchievements({ achievements }) {
  const got = new Map(achievements.map((a) => [a.id, a.unlockedAt]));
  return el('div', { class: 'stack' },
    el('p', { class: 'muted', text: `${got.size} of ${ACHIEVEMENTS.length} unlocked. Achievements stay unlocked, even if your XP changes.` }),
    el('div', { class: 'grid' }, ACHIEVEMENTS.map((a) => {
      const when = got.get(a.id);
      return el('article', { class: `card achievement${when ? ' is-unlocked' : ''}` },
        el('div', { class: 'achievement__icon', 'aria-hidden': 'true', text: when ? '★' : '☆' }),
        el('div', {},
          el('div', { class: 'achievement__name', text: a.name }),
          el('div', { class: 'muted', text: a.text }),
          when ? el('div', { class: 'faint', text: `Unlocked ${fmtDate(when.slice(0, 10))}` }) : null));
    })));
}

export function renderHistory({ ledger }) {
  if (!ledger.length) return el('section', { class: 'card tasks-empty' }, el('p', { class: 'muted', text: 'Nothing here yet. Every XP gain or loss will be listed, with its reason.' }));
  const list = [...ledger].reverse().slice(0, HISTORY_LIMIT);
  return el('section', { class: 'card' },
    el('ul', { class: 'xp-list' }, list.map(entryRow)),
    ledger.length > HISTORY_LIMIT ? el('p', { class: 'faint', text: `Showing the latest ${HISTORY_LIMIT} of ${ledger.length}.` }) : null);
}

/* ==========================================================================
   week-view.js: the Week screen. This week "so far" and the last 4 weeks,
   shown as filling bars. A week that is not full is simply a partly filled
   bar. No red, no "missed".
   ========================================================================== */

import { el } from '../../core/utils.js';
import { recentWeeks, weekStats, parseISO } from './habits-logic.js';

function weekLabel(ws) {
  return 'Week of ' + parseISO(ws).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function bar(stats, label) {
  return el('div', { class: 'week-row' },
    el('span', { class: 'week-row__label', text: label }),
    el('div', { class: 'progress week-row__bar', role: 'img', 'aria-label': `${label}: ${stats.done} of ${stats.target}` },
      el('div', { class: 'progress__bar', style: `--value: ${stats.pct}` })),
    el('span', { class: 'week-row__count', text: `${stats.done}/${stats.target}` }));
}

export function renderWeek({ habits, ticks, today }) {
  if (habits.length === 0) {
    return el('section', { class: 'card' },
      el('p', { class: 'muted', text: 'Add a habit on the Today tab and its weekly progress will appear here.' }));
  }

  const weeks = recentWeeks(today, 4);   // newest first; weeks[0] is this week
  let thisDone = 0;
  let thisTarget = 0;
  for (const h of habits) {
    const s = weekStats(h, ticks.get(h.id) || new Set(), weeks[0]);
    if (s) { thisDone += Math.min(s.done, s.target); thisTarget += s.target; }
  }

  const summary = el('section', { class: 'card habits-summary' },
    el('strong', { text: `This week so far: ${thisDone} of ${thisTarget}` }),
    el('div', { class: 'progress' }, el('div', { class: 'progress__bar', style: `--value: ${thisTarget ? Math.round((thisDone / thisTarget) * 100) : 0}` })),
    el('p', { class: 'faint', text: 'Weeks run Monday to Sunday. Every tick counts, on any day.' }));

  const cards = habits.map((h) => {
    const t = ticks.get(h.id) || new Set();
    const rows = weeks.map((ws, i) => {
      const s = weekStats(h, t, ws);
      return s ? bar(s, i === 0 ? 'This week' : weekLabel(ws)) : null;
    }).filter(Boolean);
    return el('section', { class: 'card' },
      el('h2', { class: 'card__title', text: h.name }),
      el('div', { class: 'stack' }, rows),
      rows.length === 1 ? el('p', { class: 'faint', text: 'Earlier weeks will appear here as time goes on.' }) : null);
  });

  return el('div', { class: 'stack habits-week' }, summary, cards);
}

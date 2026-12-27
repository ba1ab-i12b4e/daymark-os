/* ==========================================================================
   today-view.js: the Today screen (habits grouped by time of day, with an
   8-day strip for ticking today and the last 7 days).
   Pure drawing: it receives data and callbacks, and stores nothing itself.
   ========================================================================== */

import { el } from '../../core/utils.js';
import {
  TIMES_OF_DAY, DAY_SHORT, DAY_LONG, recentDays, weekStart, weekStats,
  isScheduledOn, describeSchedule, parseISO,
} from './habits-logic.js';

function dayLabel(iso) {
  const d = parseISO(iso);
  return `${DAY_LONG[(d.getDay() + 6) % 7]} ${d.getDate()}`;
}

function habitRow(habit, ticks, today, handlers) {
  const done = ticks.has(today);
  const stats = weekStats(habit, ticks, weekStart(today));

  const check = el('button', {
    type: 'button',
    class: `habit__check${done ? ' is-done' : ''}`,
    'aria-pressed': String(done),
    'aria-label': `${habit.name}: ${done ? 'done today, tap to undo' : 'mark done today'}`,
    onclick: () => handlers.onToggle(habit.id, today, !done),
  }, '✓');

  const strip = el('div', { class: 'habit__days', role: 'group', 'aria-label': `${habit.name}: last 8 days` },
    recentDays(today).map((iso) => {
      const isDone = ticks.has(iso);
      return el('button', {
        type: 'button',
        class: `habit__day${isDone ? ' is-done' : ''}${iso === today ? ' is-today' : ''}`,
        'aria-pressed': String(isDone),
        'aria-label': `${habit.name}, ${dayLabel(iso)}: ${isDone ? 'done' : 'not ticked'}`,
        onclick: () => handlers.onToggle(habit.id, iso, !isDone),
      },
      el('span', { class: 'habit__day-name', text: DAY_SHORT[(parseISO(iso).getDay() + 6) % 7].slice(0, 1) }),
      el('span', { class: 'habit__day-num', text: String(parseISO(iso).getDate()) }));
    }));

  const week = stats ? `${stats.done} of ${stats.target} this week` : '';
  return el('article', { class: 'habit card' },
    el('div', { class: 'habit__top' },
      check,
      el('div', { class: 'habit__body' },
        el('div', { class: 'habit__name', text: habit.name }),
        el('div', { class: 'habit__meta' },
          el('span', { text: week }),
          el('span', { class: 'faint', text: describeSchedule(habit.schedule) }))),
      el('button', { type: 'button', class: 'btn btn--ghost btn--sm', 'aria-label': `Edit ${habit.name}`, onclick: () => handlers.onEdit(habit) }, 'Edit')),
    stats ? el('div', { class: 'progress habit__bar' }, el('div', { class: 'progress__bar', style: `--value: ${stats.pct}` })) : null,
    strip);
}

export function renderToday({ habits, ticks, today }, handlers) {
  if (habits.length === 0) {
    return el('section', { class: 'card habits-empty' },
      el('h2', { text: 'Start with one small habit' }),
      el('p', { class: 'muted', text: 'Pick something you can do even on a bad day: a glass of water, ten minutes outside, five push-ups. You can add more later.' }),
      el('button', { type: 'button', class: 'btn btn--primary', onclick: handlers.onAdd }, 'Add your first habit'));
  }

  const scheduled = habits.filter((h) => isScheduledOn(h, today));
  const others = habits.filter((h) => !isScheduledOn(h, today));
  const doneCount = scheduled.filter((h) => (ticks.get(h.id) || new Set()).has(today)).length;
  const pct = scheduled.length ? Math.round((doneCount / scheduled.length) * 100) : 0;

  const summary = el('section', { class: 'card habits-summary' },
    el('div', { class: 'row row--between' },
      el('strong', { text: scheduled.length ? `Today: ${doneCount} of ${scheduled.length} done` : 'Nothing scheduled for today' }),
      doneCount === scheduled.length && scheduled.length ? el('span', { class: 'badge badge--success', text: 'All done' }) : null),
    scheduled.length ? el('div', { class: 'progress' }, el('div', { class: 'progress__bar', style: `--value: ${pct}` })) : null);

  const groups = TIMES_OF_DAY.map((t) => {
    const list = scheduled.filter((h) => h.timeOfDay === t.id);
    if (!list.length) return null;
    return el('section', { class: 'habits-group' },
      el('h2', { class: 'card__title', text: t.label }),
      el('div', { class: 'stack' }, list.map((h) => habitRow(h, ticks.get(h.id) || new Set(), today, handlers))));
  });

  const rest = others.length
    ? el('section', { class: 'habits-group' },
        el('h2', { class: 'card__title', text: 'Not scheduled today' }),
        el('div', { class: 'stack' }, others.map((h) => habitRow(h, ticks.get(h.id) || new Set(), today, handlers))))
    : null;

  return el('div', { class: 'stack habits-today' }, summary, groups, rest);
}

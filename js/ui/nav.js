/* ==========================================================================
   ui/nav.js: builds the navigation (sidebar or bottom tab bar) from the
   registry, so switching a module on or off updates it automatically.
   The sidebar footer (wide screens) shows your level and a short line.
   ========================================================================== */

import { el } from '../core/utils.js';
import { getEnabled, get, inMenuOrder } from '../core/registry.js';
import { on } from '../core/events.js';
import * as db from '../core/db.js';
import * as settings from '../core/settings.js';
import { levelInfo, totalXp } from '../core/insights.js';
import { dailyLine } from '../modules/dashboard/dashboard-logic.js';
import { todayISO } from '../core/utils.js';
import { icon, hasIcon } from './icons.js';

export function mountNav(list, footer) {
  let currentId = null;

  function draw() {
    list.replaceChildren(...inMenuOrder(getEnabled(), settings.get('modules.order')).map(({ meta }) =>
      el('li', {},
        el('a', {
          class: 'nav__item',
          href: `#/${meta.id}`,
          'aria-current': meta.id === currentId ? 'page' : null,
        },
          hasIcon(meta.id)
            ? el('span', { class: 'nav__icon' }, icon(meta.id, 20))
            : el('span', { class: 'nav__icon', 'aria-hidden': 'true', text: meta.icon }),
          el('span', { class: 'nav__label', text: meta.name })))));
  }

  /* Level card + a daily line. Quietly does nothing if Progress is off or data is unavailable. */
  async function drawFooter() {
    if (!footer) return;
    const progress = get('progression');
    const quote = el('p', { class: 'nav__quote', text: `\u201C${dailyLine(todayISO())}\u201D` });
    if (!progress || !progress.enabled) { footer.replaceChildren(quote); return; }
    try {
      const ledger = await db.getAll('xp');
      const info = levelInfo(totalXp(ledger), { levelBase: settings.get('progress.levelBase'), levelStep: settings.get('progress.levelStep') });
      footer.replaceChildren(
        el('a', { class: 'nav__level', href: '#/progression', 'aria-label': `Level ${info.level}, ${info.rank}. Open Progress.` },
          el('span', { class: 'nav__level-badge', text: String(info.level) }),
          el('span', { class: 'nav__level-body' },
            el('span', { class: 'nav__level-title', text: `Level ${info.level}` }),
            el('span', { class: 'nav__level-rank', text: info.rank }),
            el('span', { class: 'nav__level-xp', text: `${info.into} / ${info.needed} XP` }),
            el('span', { class: 'progress nav__level-bar' }, el('span', { class: 'progress__bar', style: `width:${info.pct}%` })))),
        quote);
    } catch (err) { footer.replaceChildren(quote); }
  }

  on('registry:loaded', () => { draw(); drawFooter(); });
  on('registry:changed', () => { draw(); drawFooter(); });
  on('route:changed', ({ id }) => { currentId = id; draw(); });
  on('xp:changed', drawFooter);
  on('settings:changed', ({ path }) => { if (/^progress\./.test(path)) drawFooter(); if (path === 'modules.order') draw(); });
}

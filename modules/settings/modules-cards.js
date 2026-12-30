/* ==========================================================================
   settings/modules-cards.js: the "Modules" sub-screen
   - switch modules on or off
   - choose the screen Daymark opens on, and the order of the menu
   ========================================================================== */

import { el } from '../../core/utils.js';
import { inMenuOrder } from '../../core/registry.js';
import { liveCard, badge } from './bits.js';

export function modulesTab(ctx) {
  const switches = el('section', { class: 'card' }, el('h2', { class: 'card__title', text: 'Switch modules on or off' }),
    el('p', { class: 'muted', text: 'A switched-off module disappears from the menu. Its data is kept, so switching it back on brings everything back.' }));
  const list = el('div', { class: 'stack' });
  function draw() {
    list.replaceChildren(...ctx.registry.getAll().map((entry) => el('div', { class: 'row row--between' },
      el('div', {}, el('strong', { text: entry.meta.name }), el('p', { class: 'muted', text: entry.meta.description })),
      entry.status === 'failed' ? badge('danger', 'Failed')
        : entry.meta.required ? badge('', 'Always on')
          : el('button', { type: 'button', class: 'btn btn--sm' + (entry.enabled ? ' btn--primary' : ''), 'aria-pressed': String(entry.enabled), text: entry.enabled ? 'On' : 'Off',
            onclick: () => { ctx.registry.setEnabled(entry.meta.id, !entry.enabled); draw(); } }))));
  }
  draw(); switches.append(list);

  const order = liveCard(ctx, {
    title: 'Menu order and start screen', prefixes: ['modules.order', 'app.startModule'], also: ['registry:changed'],
    intro: 'Choose which screen Daymark opens on, and arrange the menu the way you use it.',
    build: () => {
      const enabled = inMenuOrder(ctx.registry.getEnabled(), ctx.settings.get('modules.order'));
      const start = ctx.router.homeRoute();
      const move = async (i, d) => {
        const ids = enabled.map((e) => e.meta.id); const j = i + d;
        if (j < 0 || j >= ids.length) return;
        [ids[i], ids[j]] = [ids[j], ids[i]];
        await ctx.settings.set('modules.order', ids);
      };
      return [
        el('div', { class: 'field' }, el('span', { class: 'field__label', text: 'Open on' }),
          el('div', { class: 'row' }, ...enabled.map((e) => el('button', { type: 'button', class: 'btn btn--sm' + (e.meta.id === start ? ' btn--primary' : ''), 'aria-pressed': String(e.meta.id === start), text: e.meta.name, onclick: () => ctx.settings.set('app.startModule', e.meta.id) })))),
        el('div', { class: 'field' }, el('span', { class: 'field__label', text: 'Menu order' }),
          ...enabled.map((e, i) => el('div', { class: 'row row--between' }, el('span', { text: e.meta.name }),
            el('div', { class: 'row' },
              el('button', { type: 'button', class: 'btn btn--sm', 'aria-label': `Move ${e.meta.name} up`, disabled: i === 0 || null, text: '\u2191', onclick: () => move(i, -1) }),
              el('button', { type: 'button', class: 'btn btn--sm', 'aria-label': `Move ${e.meta.name} down`, disabled: i === enabled.length - 1 || null, text: '\u2193', onclick: () => move(i, 1) }))))),
        el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--sm', text: 'Reset order', onclick: () => ctx.settings.set('modules.order', []) })),
      ];
    },
  });
  return [switches, order];
}

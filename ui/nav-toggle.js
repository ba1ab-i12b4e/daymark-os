/* ==========================================================================
   ui/nav-toggle.js: hide the menu (sidebar on wide screens, tab bar on small
   ones) for a clearer view, and bring it back with a small button.
   Saved in the setting app.hideMenu. Events (for voice later):
     layout:nav-hide   layout:nav-show   layout:nav-toggle
   ========================================================================== */

import { el } from '../core/utils.js';
import { icon } from './icons.js';

export function mountNavToggle({ settings, events }) {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const hide = el('button', { type: 'button', class: 'nav-hide', title: 'Hide the menu', 'aria-label': 'Hide the menu', onclick: () => set(true) },
    el('span', { class: 'nav-hide__w', 'aria-hidden': 'true', text: '\u2039' }), el('span', { class: 'nav-hide__n', 'aria-hidden': 'true', text: '\u2304' }));
  const show = el('button', { type: 'button', class: 'nav-show', title: 'Show the menu', 'aria-label': 'Show the menu', onclick: () => set(false), hidden: true }, icon('menu', 22));
  nav.append(hide);
  document.body.append(show);

  function apply() {
    const hidden = !!settings.get('app.hideMenu');
    document.body.toggleAttribute('data-nav-hidden', hidden);
    nav.toggleAttribute('inert', hidden);
    show.hidden = !hidden;
  }
  const set = async (hidden) => { await settings.set('app.hideMenu', !!hidden); apply(); };

  events.on('layout:nav-hide', () => set(true));
  events.on('layout:nav-show', () => set(false));
  events.on('layout:nav-toggle', () => set(!settings.get('app.hideMenu')));
  events.on('settings:changed', ({ path }) => { if (path === 'app.hideMenu') apply(); });
  apply();
}

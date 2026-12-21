/* ==========================================================================
   ui/nav.js: builds the navigation (sidebar or bottom tab bar) from the
   registry, so switching a module on or off updates it automatically.
   ========================================================================== */

import { el } from '../core/utils.js';
import { getEnabled } from '../core/registry.js';
import { on } from '../core/events.js';

export function mountNav(list) {
  let currentId = null;

  function draw() {
    list.replaceChildren(...getEnabled().map(({ meta }) =>
      el('li', {},
        el('a', {
          class: 'nav__item',
          href: `#/${meta.id}`,
          'aria-current': meta.id === currentId ? 'page' : null,
        },
          el('span', { class: 'nav__icon', 'aria-hidden': 'true', text: meta.icon }),
          meta.name))));
  }

  on('registry:loaded', draw);
  on('registry:changed', draw);
  on('route:changed', ({ id }) => { currentId = id; draw(); });
}

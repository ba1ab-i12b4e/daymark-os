/* Dashboard module. Stage 3: shows foundation status. Real widgets come later. */

import { el } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';

function statusBadge(entry) {
  if (entry.status === 'failed') return el('span', { class: 'badge badge--danger', text: 'Failed' });
  if (!entry.enabled) return el('span', { class: 'badge badge--warning', text: 'Off' });
  return el('span', { class: 'badge badge--success', text: 'Ready' });
}

export default {
  render(container, ctx) {
    const rows = ctx.registry.getAll().map((entry) =>
      el('div', { class: 'row row--between' },
        el('span', { text: entry.meta.name }),
        statusBadge(entry)));

    container.replaceChildren(pageWrap(
      pageHeader('Dashboard', 'Your command centre. Widgets arrive as modules are built.'),
      el('div', { class: 'grid' },
        el('section', { class: 'card' },
          el('h2', { class: 'card__title', text: 'Foundation' }),
          el('div', { class: 'stack' },
            el('p', { text: `${ctx.app.name}, version ${ctx.app.version}` }),
            el('p', { class: 'muted', text: 'The core is running: navigation, event bus and module registry.' }))),
        el('section', { class: 'card' },
          el('h2', { class: 'card__title', text: 'Modules' }),
          el('div', { class: 'stack' }, rows)))));
  },
};

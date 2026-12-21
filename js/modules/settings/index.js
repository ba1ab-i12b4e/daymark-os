/* Settings module. Stage 3: module on/off switches (kept until you reload).
   Saving these choices permanently is added in the next stage with storage. */

import { el } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';

export default {
  render(container, ctx) {
    const list = el('div', { class: 'stack' });

    function control(entry) {
      if (entry.status === 'failed') return el('span', { class: 'badge badge--danger', text: 'Failed' });
      if (entry.meta.required) return el('span', { class: 'badge', text: 'Always on' });
      return el('button', {
        class: 'btn btn--sm' + (entry.enabled ? ' btn--primary' : ''),
        'aria-pressed': String(entry.enabled),
        text: entry.enabled ? 'On' : 'Off',
        onclick: () => { ctx.registry.setEnabled(entry.meta.id, !entry.enabled); draw(); },
      });
    }

    function draw() {
      list.replaceChildren(...ctx.registry.getAll().map((entry) =>
        el('div', { class: 'row row--between' },
          el('div', {},
            el('strong', { text: entry.meta.name }),
            el('p', { class: 'muted', text: entry.meta.description })),
          control(entry))));
    }

    draw();

    container.replaceChildren(pageWrap(
      pageHeader('Settings', 'Choose which modules appear in the navigation.'),
      el('div', { class: 'grid' },
        el('section', { class: 'card span-2' },
          el('h2', { class: 'card__title', text: 'Modules' }),
          list,
          el('p', { class: 'faint', text: 'These switches reset when you reload the page. Saving them permanently arrives in the next stage.' })))));
  },
};

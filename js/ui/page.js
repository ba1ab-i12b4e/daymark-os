/* ==========================================================================
   ui/page.js: reusable page pieces shared by all modules
   ========================================================================== */

import { el } from '../core/utils.js';

/* The padded page container. Every module screen sits inside one. */
export function pageWrap(...children) {
  return el('div', { class: 'page' }, ...children);
}

/* Title row at the top of a screen. */
export function pageHeader(title, subtitle) {
  return el('header', { class: 'page-header' },
    el('div', {},
      el('h1', { text: title }),
      subtitle ? el('p', { class: 'page-header__sub', text: subtitle }) : null));
}

/* Screen shown by modules whose features are not built yet. */
export function moduleStub(meta) {
  return pageWrap(
    pageHeader(meta.name, meta.description),
    el('section', { class: 'card' },
      el('h2', { class: 'card__title', text: 'Not built yet' }),
      el('p', { text: `The ${meta.name} module is installed and switched on. Its features are built in a later stage.` })));
}

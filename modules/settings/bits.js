/* ==========================================================================
   settings/bits.js: small building blocks shared by the Settings sub-screens.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { toast } from '../../ui/toast.js';

/* A card whose body redraws itself when a setting under one of `prefixes` changes. */
export function liveCard(ctx, { title, intro, prefixes = [], also = [], build, wide = false, footer }) {
  const body = el('div', { class: 'stack' });
  const draw = () => body.replaceChildren(...[].concat(build()).filter(Boolean));
  draw();
  const stop = ctx.events.on('settings:changed', ({ path }) => {
    if (!body.isConnected) { stop(); return; }
    if (prefixes.some((p) => path === p || path.startsWith(p))) draw();
  });
  for (const name of also) { const off = ctx.events.on(name, () => { if (body.isConnected) draw(); else off(); }); }
  return el('section', { class: 'card' + (wide ? ' span-2' : '') },
    el('h2', { class: 'card__title', text: title }),
    intro ? el('p', { class: 'muted', text: intro }) : null,
    body,
    footer ? el('p', { class: 'faint', text: footer }) : null);
}

/* Several buttons, exactly one selected. */
export function choice(ctx, label, path, options, help) {
  const current = ctx.settings.get(path);
  return el('div', { class: 'field' },
    el('span', { class: 'field__label', text: label }),
    el('div', { class: 'row' }, ...options.map((o) => el('button', {
      type: 'button', class: 'btn btn--sm' + (o.value === current ? ' btn--primary' : ''),
      'aria-pressed': String(o.value === current), text: o.label,
      onclick: () => ctx.settings.set(path, o.value),
    }))),
    help ? el('span', { class: 'faint', text: help }) : null);
}

/* On / Off switch. */
export function toggle(ctx, label, path, help) {
  const on = !!ctx.settings.get(path);
  return el('div', { class: 'field' },
    el('div', { class: 'row row--between' },
      el('span', { class: 'field__label', text: label }),
      el('button', { type: 'button', class: 'btn btn--sm' + (on ? ' btn--primary' : ''), role: 'switch', 'aria-checked': String(on), text: on ? 'On' : 'Off', onclick: () => ctx.settings.set(path, !on) })),
    help ? el('span', { class: 'faint', text: help }) : null);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (err) { /* fall through */ }
  const ta = el('textarea', { style: 'position:fixed;opacity:0', 'aria-hidden': 'true' }); ta.value = text; document.body.append(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (err) { /* ignore */ }
  ta.remove(); return ok;
}

export async function copyWithToast(text, message = 'Copied') {
  toast((await copyText(text)) ? message : 'Could not copy. Select the text and copy it by hand.');
}

export const formatBytes = (n) => {
  if (n === null || n === undefined) return 'unknown';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
};

export const infoRow = (label, value, badge) => el('div', { class: 'row row--between' }, el('span', { text: label }), badge || el('span', { class: 'muted', text: value }));
export const badge = (kind, text) => el('span', { class: kind ? `badge badge--${kind}` : 'badge', text });

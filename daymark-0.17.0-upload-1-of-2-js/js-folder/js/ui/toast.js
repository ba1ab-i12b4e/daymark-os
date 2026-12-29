/* ==========================================================================
   ui/toast.js: a small pop-up message that disappears by itself
     import { toast } from '../../ui/toast.js';
     toast('Saved');
   ========================================================================== */

import { el } from '../core/utils.js';

export function toast(message, ms = 3500) {
  const host = document.getElementById('toastHost');
  if (!host) return;
  const node = el('div', { class: 'toast', role: 'status', text: message });
  host.append(node);
  setTimeout(() => node.remove(), ms);
}

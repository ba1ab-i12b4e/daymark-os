/* ==========================================================================
   utils.js: small shared helpers
   ========================================================================== */

/* Build an HTML element without writing HTML strings.
     el('button', { class: 'btn', text: 'Save', onclick: save })
     el('div', { class: 'card' }, el('h2', { text: 'Title' }), 'plain text')
   Special props: class, text, dataset, and onclick-style listeners.
   Everything else becomes a normal attribute. null/false props are skipped. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

/* A short unique id, e.g. uid('habit') -> "habit_lq3k9x2a7f" */
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/* Today's date as YYYY-MM-DD in the device's own time zone. */
export function todayISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

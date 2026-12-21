/* ==========================================================================
   registry.js: the guest list
   Loads every module listed in config.js, remembers which are switched on,
   and keeps going if one module is broken (it is marked "failed" instead).

   A module file (js/modules/<id>/index.js) must export default an object:
     {
       render(container, ctx)   // REQUIRED: draw the screen into container
       init(ctx)                // optional: runs once at start-up
       destroy()                // optional: runs when you leave the screen
     }
   ctx gives access to { app, events, registry, meta } (more is added later).
   ========================================================================== */

import { MODULES } from './config.js';
import { emit } from './events.js';

const entries = new Map();   // id -> { meta, mod, status, error, enabled }

export async function loadAll(ctx) {
  entries.clear();
  for (const meta of MODULES) {
    entries.set(meta.id, { meta, mod: null, status: 'loading', error: null, enabled: true });
  }

  await Promise.all(MODULES.map(async (meta) => {
    const entry = entries.get(meta.id);
    try {
      const loaded = await import(`../modules/${meta.id}/index.js`);
      const mod = loaded.default;
      if (!mod || typeof mod.render !== 'function') {
        throw new Error('The module must export default { render() }');
      }
      if (typeof mod.init === 'function') await mod.init({ ...ctx, meta });
      entry.mod = mod;
      entry.status = 'ready';
    } catch (err) {
      entry.status = 'failed';
      entry.error = err;
      console.error(`[registry] module "${meta.id}" failed to load`, err);
    }
  }));

  emit('registry:loaded');
}

export const getAll = () => [...entries.values()];                       // in config order
export const get = (id) => entries.get(id);
export const getEnabled = () => getAll().filter((e) => e.enabled && e.status === 'ready');

/* Switch a module on or off. Returns false if it is not allowed. */
export function setEnabled(id, enabled) {
  const entry = entries.get(id);
  if (!entry || entry.status !== 'ready') return false;
  if (entry.meta.required && !enabled) return false;   // protected modules stay on
  if (entry.enabled === enabled) return true;
  entry.enabled = enabled;
  emit('registry:changed', { id, enabled });
  emit(enabled ? 'module:enabled' : 'module:disabled', { id });
  return true;
}

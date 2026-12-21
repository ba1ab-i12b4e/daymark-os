/* ==========================================================================
   events.js: the notice board (event bus)
   Modules never call each other. They post notices and listen for notices.

     import { on, emit } from '../../core/events.js';
     const stop = on('habit:completed', (data) => { ... });   // listen
     emit('habit:completed', { id: 5 });                       // announce
     stop();                                                   // stop listening

   Naming rule for events:  <area>:<what happened>   e.g. xp:gained
   A listener that crashes never stops the others.
   ========================================================================== */

const handlers = new Map();   // event name -> set of listener functions

export function on(name, fn) {
  if (!handlers.has(name)) handlers.set(name, new Set());
  handlers.get(name).add(fn);
  return () => off(name, fn);           // calling the result stops listening
}

export function off(name, fn) {
  const set = handlers.get(name);
  if (set) set.delete(fn);
}

export function once(name, fn) {
  const stop = on(name, (data) => { stop(); fn(data); });
  return stop;
}

export function emit(name, data) {
  for (const fn of [...(handlers.get(name) || [])]) {
    try {
      fn(data);
    } catch (err) {
      console.error(`[events] a listener for "${name}" failed`, err);
    }
  }
}

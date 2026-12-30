/* ==========================================================================
   ui/motion.js: gentle "flow" when you move around the app.
   When you open a screen or switch a tab, the new content fades in and drifts up a
   few pixels, one piece after another. That is all it does, and it only reacts to
   things you did (a tap or a new screen), never to data refreshing by itself.
   Styles are in css/motion.css. Animations: Reduced (Settings) switches it all off.
   ========================================================================== */

const WINDOW_MS = 900;        // how long after a tap or a new screen we treat new content as "just arrived"
const MAX_STEPS = 8;          // only the first few pieces are staggered, the rest arrive together

export function mountMotion({ view, events }) {
  if (!view || typeof MutationObserver === 'undefined') return;
  let lastTrigger = 0;
  const trigger = () => { lastTrigger = performance.now(); };

  events.on('route:changed', trigger);
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[role="tab"], .seg__btn, .tabs button, .nav a, .nav__link')) trigger();
  }, true);

  const calm = () => document.documentElement.getAttribute('data-motion') === 'reduced'
    || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const skip = (n) => n.nodeType !== 1 || n.closest('[data-float="on"]') || n.closest('dialog') || n.classList.contains('layout-bar')
    || n.classList.contains('float-dock') || n.matches('script, style, template');

  new MutationObserver((records) => {
    if (calm() || performance.now() - lastTrigger > WINDOW_MS) return;
    let step = 0;
    for (const r of records) {
      for (const n of r.addedNodes) {
        if (skip(n) || n.classList.contains('motion-in')) continue;
        n.style.setProperty('--motion-i', String(Math.min(step, MAX_STEPS)));
        n.classList.add('motion-in');
        n.addEventListener('animationend', () => { n.classList.remove('motion-in'); n.style.removeProperty('--motion-i'); }, { once: true });
        step += 1;
      }
    }
  }).observe(view, { childList: true, subtree: true });
}

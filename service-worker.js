/* ==========================================================================
   service-worker.js: makes Daymark work without internet
   A service worker is a helper that sits between the app and the network.
   On the first online visit it saves a copy of every app file on the device.
   After that, the app opens from that copy, online or not.

   YOUR DATA IS NOT HERE. It lives in IndexedDB, which this file never touches,
   so an update can never delete it.

   RELEASE CHECKLIST (every time you change any app file):
     1. Change VERSION below AND `version` in js/core/config.js to the same new number.
     2. If you ADDED a file, add it to PRECACHE below. If you removed one, remove it.
     3. Upload everything. Users see "A new version is ready" and tap Update.
   Settings -> App and offline shows a warning if the two version numbers differ
   or if any listed file is missing from the saved copy.
   ========================================================================== */

'use strict';

const VERSION = '0.20.0';
const CACHE = `daymark-shell-${VERSION}`;
const CACHE_PREFIX = 'daymark-shell-';

/* Every file the app needs, relative to this file. Install is all or nothing:
   if any of these cannot be fetched, the new version is not installed and the
   previous one keeps working. */
const PRECACHE = [
  './',
  'index.html',
  'offline.html',
  'manifest.webmanifest',
  'design-preview.html',

  'assets/icons/icon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',

  'css/tokens.css',
  'css/themes.css',
  'css/base.css',
  'css/layout.css',
  'css/components.css',
  'css/habits.css',
  'css/goals.css',
  'css/progress.css',
  'css/dashboard.css',
  'css/finance.css',
  'css/career.css',
  'css/float-layout.css',
  'css/assistant.css',
  'css/voice.css',
  'css/motion.css',
  'css/glass.css',
  'css/hud.css',

  'js/main.js',
  'js/core/config.js',
  'js/core/events.js',
  'js/core/utils.js',
  'js/core/registry.js',
  'js/core/router.js',
  'js/core/migrations.js',
  'js/core/db.js',
  'js/core/settings.js',
  'js/core/theme.js',
  'js/core/backup.js',
  'js/core/sync.js',
  'js/core/pwa.js',
  'js/core/insights.js',
  'css/layout-editor.css',
  'css/settings.css',
  'js/core/profile.js',
  'js/core/career-insights.js',
  'js/core/day-insights.js',
  'js/core/voice-commands.js',
  'js/core/voice-teach.js',
  'js/core/data-tools.js',
  'js/modules/settings/bits.js',
  'js/modules/settings/about-you.js',
  'js/modules/settings/appearance.js',
  'js/modules/settings/data-cards.js',
  'js/modules/settings/modules-cards.js',
  'js/ui/layout-editor.js',
  'js/ui/float-layout.js',
  'js/ui/nav-toggle.js',
  'js/ui/voice.js',
  'js/ui/speak.js',
  'js/ui/motion.js',
  'js/core/money.js',
  'js/core/privacy.js',
  'js/ui/icons.js',
  'js/modules/dashboard/prompts.js',

  'js/ui/page.js',
  'js/ui/nav.js',
  'js/ui/toast.js',
  'js/ui/form-dialog.js',
  'js/ui/backup-reminder.js',
  'js/ui/pwa-banners.js',

  'js/modules/dashboard/index.js',
  'js/modules/dashboard/dashboard-logic.js',
  'js/modules/dashboard/widgets.js',
  'js/modules/dashboard/graphics.js',
  'js/modules/claude/index.js',
  'js/modules/claude/assistant-logic.js',
  'js/modules/claude/assistant-data.js',
  'js/modules/claude/assistant-view.js',
  'js/modules/claude/forms.js',
  'js/modules/career/index.js',
  'js/modules/career/career-logic.js',
  'js/modules/career/career-data.js',
  'js/modules/career/career-view.js',
  'js/modules/career/forms.js',
  'js/modules/finance/index.js',
  'js/modules/finance/finance-logic.js',
  'js/modules/finance/finance-data.js',
  'js/modules/finance/forms.js',
  'js/modules/finance/finance-view.js',
  'js/modules/projects/index.js',
  'js/modules/projects/projects-logic.js',
  'js/modules/projects/projects-data.js',
  'js/modules/projects/projects-view.js',
  'js/modules/projects/forms.js',
  'js/modules/habits/index.js',
  'js/modules/habits/habits-logic.js',
  'js/modules/habits/habits-data.js',
  'js/modules/habits/today-view.js',
  'js/modules/habits/week-view.js',
  'js/modules/habits/edit-form.js',
  'js/modules/goals/index.js',
  'js/modules/goals/goals-logic.js',
  'js/modules/goals/goals-data.js',
  'js/modules/goals/tasks-view.js',
  'js/modules/goals/goals-view.js',
  'js/modules/goals/forms.js',
  'js/modules/goals/task-actions.js',
  'js/modules/progression/index.js',
  'js/modules/progression/progress-logic.js',
  'js/modules/progression/progress-data.js',
  'js/modules/progression/listeners.js',
  'js/modules/progression/overview-view.js',
  'js/modules/progression/pledges-view.js',
  'js/modules/progression/rules-view.js',
  'js/modules/settings/index.js',
  'js/modules/settings/backup-card.js',
  'js/modules/settings/sync-card.js',
  'js/modules/settings/voice-tab.js',
  'js/modules/settings/app-card.js',
];

const OFFLINE_PAGE = 'offline.html';

/* ---------- Install: save every file (all or nothing) ---------- */
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(PRECACHE.map(async (path) => {
      // cache: 'reload' skips the browser's own short-term cache so we save the NEWEST files
      const response = await fetch(new Request(path, { cache: 'reload' }));
      if (!response.ok) throw new Error(`Could not save ${path} (${response.status})`);
      await cache.put(path, response);
    }));
    // We do NOT skip waiting here: the user chooses when to switch (see pwa.js).
  })());
});

/* ---------- Activate: remove old versions' files, take control ---------- */
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

/* ---------- Requests: serve from the saved copy first ---------- */
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;      // never touch other sites

  event.respondWith(request.mode === 'navigate' ? handleNavigation(request, url) : handleAsset(request));
});

async function handleNavigation(request, url) {
  const cache = await caches.open(CACHE);
  let hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  if (url.pathname.endsWith('/')) {                      // e.g. the app's folder address
    hit = await cache.match('./');
    if (hit) return hit;
  }
  try {
    return await fetch(request);
  } catch (err) {
    return (await cache.match(OFFLINE_PAGE)) || Response.error();
  }
}

async function handleAsset(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const response = await fetch(request);                 // not saved yet: try the network
  if (response.ok && response.type === 'basic') {
    await cache.put(request, response.clone());
  }
  return response;
}

/* ---------- Messages from the app ---------- */
self.addEventListener('message', (event) => {
  const message = event.data || {};
  if (message.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (message.type === 'GET_STATUS' && event.ports && event.ports[0]) {
    event.waitUntil(status().then((info) => event.ports[0].postMessage(info)));
  }
});

async function status() {
  const cache = await caches.open(CACHE);
  const saved = new Set((await cache.keys()).map((r) => r.url));
  const missing = PRECACHE.filter((path) => !saved.has(new URL(path, self.location.href).href));
  return {
    version: VERSION,
    cache: CACHE,
    expected: PRECACHE.length,
    cached: PRECACHE.length - missing.length,
    missing,
  };
}

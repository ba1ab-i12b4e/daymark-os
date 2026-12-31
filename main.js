/* ==========================================================================
   main.js: the starting point. Boots the app.
   Order: navigation -> saved settings -> appearance -> modules -> router -> offline/update banners -> backup reminder.
   ========================================================================== */

import { APP } from './core/config.js';
import * as events from './core/events.js';
import * as db from './core/db.js';
import * as settings from './core/settings.js';
import * as theme from './core/theme.js';
import * as privacy from './core/privacy.js';
import * as registry from './core/registry.js';
import * as router from './core/router.js';
import * as pwa from './core/pwa.js';
import { el, todayISO } from './core/utils.js';
import { mountNav } from './ui/nav.js';
import { mountBackupReminder } from './ui/backup-reminder.js';
import { mountLayoutEditor } from './ui/layout-editor.js';
import { mountFloatLayout } from './ui/float-layout.js';
import { mountNavToggle } from './ui/nav-toggle.js';
import { mountVoice } from './ui/voice.js';
import { mountMotion } from './ui/motion.js';
import { mountPwaBanners } from './ui/pwa-banners.js';

async function boot() {
  const ctx = { app: APP, events, db, settings, theme, registry, router, pwa };

  mountNav(document.getElementById('navList'), document.getElementById('navFooter'));

  await settings.load();              // never throws: falls back to defaults
  theme.init();                       // applies saved appearance, then follows changes
  privacy.init(settings);             // "Hide amounts" mode
  await registry.loadAll(ctx);

  // Re-apply the modules the user switched off earlier.
  for (const id of settings.get('modules.disabled')) registry.setEnabled(id, false);

  // From now on, remember every on/off change.
  events.on('registry:changed', () => {
    const disabled = registry.getAll().filter((e) => !e.enabled).map((e) => e.meta.id);
    settings.set('modules.disabled', disabled);
  });

  router.start(document.getElementById('view'), ctx);
  mountLayoutEditor({ view: document.getElementById('view'), router, settings, events });   // "Edit layout" button
  mountFloatLayout({ view: document.getElementById('view'), router, settings, events });   // Free-form (floating cards)
  mountNavToggle({ settings, events });   // hide / show the menu
  mountMotion({ view: document.getElementById('view'), events });   // gentle fade-in when screens and tabs change
  mountVoice({ view: document.getElementById('view'), settings, events, registry, router, db });   // microphone button

  // Offline copy, install and update handling (never blocks the app if it fails).
  mountPwaBanners(document.getElementById('statusHost'), document.getElementById('updateHost'));
  pwa.init().catch((err) => console.error('[main] offline setup failed', err));

  db.requestPersistence();            // asks the browser to protect our data (best effort)
  await recordRun();
  mountBackupReminder(document.getElementById('bannerHost'));
}

/* Remember when the app was first used and which version last ran. */
async function recordRun() {
  try {
    const record = await db.get('meta', 'app');
    const changed = record && record.lastVersion !== APP.version;
    await db.put('meta', {
      key: 'app',
      firstRun: (record && record.firstRun) || todayISO(),
      lastVersion: APP.version,
      previousVersion: changed ? record.lastVersion : (record && record.previousVersion) || null,
    });
  } catch (err) {
    console.warn('[main] could not record app run', err);
  }
}

boot().catch((err) => {
  console.error('[main] start-up failed', err);
  document.getElementById('view').replaceChildren(
    el('div', { class: 'page' },
      el('section', { class: 'card' },
        el('h2', { class: 'card__title', text: 'Daymark could not start' }),
        el('p', { text: String((err && err.message) || err) }))));
});

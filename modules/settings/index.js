/* ==========================================================================
   settings/index.js: the Settings screen.
   Seven sub-categories (tabs). Each tab is built in its own file:
     About you -> about-you.js        Appearance -> appearance.js
     Voice -> voice-tab.js (listening, spoken replies, Teach Daymark)
     Backup and restore -> backup-card.js + data-cards.js (exportCard)
     App and offline -> app-card.js + data-cards.js (appToolsCard)
     Storage -> data-cards.js          Modules -> modules-cards.js
   To add a tab, add one entry to TABS.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { backupCard } from './backup-card.js';
import { syncCard } from './sync-card.js';
import { appCard } from './app-card.js';
import { aboutYouTab } from './about-you.js';
import { appearanceTab } from './appearance.js';
import { voiceTab } from './voice-tab.js';
import { prefill } from '../../core/voice-teach.js';
import { modulesTab } from './modules-cards.js';
import { exportCard, storedCard, eraseCard, appToolsCard, storageStatusCard } from './data-cards.js';

const TABS = [
  { id: 'about',      label: 'About you',          build: aboutYouTab },
  { id: 'appearance', label: 'Appearance',         build: appearanceTab },
  { id: 'voice',      label: 'Voice',              build: voiceTab },
  { id: 'backup',     label: 'Backup and restore', build: (ctx) => [syncCard(ctx), backupCard(ctx), exportCard(ctx)] },
  { id: 'app',        label: 'App and offline',    build: (ctx) => [appCard(ctx), appToolsCard(ctx)] },
  { id: 'storage',    label: 'Storage',            build: (ctx) => [storageStatusCard(ctx), storedCard(ctx), eraseCard(ctx)] },
  { id: 'modules',    label: 'Modules',            build: modulesTab },
];

let current = 'about';   // remembered while the app is open

export default {
  render(container, ctx) {
    const panel = el('div', { class: 'grid settings-panel', role: 'tabpanel' });
    const tabs = el('div', { class: 'seg settings-tabs', role: 'tablist', 'aria-label': 'Settings sections' },
      TABS.map((t) => el('button', { type: 'button', role: 'tab', class: 'seg__btn', dataset: { tab: t.id }, onclick: () => show(t.id) }, t.label)));

    function show(id) {
      current = TABS.some((t) => t.id === id) ? id : 'about';
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === current)));
      let cards;
      try { cards = TABS.find((t) => t.id === current).build(ctx); }
      catch (err) { console.error('[settings] tab failed', err); cards = [el('section', { class: 'card' }, el('p', { text: `This section hit a problem: ${err.message}` }))]; }
      panel.replaceChildren(...[].concat(cards));
    }

    container.replaceChildren(pageWrap(
      pageHeader('Settings', 'Make Daymark look and behave the way you like.'),
      tabs, panel));
    if (prefill.phrase) current = 'voice';   // Daymark said "say teach"
    ctx.events.on('voice:teach-prefill', () => { if (panel.isConnected && current !== 'voice') show('voice'); });
    show(current);
  },
  destroy() { /* cards stop listening by themselves when they leave the screen */ },
};

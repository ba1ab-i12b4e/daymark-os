/* Settings module. Appearance (live and saved), backup and restore, module switches, storage status. */

import { el } from '../../core/utils.js';
import { DEFAULT_SETTINGS } from '../../core/config.js';
import { ACCENT_PRESETS } from '../../core/theme.js';
import { pageWrap, pageHeader } from '../../ui/page.js';
import { backupCard } from './backup-card.js';
import { appCard } from './app-card.js';

function formatBytes(n) {
  if (n === null || n === undefined) return 'unknown';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

let stopListening = null;   // lets us stop listening when you leave this screen

export default {
  render(container, ctx) {
    const { settings } = ctx;

    /* ---------------- Appearance ---------------- */
    const appearanceBody = el('div', { class: 'stack' });

    /* A row of buttons where exactly one is selected. */
    function choice(label, path, options) {
      const current = settings.get(path);
      return el('div', { class: 'field' },
        el('span', { class: 'field__label', text: label }),
        el('div', { class: 'row' }, ...options.map((o) =>
          el('button', {
            class: 'btn btn--sm' + (o.value === current ? ' btn--primary' : ''),
            'aria-pressed': String(o.value === current),
            text: o.label,
            onclick: () => settings.set(path, o.value),
          }))));
    }

    function accentField() {
      const current = settings.get('appearance.accent');
      const isCustom = /^#/.test(current);
      const swatches = Object.entries(ACCENT_PRESETS).map(([name, colour]) =>
        el('button', {
          class: 'swatch',
          style: `--swatch: ${colour}`,
          'aria-label': name,
          'aria-pressed': String(current === name),
          onclick: () => settings.set('appearance.accent', name),
        }));
      const picker = el('input', {
        type: 'color',
        class: 'swatch',
        style: `--swatch: ${isCustom ? current : 'conic-gradient(#f0647d, #f5b94a, #3ecf8e, #5b8def, #9b7bff, #f0647d)'}`,
        'aria-label': 'Custom colour',
        'aria-pressed': String(isCustom),
        value: isCustom ? current : '#5b8def',
        onchange: (e) => settings.set('appearance.accent', e.target.value.toLowerCase()),
      });
      return el('div', { class: 'field' },
        el('span', { class: 'field__label', text: 'Accent colour' }),
        el('div', { class: 'row' }, ...swatches, picker),
        el('span', { class: 'faint', text: 'The last circle lets you pick any colour.' }));
    }

    function drawAppearance() {
      appearanceBody.replaceChildren(
        choice('Style', 'appearance.style', [
          { value: 'glass', label: 'Glass' }, { value: 'hud', label: 'HUD' }, { value: 'classic', label: 'Classic' }]),
        choice('Theme', 'appearance.theme', [
          { value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]),
        accentField(),
        choice('Text size', 'appearance.fontScale', [
          { value: 0.9, label: 'Small' }, { value: 1, label: 'Normal' },
          { value: 1.15, label: 'Large' }, { value: 1.3, label: 'Extra large' }]),
        choice('Font style', 'appearance.font', [
          { value: 'system', label: 'System' }, { value: 'serif', label: 'Serif' },
          { value: 'mono', label: 'Monospace' }]),
        choice('Card style (Classic only)', 'appearance.cards', [
          { value: 'raised', label: 'Raised' }, { value: 'flat', label: 'Flat' },
          { value: 'outline', label: 'Outline' }]),
        choice('Spacing', 'appearance.density', [
          { value: 1, label: 'Comfortable' }, { value: 0.8, label: 'Compact' }]),
        el('div', { class: 'row' },
          el('button', {
            class: 'btn btn--sm',
            text: 'Reset appearance',
            onclick: async () => {
              for (const [key, value] of Object.entries(DEFAULT_SETTINGS.appearance)) {
                await settings.set(`appearance.${key}`, value);
              }
            },
          })));
    }
    drawAppearance();

    if (stopListening) stopListening();
    stopListening = ctx.events.on('settings:changed', ({ path }) => {
      if (path.startsWith('appearance.')) drawAppearance();
    });

    /* ---------------- Module switches ---------------- */
    const list = el('div', { class: 'stack' });

    function control(entry) {
      if (entry.status === 'failed') return el('span', { class: 'badge badge--danger', text: 'Failed' });
      if (entry.meta.required) return el('span', { class: 'badge', text: 'Always on' });
      return el('button', {
        class: 'btn btn--sm' + (entry.enabled ? ' btn--primary' : ''),
        'aria-pressed': String(entry.enabled),
        text: entry.enabled ? 'On' : 'Off',
        onclick: () => { ctx.registry.setEnabled(entry.meta.id, !entry.enabled); drawModules(); },
      });
    }

    function drawModules() {
      list.replaceChildren(...ctx.registry.getAll().map((entry) =>
        el('div', { class: 'row row--between' },
          el('div', {},
            el('strong', { text: entry.meta.name }),
            el('p', { class: 'muted', text: entry.meta.description })),
          control(entry))));
    }
    drawModules();

    /* ---------------- Storage status ---------------- */
    const storageBody = el('div', { class: 'stack' }, el('p', { class: 'muted', text: 'Checking…' }));

    async function drawStorage() {
      const info = await ctx.db.info();
      const saving = settings.status();
      const row = (label, value, badge) => el('div', { class: 'row row--between' },
        el('span', { text: label }),
        badge || el('span', { class: 'muted', text: value }));

      const rows = [];
      if (info.ok) {
        rows.push(row('Database', '', el('span', { class: 'badge badge--success', text: 'Working' })));
        rows.push(row('Database version', String(info.version)));
        rows.push(row('Data stores', String(info.stores.length)));
        rows.push(row('Space used', formatBytes(info.usage)));
        rows.push(row('Protected from clean-up', '',
          info.persisted === true
            ? el('span', { class: 'badge badge--success', text: 'Yes' })
            : el('span', { class: 'badge badge--warning', text: info.persisted === false ? 'Not yet' : 'Unknown' })));
      } else {
        rows.push(row('Database', '', el('span', { class: 'badge badge--danger', text: 'Unavailable' })));
        rows.push(el('p', { text: info.error }));
      }
      if (!saving.saving) {
        rows.push(el('p', { class: 'muted', text: `Changes cannot be saved right now: ${saving.error}` }));
      }
      if (info.ok && info.persisted !== true) {
        rows.push(el('p', { class: 'faint', text: 'Tip: after installing Daymark to your Home Screen, the browser is far less likely to clear your data. Backups (coming soon) are the real safety net.' }));
      }
      storageBody.replaceChildren(...rows);
    }
    drawStorage();

    container.replaceChildren(pageWrap(
      pageHeader('Settings', 'Make Daymark look and behave the way you like.'),
      el('div', { class: 'grid' },
        el('section', { class: 'card' },
          el('h2', { class: 'card__title', text: 'About you' }),
          el('label', { class: 'field' },
            el('span', { class: 'field__label', text: 'Your name' }),
            el('input', { class: 'input', type: 'text', maxlength: 30, autocomplete: 'given-name', value: settings.get('profile.name'), placeholder: 'Used in the greeting',
              onchange: (e) => settings.set('profile.name', e.target.value.trim()) })),
          el('p', { class: 'faint', text: 'Stays on this device. Also added to AI prompts you copy, so remove it there if you prefer.' })),
        el('section', { class: 'card span-2' },
          el('h2', { class: 'card__title', text: 'Appearance' }),
          appearanceBody,
          el('p', { class: 'faint', text: 'Changes apply instantly and are saved on this device.' })),
        backupCard(ctx),
        appCard(ctx),
        el('section', { class: 'card' },
          el('h2', { class: 'card__title', text: 'Modules' }),
          list),
        el('section', { class: 'card' },
          el('h2', { class: 'card__title', text: 'Storage' }),
          storageBody))));
  },

  destroy() {
    if (stopListening) { stopListening(); stopListening = null; }
  },
};

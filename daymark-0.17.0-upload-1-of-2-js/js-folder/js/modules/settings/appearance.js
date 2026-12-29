/* ==========================================================================
   settings/appearance.js: the "Appearance" sub-screen
   Cards: Look, Text and spacing, Motion and effects, Clock and menu.
   ========================================================================== */

import { el } from '../../core/utils.js';
import { DEFAULT_SETTINGS } from '../../core/config.js';
import { ACCENT_PRESETS } from '../../core/theme.js';
import { liveCard, choice, toggle } from './bits.js';

function accentField(ctx) {
  const current = ctx.settings.get('appearance.accent');
  const isCustom = /^#/.test(current);
  const swatches = Object.entries(ACCENT_PRESETS).map(([name, colour]) => el('button', {
    type: 'button', class: 'swatch', style: `--swatch: ${colour}`, 'aria-label': name, 'aria-pressed': String(current === name),
    onclick: () => ctx.settings.set('appearance.accent', name),
  }));
  const picker = el('input', {
    type: 'color', class: 'swatch', 'aria-label': 'Custom colour', 'aria-pressed': String(isCustom), value: isCustom ? current : '#5b8def',
    style: `--swatch: ${isCustom ? current : 'conic-gradient(#f0647d, #f5b94a, #3ecf8e, #5b8def, #9b7bff, #f0647d)'}`,
    onchange: (e) => ctx.settings.set('appearance.accent', e.target.value.toLowerCase()),
  });
  return el('div', { class: 'field' },
    el('span', { class: 'field__label', text: 'Accent colour' }),
    el('div', { class: 'row' }, ...swatches, picker),
    el('span', { class: 'faint', text: 'The last circle lets you pick any colour.' }));
}

export function appearanceTab(ctx) {
  const P = ['appearance.', 'layout.dock'];
  return [
    liveCard(ctx, {
      title: 'Look', prefixes: P, intro: 'Changes apply instantly and are saved on this device.',
      build: () => [
        choice(ctx, 'Style', 'appearance.style', [{ value: 'glass', label: 'Glass' }, { value: 'hud', label: 'HUD' }, { value: 'classic', label: 'Classic' }]),
        choice(ctx, 'Theme', 'appearance.theme', [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]),
        accentField(ctx),
      ],
    }),
    liveCard(ctx, {
      title: 'Text and spacing', prefixes: P,
      build: () => [
        choice(ctx, 'Text size', 'appearance.fontScale', [{ value: 0.9, label: 'Small' }, { value: 1, label: 'Normal' }, { value: 1.15, label: 'Large' }, { value: 1.3, label: 'Extra large' }]),
        choice(ctx, 'Font style', 'appearance.font', [{ value: 'system', label: 'System' }, { value: 'serif', label: 'Serif' }, { value: 'mono', label: 'Monospace' }]),
        choice(ctx, 'Spacing', 'appearance.density', [{ value: 1, label: 'Comfortable' }, { value: 0.8, label: 'Compact' }]),
        choice(ctx, 'Corners', 'appearance.radius', [{ value: 'sharp', label: 'Sharp' }, { value: 'normal', label: 'Normal' }, { value: 'round', label: 'Round' }], 'How rounded cards and buttons are.'),
        choice(ctx, 'Card style (Classic only)', 'appearance.cards', [{ value: 'raised', label: 'Raised' }, { value: 'flat', label: 'Flat' }, { value: 'outline', label: 'Outline' }]),
      ],
    }),
    liveCard(ctx, {
      title: 'Motion and effects', prefixes: P,
      intro: 'Calmer settings use less battery and help if movement bothers you.',
      build: () => [
        choice(ctx, 'Animations', 'appearance.motion', [{ value: 'full', label: 'Full' }, { value: 'reduced', label: 'Reduced' }], 'Reduced switches off wiggles, slides and glowing movement.'),
        choice(ctx, 'Hidden cards', 'layout.dock', [{ value: 'hide', label: 'Out of sight' }, { value: 'show', label: 'Icons in a dock' }], 'Free-form cards you hide vanish until you bring them back (Edit layout, or by voice). Choose icons to see a small dock instead.'),
        choice(ctx, 'Glass, glow and blur', 'appearance.effects', [{ value: 'full', label: 'Full' }, { value: 'minimal', label: 'Minimal' }], 'Minimal removes blur and background glow. Faster on older devices.'),
      ],
    }),
    liveCard(ctx, {
      title: 'Voice commands', prefixes: ['voice.'],
      intro: 'Say what you want: "hide the finance card", "open career", "add task: call the agent", "tick morning walk". Full list in docs/VOICE.md.',
      build: () => [
        choice(ctx, 'Microphone button', 'voice.enabled', [{ value: true, label: 'Show' }, { value: false, label: 'Hide' }], 'The button sits just above Edit layout.'),
        choice(ctx, 'Listening', 'voice.listen', [{ value: 'tap', label: 'Tap for each command' }, { value: 'always', label: 'Keep listening' }], 'Keep listening: tap the mic once and it stays on, but only acts on sentences that start with "Daymark". Best on a PC; Safari on iPad may stop it now and then.'),
        el('p', { class: 'faint', text: 'Privacy: your browser (Apple Safari, Google Chrome or Microsoft Edge) sends the audio to its own speech service to turn it into words. Daymark never records or stores your voice. It needs an internet connection.' }),
      ],
    }),
    liveCard(ctx, {
      title: 'Clock and menu', prefixes: P,
      build: () => [
        choice(ctx, 'Clock', 'appearance.clock24', [{ value: true, label: '24-hour' }, { value: false, label: 'am / pm' }]),
        choice(ctx, 'Menu on wide screens', 'appearance.sidebar', [{ value: 'full', label: 'Full' }, { value: 'compact', label: 'Icons only' }], 'Icons only gives your cards more room.'),
        el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--sm', text: 'Reset appearance to defaults', onclick: async () => {
          for (const [key, value] of Object.entries(DEFAULT_SETTINGS.appearance)) await ctx.settings.set(`appearance.${key}`, value);
        } })),
      ],
    }),
  ];
}

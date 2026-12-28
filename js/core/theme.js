/* ==========================================================================
   theme.js: applies the appearance settings to the page
   Reads settings.get('appearance.*') and writes them onto <html>, where the
   CSS (themes.css, base.css, components.css) picks them up:

     appearance.style      -> <html data-style="glass|classic">
     appearance.theme      -> <html data-theme="dark|light">
     appearance.accent     -> <html data-accent="blue|teal|...">  or, for a custom
                              #rrggbb colour, inline --accent variables
     appearance.fontScale  -> --font-scale
     appearance.font       -> <html data-font="system|serif|mono">
     appearance.cards      -> <html data-cards="raised|flat|outline">
     appearance.density    -> --density

   It re-applies automatically whenever an appearance setting changes.
   It also keeps a tiny copy of the theme in localStorage so the NEXT visit
   paints the right colours instantly (see the small script in index.html).
   ========================================================================== */

import * as settings from './settings.js';
import { on } from './events.js';

const root = document.documentElement;
const MIRROR_KEY = 'daymark-theme';
const THEME_COLOURS = { dark: '#0f1115', light: '#f4f5f8' };
const GLASS_COLOURS = { dark: '#06121c', light: '#e3f0f4' };
const HUD_COLOURS = { dark: '#020a12', light: '#dbe9f0' };   // browser bar colour

/* ---- Colour helpers for custom accent colours ---- */

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/* Black or white text, whichever is easier to read on this colour. */
function contrastOn(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return luminance > 0.4 ? '#10131a' : '#ffffff';
}

function applyAccent(accent) {
  const custom = /^#[0-9a-fA-F]{6}$/.test(accent);
  if (custom) {
    const { r, g, b } = hexToRgb(accent);
    root.removeAttribute('data-accent');
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-contrast', contrastOn(accent));
    root.style.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.16)`);
  } else {
    root.setAttribute('data-accent', accent);
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-contrast');
    root.style.removeProperty('--accent-soft');
  }
}

/* ---- Public API ---- */

export function apply() {
  const theme = settings.get('appearance.theme');
  root.setAttribute('data-theme', theme);
  const style = settings.get('appearance.style');
  // Only Chromium can bend the backdrop with an SVG filter; Safari gets blur and shine only.
  const chromium = !!(navigator.userAgentData?.brands || []).some((b) => /Chromium/.test(b.brand));
  root.setAttribute('data-refract', chromium ? 'on' : 'off');
  root.setAttribute('data-style', style);
  applyAccent(settings.get('appearance.accent'));
  root.style.setProperty('--font-scale', String(settings.get('appearance.fontScale')));
  root.setAttribute('data-font', settings.get('appearance.font'));
  root.setAttribute('data-cards', settings.get('appearance.cards'));
  root.style.setProperty('--density', String(settings.get('appearance.density')));
  const k = { sharp: 0.35, normal: 1, round: 1.5 }[settings.get('appearance.radius')] || 1;
  root.style.setProperty('--radius-sm', `${Math.round(8 * k)}px`);
  root.style.setProperty('--radius-md', `${Math.round(14 * k)}px`);
  root.style.setProperty('--radius-lg', `${Math.round(20 * k)}px`);
  root.setAttribute('data-motion', settings.get('appearance.motion'));
  root.setAttribute('data-effects', settings.get('appearance.effects'));
  root.setAttribute('data-nav', settings.get('appearance.sidebar'));

  // Colour of the browser bar on phones and iPad.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', (style === 'glass' ? GLASS_COLOURS : style === 'hud' ? HUD_COLOURS : THEME_COLOURS)[theme] || THEME_COLOURS.dark);

  // Tiny copy used by index.html to avoid a flash of the wrong theme.
  try { localStorage.setItem(MIRROR_KEY, theme); localStorage.setItem('daymark-style', style); } catch (err) { /* optional */ }
}

export function init() {
  apply();
  on('settings:loaded', apply);
  on('settings:changed', ({ path }) => {
    if (path.startsWith('appearance.')) apply();
  });
}

/* Settings screens use these lists to build their controls. */
export const ACCENT_PRESETS = {
  blue: '#5b8def',
  cyan: '#19d3ff',
  teal: '#2bb5a0',
  green: '#3ecf8e',
  amber: '#f5b94a',
  rose: '#f0647d',
  purple: '#9b7bff',
};

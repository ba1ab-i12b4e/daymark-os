/* ==========================================================================
   privacy.js: "Hide amounts" mode.
   Keeps money.js in step with the saved setting privacy.hideAmounts, so every
   rand amount in the app (Finance and the Dashboard) shows as "R ••••".
   ========================================================================== */

import { setMasked } from './money.js';
import { on } from './events.js';

export function init(settings) {
  setMasked(settings.get('privacy.hideAmounts'));
  on('settings:changed', ({ path, value }) => { if (path === 'privacy.hideAmounts') setMasked(value); });
}

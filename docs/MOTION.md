# Motion

Small, calm movement so the app flows. The look itself is unchanged.

## What moves
- New screen or new tab content fades in and drifts up about 10 pixels, one piece after another (`js/ui/motion.js`, `css/motion.css`).
- Pop-up forms ease open; the dimmed background fades.
- Buttons and tabs dip slightly when pressed; openable cards lift when you point at them.
- Progress bars glide to their new value.

## What does not move
Nothing animates just because data refreshed (for example ticking a task). Only screens and tabs you open, and things you touch.

## Turning it off
Settings → Appearance → Animations → **Reduced**. Your device's own reduced-motion setting is also respected.

## Changing it
Timings and distances are in `css/motion.css` (the `motion-in` keyframes and the `.36s` / `45ms` numbers). Free-form cards, dialogs and the Edit layout bar are skipped on purpose.

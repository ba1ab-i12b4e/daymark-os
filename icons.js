/* ==========================================================================
   ui/icons.js: a small set of line icons, drawn as inline SVG (no files to
   load, so they work offline and take the text colour). Usage:
     icon('goals')            -> an <svg> element
     hasIcon('goals')         -> true / false
   To add one: add a name and its drawing (24 x 24 grid) to PATHS.
   ========================================================================== */

const NS = 'http://www.w3.org/2000/svg';

const PATHS = {
  dashboard:   'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10',
  claude:      'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  career:      'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  finance:     'M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  projects:    'M3 6h6l2 2h10v11H3z',
  habits:      'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 11a1 1 0 100 2 1 1 0 000-2z',
  goals:       'M5 21V4M5 5h12l-2 4 2 4H5',
  progression: 'M8 4h8v5a4 4 0 01-8 0zM8 6H5v2a3 3 0 003 3M16 6h3v2a3 3 0 01-3 3M12 13v4M8 20h8M10 17h4',
  settings:    'M12 9a3 3 0 100 6 3 3 0 000-6zM19 12l2-1-1-3-2 .5a7 7 0 00-1.5-1.5L17 4l-3-1-1 2a7 7 0 00-2 0L10 3 7 4l.5 2A7 7 0 006 7.5L4 7 3 10l2 1a7 7 0 000 2l-2 1 1 3 2-.5A7 7 0 007.5 18L7 20l3 1 1-2a7 7 0 002 0l1 2 3-1-.5-2a7 7 0 001.5-1.5l2 .5 1-3-2-1a7 7 0 000-2z',
  tasks:       'M4 4h16v16H4zM8 12l3 3 5-6',
  stats:       'M5 20V12M12 20V5M19 20v-9',
  theme:       'M12 3a9 9 0 109 9 7 7 0 01-9-9z',
  eye:         'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  eyeoff:      'M3 3l18 18M10.6 6a10 10 0 011.4-.1c6.5 0 10 6.1 10 6.1a17 17 0 01-3.2 3.9M6.6 7.6A17 17 0 002 11.9s3.5 6.1 10 6.1a10 10 0 004-.8M9.9 9.9a3 3 0 004.2 4.2',
  undo:        'M4 9h11a5 5 0 010 10H9M4 9l4-4M4 9l4 4',
  resize:      'M20 10v10H10M20 20L11 11M14 20h6',
  grip:        'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  layout:      'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  minimise:    'M5 19h14',
  menu:        'M4 7h16M4 12h16M4 17h16',
  mic:         'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3M9 21h6',
  float:       'M3 4h11v9H3zM10 11h11v9H10z',
  backup:      'M12 4v11M7 11l5 5 5-5M5 20h14',
  style:       'M12 3a9 9 0 000 18c1.7 0 2-1 1.6-2-.5-1.2.2-2.5 1.6-2.5H17a4 4 0 004-4c0-5-4-9.5-9-9.5zM7.5 11a1 1 0 100-2 1 1 0 000 2zM11 7.5a1 1 0 100-2 1 1 0 000 2zM15.5 8.5a1 1 0 100-2 1 1 0 000 2z',
  send:        'M4 12l16-8-6 16-3-6z',
  clock:       'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
  calendar:    'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  wifi:        'M3 9a14 14 0 0118 0M6 12.5a10 10 0 0112 0M9 16a5.5 5.5 0 016 0M12 19.5h.01',
  copy:        'M9 9h11v11H9zM5 15V4h11',
  check:       'M5 12l5 5 9-10',
  bed:         'M3 18V7M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5',
  dumbbell:    'M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12',
  book:        'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13',
  leaf:        'M5 19C5 10 10 5 20 4c0 10-5 15-14 15zM5 19c2-4 5-7 9-9',
  star:        'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  bolt:        'M13 3L5 14h6l-1 7 8-11h-6z',
  target:      'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 11a1 1 0 100 2 1 1 0 000-2z',
  arrow:       'M5 12h14M13 6l6 6-6 6',
};

export const hasIcon = (name) => name in PATHS;

export function icon(name, size = 20) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('class', `icon icon--${name}`);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.7');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', PATHS[name] || PATHS.star);
  svg.append(p);
  return svg;
}

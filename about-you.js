/* ==========================================================================
   settings/about-you.js: the "About you" sub-screen.
   Cards: The basics, Work and study, Health and sleep, What matters to me,
   My own details (add whatever you like), Sharing with AI.
   Everything stays on this device.
   ========================================================================== */

import { el, uid, todayISO } from '../../core/utils.js';
import { openFormDialog, field } from '../../ui/form-dialog.js';
import { toast } from '../../ui/toast.js';
import { liveCard, copyWithToast } from './bits.js';
import {
  FIELDS, GROUPS, DETAIL_TYPES, SUGGESTIONS, SHARE_MODES, groupLabel, groupDefaultAi,
  ageFromBirthday, relativeDate, validateDetail, aboutLines,
} from '../../core/profile.js';

/* One built-in field as a form control. */
function fieldControl(ctx, f) {
  const path = `profile.${f.path}`;
  const value = ctx.settings.get(path);
  const save = async (raw) => {
    const ok = await ctx.settings.set(path, raw);
    if (!ok) toast('That value cannot be saved. Check it and try again.');
  };
  let control;
  if (f.type === 'note') {
    control = el('textarea', { class: 'input', rows: 3, maxlength: f.max, value: value || '', onchange: (e) => save(e.target.value.trim()) });
    control.value = value || '';
  } else if (f.type === 'select') {
    control = el('select', { class: 'input', onchange: (e) => save(e.target.value) },
      ...f.options.map((o) => el('option', { value: o.value, text: o.label, selected: o.value === value })));
  } else if (f.type === 'number') {
    control = el('input', { class: 'input', type: 'number', inputmode: 'decimal', step: 'any', min: f.min, max: f.max, value: value || '',
      onchange: (e) => save(e.target.value === '' ? 0 : Number(e.target.value)) });
  } else if (f.type === 'date') {
    control = el('input', { class: 'input', type: 'date', max: todayISO(), value: value || '', onchange: (e) => save(e.target.value) });
  } else if (f.type === 'time') {
    control = el('input', { class: 'input', type: 'time', value: value || '', onchange: (e) => save(e.target.value) });
  } else {
    control = el('input', { class: 'input', type: 'text', maxlength: f.max, autocomplete: 'off', value: value || '', onchange: (e) => save(e.target.value.trim()) });
  }
  const extra = [];
  if (f.hint) extra.push(el('span', { class: 'faint', text: f.hint }));
  if (f.path === 'birthday') {
    const age = ageFromBirthday(value, todayISO());
    if (age !== null) extra.push(el('span', { class: 'faint', text: `You are ${age} years old.` }));
  }
  return el('div', { class: 'field' }, el('label', { class: 'field__label', for: (control.id = control.id || uid('f')), text: f.label }), control, ...extra);
}

function fieldsCard(ctx, group, title, intro) {
  const list = FIELDS.filter((f) => f.group === group);
  const filled = () => list.filter((f) => { const v = ctx.settings.get(`profile.${f.path}`); return v !== '' && v !== 0 && v !== undefined; }).length;
  return liveCard(ctx, {
    title, intro, prefixes: ['profile.birthday'],
    build: () => [...list.map((f) => fieldControl(ctx, f)), el('p', { class: 'faint', text: `${filled()} of ${list.length} filled in.` })],
  });
}

/* ---------- Add / edit a detail ---------- */

function openDetailForm(ctx, detail, preset) {
  const base = detail || preset || {};
  const state = { group: base.group || 'life', type: base.type || 'text', label: base.label || '', value: detail?.value || '', ai: detail ? detail.ai : groupDefaultAi(base.group || 'life') };
  const groupSel = el('select', { class: 'input', onchange: (e) => { state.group = e.target.value; if (!detail) { state.ai = groupDefaultAi(state.group); aiBox.checked = state.ai; } drawChips(); } },
    ...GROUPS.map((g) => el('option', { value: g.id, text: g.label, selected: g.id === state.group })));
  const typeSel = el('select', { class: 'input', onchange: (e) => { keepValue(); state.type = e.target.value; state.value = ''; drawValue(); } },
    ...DETAIL_TYPES.map((t) => el('option', { value: t.id, text: t.label, selected: t.id === state.type })));
  const labelIn = el('input', { class: 'input', type: 'text', maxlength: 60, placeholder: 'For example: Passport expiry', value: state.label, oninput: (e) => { state.label = e.target.value; } });
  const valueHost = el('div');
  const chips = el('div', { class: 'row detail-chips' });
  const aiBox = el('input', { type: 'checkbox', checked: state.ai, onchange: (e) => { state.ai = e.target.checked; } });

  function keepValue() { const v = valueHost.querySelector('input, textarea'); if (v) state.value = v.value; }
  function drawValue() {
    const common = { class: 'input', id: 'detailValue' };
    const input = state.type === 'note' ? el('textarea', { ...common, rows: 4, maxlength: 600 })
      : state.type === 'date' ? el('input', { ...common, type: 'date' })
      : state.type === 'number' ? el('input', { ...common, type: 'number', step: 'any', inputmode: 'decimal' })
      : el('input', { ...common, type: 'text', maxlength: 600 });
    input.value = state.value;
    valueHost.replaceChildren(field('Value', input));
  }
  function drawChips() {
    if (detail) { chips.replaceChildren(); return; }
    const ideas = SUGGESTIONS.filter((s) => s.group === state.group && !(ctx.settings.get('profile.details') || []).some((d) => d.label === s.label));
    chips.replaceChildren(...ideas.slice(0, 6).map((s) => el('button', { type: 'button', class: 'chip', text: s.label,
      onclick: () => { state.label = s.label; state.type = s.type; state.value = ''; labelIn.value = s.label; typeSel.value = s.type; drawValue(); } })));
  }
  drawValue(); drawChips();

  return openFormDialog({
    title: detail ? 'Edit detail' : 'Add a detail about you', submitLabel: detail ? 'Save' : 'Add detail',
    content: el('div', { class: 'stack' },
      field('Where does it belong?', groupSel),
      detail ? null : el('div', { class: 'stack' }, el('span', { class: 'faint', text: 'Ideas for this group (tap one to fill it in):' }), chips),
      field('What is it?', labelIn),
      field('What kind of detail?', typeSel),
      valueHost,
      el('label', { class: 'row' }, aiBox, el('span', { text: 'Share with AI prompts (only when sharing is set to "Selected details")' }))),
    onSave: async () => {
      keepValue();
      const r = validateDetail({ ...state, label: labelIn.value });
      if (!r.ok) throw new Error(r.error);
      const list = ctx.settings.get('profile.details') || [];
      const next = detail ? list.map((d) => (d.id === detail.id ? { ...d, ...r.value } : d)) : [...list, { id: uid('detail'), ...r.value }];
      if (!(await ctx.settings.set('profile.details', next))) throw new Error('Could not save. You can keep up to 100 details.');
    },
    onDelete: detail ? async () => { await ctx.settings.set('profile.details', (ctx.settings.get('profile.details') || []).filter((d) => d.id !== detail.id)); } : null,
    deleteWarning: detail ? `Delete "${detail.label}"?` : '',
  });
}

function detailsCard(ctx) {
  return liveCard(ctx, {
    title: 'My own details', wide: true,
    intro: 'Anything else about your life that Daymark or an AI helper should know: documents and dates, health notes, people, interests. Add as many as you like.',
    prefixes: ['profile.details'],
    build: () => {
      const details = ctx.settings.get('profile.details') || [];
      const today = todayISO();
      const rows = [el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--primary', onclick: () => openDetailForm(ctx, null) }, 'Add a detail'))];
      if (!details.length) {
        rows.push(el('p', { class: 'muted', text: 'Nothing here yet. Ideas to start with:' }),
          el('div', { class: 'row detail-chips' }, ...SUGGESTIONS.filter((_, i) => [0, 4, 7, 9, 13, 15, 17, 20].includes(i)).map((s) => el('button', { type: 'button', class: 'chip', text: s.label,
            onclick: () => openDetailForm(ctx, null, s) }))),
          el('p', { class: 'faint', text: 'Tap "Add a detail" and pick a group to see ideas for it.' }));
        return rows;
      }
      for (const g of GROUPS) {
        const inGroup = details.filter((d) => d.group === g.id);
        if (!inGroup.length) continue;
        rows.push(el('h3', { class: 'detail-group', text: g.label }),
          ...inGroup.map((d) => el('div', { class: 'detail-row' },
            el('div', { class: 'detail-row__main' },
              el('strong', { text: d.label }),
              el('span', { class: 'muted', text: d.type === 'date' ? `${d.value}  (${relativeDate(d.value, today)})` : d.value })),
            d.ai ? el('span', { class: 'badge', text: 'Shared with AI' }) : null,
            el('button', { type: 'button', class: 'btn btn--sm', onclick: () => openDetailForm(ctx, d) }, 'Edit'))));
      }
      return rows;
    },
  });
}

function sharingCard(ctx) {
  return liveCard(ctx, {
    title: 'Sharing with AI', wide: true, prefixes: ['profile.'],
    intro: 'Daymark never sends anything anywhere. When you copy a prompt for Claude or another AI, these are the details that go into it.',
    build: () => {
      const mode = ctx.settings.get('profile.shareWithAi');
      const lines = aboutLines(ctx.settings.get('profile'), mode, todayISO());
      return [
        el('div', { class: 'field' }, el('span', { class: 'field__label', text: 'What goes into AI prompts' }),
          el('div', { class: 'row' }, ...SHARE_MODES.map((m) => el('button', { type: 'button', class: 'btn btn--sm' + (m.value === mode ? ' btn--primary' : ''), 'aria-pressed': String(m.value === mode), text: m.label, onclick: () => ctx.settings.set('profile.shareWithAi', m.value) }))),
          el('span', { class: 'faint', text: SHARE_MODES.find((m) => m.value === mode).help })),
        el('div', { class: 'field' }, el('span', { class: 'field__label', text: 'Preview of what would be shared' }),
          el('pre', { class: 'detail-preview', text: lines.length ? lines.join('\n') : '(nothing)' })),
        el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn btn--sm', onclick: () => copyWithToast(aboutLines(ctx.settings.get('profile'), 'all', todayISO()).join('\n'), 'Your whole profile was copied') }, 'Copy my whole profile as text'),
          el('span', { class: 'faint', text: 'Includes everything, for pasting into a chat yourself.' })),
      ];
    },
  });
}

export function aboutYouTab(ctx) {
  return [
    fieldsCard(ctx, 'basics', 'The basics', 'Who you are. Your name is used in the greeting on the Dashboard.'),
    fieldsCard(ctx, 'work', 'Work and study', 'Where you are with work, and where you are heading.'),
    fieldsCard(ctx, 'health', 'Health and sleep', 'Only for you. Height and weight are never shared with AI prompts.'),
    fieldsCard(ctx, 'life', 'What matters to me', 'A few honest lines help an AI helper give advice that fits you.'),
    detailsCard(ctx),
    sharingCard(ctx),
  ];
}

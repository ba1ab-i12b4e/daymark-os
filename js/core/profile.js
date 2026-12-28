/* ==========================================================================
   core/profile.js: everything about "About you", as plain logic (no screen code).
   - the built-in fields and the groups of custom details
   - age, countdown text, validation of a custom detail
   - which lines may be shared with an AI prompt (setting profile.shareWithAi)
   ========================================================================== */

export const GROUPS = [
  { id: 'basics',    label: 'Basics',              ai: true },
  { id: 'work',      label: 'Work and study',      ai: true },
  { id: 'life',      label: 'Life and values',     ai: true },
  { id: 'interests', label: 'Interests',           ai: true },
  { id: 'health',    label: 'Health and body',     ai: false },
  { id: 'money',     label: 'Money',               ai: false },
  { id: 'people',    label: 'People',              ai: false },
  { id: 'documents', label: 'Documents and dates', ai: false },
  { id: 'other',     label: 'Other',               ai: false },
];

export const DETAIL_TYPES = [
  { id: 'text',   label: 'Short text' },
  { id: 'note',   label: 'Longer note' },
  { id: 'number', label: 'Number' },
  { id: 'date',   label: 'Date' },
];

export const STATUS_OPTIONS = [
  { value: '', label: 'Not set' }, { value: 'job-seeking', label: 'Looking for work' }, { value: 'employed', label: 'Employed' },
  { value: 'self-employed', label: 'Self-employed' }, { value: 'studying', label: 'Studying' }, { value: 'between', label: 'Between things' }, { value: 'other', label: 'Other' },
];

export const SHARE_MODES = [
  { value: 'none', label: 'Nothing', help: 'AI prompts contain no personal details at all.' },
  { value: 'name', label: 'Name only', help: 'Only the name you chose to be called.' },
  { value: 'selected', label: 'Selected details', help: 'Your name, age, work details, what matters to you, and custom details marked "Share with AI". Never your exact birthday, weight, height or full name.' },
];

/* Built-in fields. `ai: true` means they are sent in "Selected details" mode. type: text | note | number | date | time | select */
export const FIELDS = [
  { group: 'basics', path: 'name',       label: 'What should Daymark call you?', type: 'text', max: 30, hint: 'Used in the greeting', ai: true, special: 'name' },
  { group: 'basics', path: 'fullName',   label: 'Full name', type: 'text', max: 60 },
  { group: 'basics', path: 'birthday',   label: 'Date of birth', type: 'date', hint: 'Only used to work out your age', ai: 'age' },
  { group: 'basics', path: 'pronouns',   label: 'Pronouns', type: 'text', max: 30, ai: true },
  { group: 'basics', path: 'city',       label: 'Town or city', type: 'text', max: 60, ai: true },
  { group: 'basics', path: 'country',    label: 'Country', type: 'text', max: 60, ai: true },
  { group: 'basics', path: 'languages',  label: 'Languages you speak', type: 'text', max: 120, ai: true },
  { group: 'work',   path: 'status',     label: 'Work situation', type: 'select', options: STATUS_OPTIONS, ai: true },
  { group: 'work',   path: 'role',       label: 'Current or last job', type: 'text', max: 80, ai: true },
  { group: 'work',   path: 'targetCareer', label: 'Career you are heading for', type: 'text', max: 80, ai: true },
  { group: 'work',   path: 'qualifications', label: 'Qualifications and certificates', type: 'note', max: 600, ai: true },
  { group: 'work',   path: 'availability', label: 'When could you start work?', type: 'text', max: 80, ai: true },
  { group: 'health', path: 'heightCm',   label: 'Height (cm)', type: 'number', min: 50, max: 260 },
  { group: 'health', path: 'weightKg',   label: 'Weight (kg)', type: 'number', min: 20, max: 400 },
  { group: 'health', path: 'sleepGoal',  label: 'Sleep goal (hours a night)', type: 'number', min: 3, max: 14, ai: true },
  { group: 'health', path: 'wakeTime',   label: 'Usual wake-up time', type: 'time', ai: true },
  { group: 'health', path: 'bedTime',    label: 'Usual bedtime', type: 'time', ai: true },
  { group: 'life',   path: 'about',      label: 'What matters most to me right now', type: 'note', max: 600, ai: true },
  { group: 'life',   path: 'strengths',  label: 'My strengths', type: 'note', max: 600, ai: true },
  { group: 'life',   path: 'struggles',  label: 'What I struggle with', type: 'note', max: 600, ai: true },
];

/* Ideas shown as tap-to-fill chips when adding a detail. */
export const SUGGESTIONS = [
  { group: 'documents', label: 'Passport expiry', type: 'date' },
  { group: 'documents', label: 'Driver\u2019s licence expiry', type: 'date' },
  { group: 'documents', label: 'Medical certificate (ENG1) expiry', type: 'date' },
  { group: 'documents', label: 'STCW basic safety expiry', type: 'date' },
  { group: 'work',      label: 'Certificates I hold', type: 'note' },
  { group: 'work',      label: 'Next certificate to get', type: 'text' },
  { group: 'work',      label: 'CV last updated', type: 'date' },
  { group: 'work',      label: 'Why the superyacht life', type: 'note' },
  { group: 'health',    label: 'Swimming ability', type: 'text' },
  { group: 'health',    label: 'Fitness goal', type: 'note' },
  { group: 'health',    label: 'Allergies or medication', type: 'note' },
  { group: 'money',     label: 'Monthly must-pay costs', type: 'number' },
  { group: 'money',     label: 'Debt I want to clear', type: 'note' },
  { group: 'life',      label: 'What a good day looks like', type: 'note' },
  { group: 'life',      label: 'What motivates me', type: 'note' },
  { group: 'life',      label: 'My biggest distraction', type: 'text' },
  { group: 'life',      label: 'A habit I want to quit', type: 'text' },
  { group: 'people',    label: 'Emergency contact', type: 'text' },
  { group: 'people',    label: 'Mentor or role model', type: 'text' },
  { group: 'people',    label: 'Who keeps me accountable', type: 'text' },
  { group: 'interests', label: 'Hobbies', type: 'text' },
  { group: 'interests', label: 'Music I focus to', type: 'text' },
];

export const groupLabel = (id) => (GROUPS.find((g) => g.id === id) || GROUPS[GROUPS.length - 1]).label;
export const groupDefaultAi = (id) => !!(GROUPS.find((g) => g.id === id) || {}).ai;

const pad = (n) => String(n).padStart(2, '0');

/* Is this "YYYY-MM-DD" a real date? */
export function isRealDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function ageFromBirthday(birthday, today) {
  if (!isRealDate(birthday) || !isRealDate(today)) return null;
  const [by, bm, bd] = birthday.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age >= 0 && age < 130 ? age : null;
}

const dayNumber = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };

/* "in 12 days", "today", "3 days ago" */
export function relativeDate(iso, today) {
  if (!isRealDate(iso) || !isRealDate(today)) return '';
  const diff = dayNumber(iso) - dayNumber(today);
  if (diff === 0) return 'today';
  const n = Math.abs(diff);
  const text = n >= 365 ? `${(n / 365).toFixed(1).replace('.0', '')} years` : n >= 60 ? `${Math.round(n / 30)} months` : `${n} day${n === 1 ? '' : 's'}`;
  return diff > 0 ? `in ${text}` : `${text} ago`;
}

/* Checks what was typed in the "Add a detail" form. */
export function validateDetail(input) {
  const label = String(input.label || '').trim().replace(/\s+/g, ' ');
  const type = DETAIL_TYPES.some((t) => t.id === input.type) ? input.type : 'text';
  const group = GROUPS.some((g) => g.id === input.group) ? input.group : 'other';
  let value = String(input.value ?? '').trim();
  if (!label) return { ok: false, error: 'Give the detail a name, for example "Passport expiry".' };
  if (label.length > 60) return { ok: false, error: 'The name is too long (60 characters at most).' };
  if (!value) return { ok: false, error: 'Fill in the value, or leave this detail out for now.' };
  if (value.length > 600) return { ok: false, error: 'The value is too long (600 characters at most).' };
  if (type === 'date' && !isRealDate(value)) return { ok: false, error: 'Pick a valid date.' };
  if (type === 'number') {
    const n = Number(value.replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(n)) return { ok: false, error: 'That is not a number.' };
    value = String(n);
  }
  return { ok: true, value: { label, type, group, value, ai: !!input.ai } };
}

/* Settings validation helpers (used by core/settings.js) */
export function validDetails(v) {
  return Array.isArray(v) && v.length <= 100 && v.every((d) => d && typeof d.id === 'string' && GROUPS.some((g) => g.id === d.group)
    && typeof d.label === 'string' && d.label.length >= 1 && d.label.length <= 60 && typeof d.value === 'string' && d.value.length <= 600
    && DETAIL_TYPES.some((t) => t.id === d.type) && typeof d.ai === 'boolean');
}

/* The lines of text for AI prompts and the "copy my profile" button.
   mode: 'none' | 'name' | 'selected' ('all' is used only for the copy button). */
export function aboutLines(profile, mode, today) {
  const lines = [];
  if (mode === 'none') return lines;
  const all = mode === 'all';
  if (profile.name) lines.push(`Name: ${profile.name}`);
  if (mode === 'name') return lines;
  if (all && profile.fullName) lines.push(`Full name: ${profile.fullName}`);
  const age = ageFromBirthday(profile.birthday, today);
  if (age !== null) lines.push(`Age: ${age}`);
  if (all && profile.birthday) lines.push(`Date of birth: ${profile.birthday}`);
  for (const f of FIELDS) {
    if (f.special === 'name' || f.path === 'fullName' || f.path === 'birthday') continue;
    if (!all && !f.ai) continue;
    const v = profile[f.path];
    if (v === undefined || v === null || v === '' || v === 0) continue;
    const shown = f.type === 'select' ? (f.options.find((o) => o.value === v) || {}).label : String(v);
    if (shown) lines.push(`${f.label.replace(/\s*\(.*\)$/, '')}: ${shown}${f.path === 'heightCm' ? ' cm' : f.path === 'weightKg' ? ' kg' : ''}`);
  }
  for (const d of profile.details || []) {
    if (all || d.ai) lines.push(`${d.label}: ${d.value}`);
  }
  return lines;
}

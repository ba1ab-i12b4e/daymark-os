/* ==========================================================================
   career-logic.js: the rules of the Career module. Plain functions only:
   no screens and no storage, so they are easy to test.
   ========================================================================== */

import { isRealDate } from '../../core/profile.js';
import { STAGES, stageLabel, SOON_DAYS, isActive, daysUntil, skillState, comingUp, summary } from '../../core/career-insights.js';
export { STAGES, SOON_DAYS, isActive, daysUntil, skillState, comingUp, summary, stageLabel };

export const CONTACT_KINDS = [
  { id: 'agent', label: 'Crew agent' }, { id: 'captain', label: 'Captain' }, { id: 'crew', label: 'Crew member' },
  { id: 'recruiter', label: 'Recruiter' }, { id: 'other', label: 'Other' },
];
export const SKILL_STATUS = [
  { id: 'have', label: 'Have it' }, { id: 'learning', label: 'In progress' }, { id: 'want', label: 'Want to get' },
];
export const DOC_KINDS = [{ id: 'cv', label: 'CV' }, { id: 'cover', label: 'Cover letter' }, { id: 'other', label: 'Other' }];

export const SUGGESTED_SKILLS = [
  'STCW Basic Safety Training', 'ENG1 seafarer medical certificate', 'Seafarer first aid',
  'RYA Powerboat Level 2', 'Proficiency in Security Awareness (PSA)', 'Passport valid for at least 12 months',
];
export const SUGGESTED_QUESTIONS = [
  'Tell me about yourself.', 'Why do you want to work on yachts?', 'What experience do you have on or around boats?',
  'How do you handle long hours and shared cabins?', 'Tell me about a time you worked as part of a team.',
  'How do you take instructions or correction?', 'What are your strengths and weaknesses?', 'Where do you see yourself in five years?',
];

/* ---------- Checking input ---------- */

const str = (v, max, label, { required = false } = {}) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) return { error: `Please add ${label}.` };
  if (s.length > max) return { error: `${label[0].toUpperCase()}${label.slice(1)} must be ${max} characters or fewer.` };
  return { value: s };
};
const date = (v, label) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) return { value: '' };
  return isRealDate(s) ? { value: s } : { error: `The ${label} is not a real date.` };
};

/* Runs a list of checks: [key, result]. Returns { ok, value } or { ok:false, error }. */
function gather(checks, extra = {}) {
  const value = { ...extra };
  for (const [key, r] of checks) {
    if (r.error) return { ok: false, error: r.error };
    value[key] = r.value;
  }
  return { ok: true, value };
}
const oneOf = (v, list, label) => (list.some((x) => x.id === v) ? { value: v } : { error: `Choose a ${label}.` });
const link = (v) => {
  const r = str(v, 300, 'the link');
  if (r.error || !r.value) return r;
  return /^https?:\/\/\S+$/i.test(r.value) ? r : { error: 'The link must start with http:// or https://.' };
};

export function validateApplication(i = {}) {
  const r = gather([
    ['company', str(i.company, 80, 'the company or vessel', { required: true })],
    ['role', str(i.role, 80, 'the role')],
    ['link', link(i.link)],
    ['location', str(i.location, 60, 'the location')],
    ['status', oneOf(i.status, STAGES, 'stage')],
    ['appliedOn', date(i.appliedOn, 'applied date')],
    ['followUp', date(i.followUp, 'follow-up date')],
    ['contactId', str(i.contactId, 80, 'the contact')],
    ['notes', str(i.notes, 1000, 'the notes')],
  ]);
  return r;
}
export function validateContact(i = {}) {
  return gather([
    ['name', str(i.name, 60, 'a name', { required: true })],
    ['kind', oneOf(i.kind, CONTACT_KINDS, 'type')],
    ['org', str(i.org, 80, 'the agency or vessel')],
    ['phone', str(i.phone, 30, 'the phone number')],
    ['email', str(i.email, 100, 'the email address')],
    ['lastContact', date(i.lastContact, 'last contact date')],
    ['followUp', date(i.followUp, 'follow-up date')],
    ['notes', str(i.notes, 1000, 'the notes')],
  ]);
}
export function validateSkill(i = {}) {
  const r = gather([
    ['title', str(i.title, 80, 'a name', { required: true })],
    ['status', oneOf(i.status, SKILL_STATUS, 'status')],
    ['issued', date(i.issued, 'issue date')],
    ['expires', date(i.expires, 'expiry date')],
    ['notes', str(i.notes, 300, 'the notes')],
  ]);
  if (r.ok && r.value.issued && r.value.expires && r.value.expires < r.value.issued) return { ok: false, error: 'The expiry date must be after the issue date.' };
  return r;
}
export function validateDoc(i = {}) {
  return gather([
    ['title', str(i.title, 80, 'a name', { required: true })],
    ['kind', oneOf(i.kind, DOC_KINDS, 'type')],
    ['version', str(i.version, 60, 'the version')],
    ['updatedOn', date(i.updatedOn, 'updated date')],
    ['notes', str(i.notes, 1000, 'the notes')],
  ]);
}
export function validateQuestion(i = {}) {
  return gather([
    ['question', str(i.question, 200, 'the question', { required: true })],
    ['answer', str(i.answer, 1500, 'the answer')],
  ], { practised: !!i.practised });
}

/* ---------- Dates ---------- */
/* Gentle wording: never "overdue" or "late". */
export function whenText(days) {
  if (days === null) return '';
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}


/* ---------- Mock interview prompt (copy and paste into Claude) ---------- */
export function mockInterviewPrompt({ role, company, targetCareer, questions = [] }) {
  const job = [role, company && `at ${company}`].filter(Boolean).join(' ') || targetCareer || 'an entry-level position';
  const lines = [
    `Please act as an interviewer and run a practice interview with me for: ${job}.`,
    targetCareer ? `My longer-term career direction is: ${targetCareer}.` : '',
    'Ask me one question at a time and wait for my answer. After each answer, give me short, honest feedback and one way to improve it. Keep your tone encouraging and practical.',
    questions.length ? `Start from these questions if they fit:\n${questions.slice(0, 8).map((q) => `- ${q}`).join('\n')}` : '',
    'After about eight questions, summarise my strengths and the two things to practise next.',
  ];
  return lines.filter(Boolean).join('\n\n');
}

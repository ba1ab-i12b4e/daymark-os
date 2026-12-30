/* ==========================================================================
   assistant-logic.js: the prompt templates and the rules for saved replies.
   Pure text and checks: no screens, no storage, no network. Nothing leaves your
   device unless you paste a prompt somewhere yourself.
   ========================================================================== */

import { formatZarReal } from '../../core/money.js';

export const TEMPLATES = [
  { id: 'plan', label: 'Plan my day or week', tag: 'plan', needs: [],
    description: 'A realistic plan from your open tasks, habits and goals.',
    options: [{ id: 'scope', label: 'Plan for', choices: [['day', 'Today'], ['week', 'This week']] }] },
  { id: 'review', label: 'Weekly review', tag: 'review', needs: [],
    description: 'What went well, what needs attention, and one next step.',
    options: [] },
  { id: 'money', label: 'Money check-in', tag: 'money', needs: ['finance'],
    description: 'A calm look at this month: income, spending, savings and one small step.',
    options: [], toggles: [{ id: 'amounts', label: 'Include exact amounts (otherwise only percentages)', on: true }] },
  { id: 'career', label: 'Job search and interview help', tag: 'career', needs: ['career'],
    description: 'Next steps for your applications, follow-ups, certificates or interview practice.',
    options: [{ id: 'focus', label: 'Help me with', choices: [['next', 'Next steps for my search'], ['interview', 'Interview practice'], ['followup', 'Follow-up messages']] }],
    toggles: [{ id: 'names', label: 'Include real company and contact names', on: true }] },
];
export const TAGS = [
  { id: 'plan', label: 'Plan' }, { id: 'review', label: 'Review' }, { id: 'money', label: 'Money' }, { id: 'career', label: 'Career' }, { id: 'other', label: 'Other' },
];
export const tagLabel = (id) => TAGS.find((t) => t.id === id)?.label || 'Other';
export const NOTE_BODY_MAX = 20000;

const list = (items, empty) => (items.length ? items.map((i) => `- ${i}`).join('\n') : `- ${empty}`);

/* The shared opening: who I am (as far as I chose to share) and what Daymark is. */
function intro(d) {
  const lines = [`I use Daymark OS, my personal planning app. Today is ${d.dateText}.${d.name ? ` My name is ${d.name}.` : ''}`];
  if (d.about?.length) lines.push('', 'About me:', list(d.about, ''));
  return lines;
}

const ANSWER_STYLE = 'Keep your answer clear and practical, in plain language. Use short lists, and finish with the single most useful next action.';

const pct = (a, b) => (b > 0 ? `${Math.round((a / b) * 100)}%` : 'n/a');

const BUILDERS = {
  money(d, o) {
    const m = d.money; const exact = o.amounts !== false; const R = formatZarReal;
    if (!m) return [...intro(d), '', 'I have not logged any money yet this month. Ask me two or three simple questions to help me start tracking, and suggest a small first step.', ANSWER_STYLE];
    const money = (cents, of) => (exact ? R(cents) : (of > 0 ? `${pct(cents, of)} of my income` : 'an amount I am not sharing'));
    const cats = m.categories.map((c) => `${c.category}: ${money(c.amount, m.income)}${c.budget ? ` (budget ${exact ? R(c.budget) : pct(c.amount, c.budget) + ' used'})` : ''}`);
    const goals = m.goals.map((g) => `${g.title}: ${exact ? `${R(g.saved)}${g.target ? ` of ${R(g.target)}` : ''}` : (g.target ? pct(g.saved, g.target) + ' of the way' : 'saving')}`);
    return [
      ...intro(d), '',
      `My money this month (${m.monthLabel}, South African rand, ZAR):`,
      `- Money in: ${exact ? R(m.income) : (m.income > 0 ? 'some' : 'none so far')}`,
      `- Money out: ${exact ? R(m.spent) : pct(m.spent, m.income) + ' of my income'}`,
      `- Set aside: ${exact ? R(m.saved) : pct(m.saved, m.income) + ' of my income'}`,
      m.prevSpent > 0 ? `- Last month I spent ${exact ? R(m.prevSpent) : (m.spent > m.prevSpent ? 'less than this month' : 'more than this month')}.` : '',
      m.runway !== null ? `- My savings would last about ${m.runway.toFixed(1)} months at my recent spending.` : '', '',
      'Where it went:', list(cats, 'nothing logged yet'), '',
      'My savings goals:', list(goals, 'none set yet'), '',
      'What I need:',
      'Do a calm money check-in with me. Say what looks healthy, where spending crept up, and suggest one or two small, realistic changes. My income can be irregular or zero, so do not assume a salary. No judgement, and keep it practical. This is general budgeting help, not regulated financial advice.',
      ANSWER_STYLE,
    ].filter((x, i, a) => x !== '' || a[i - 1] !== '');
  },

  plan(d, o) {
    const week = o.scope === 'week';
    return [
      ...intro(d), '',
      `Level ${d.level} (${d.rank}).`, '',
      'Open tasks:', list(d.tasks.map((t) => `${t.title}${t.due ? ` (due ${t.due})` : ''}${t.project ? ` [${t.project}]` : ''}`), 'none right now'), '',
      "Today's habits:", list(d.habits.map((h) => `${h.name}: ${h.done ? 'done' : 'not yet'}`), 'none scheduled'), '',
      'Active goals:', list(d.goals.map((g) => `${g.title} (${g.pct}% complete${g.area ? `, ${g.area}` : ''})`), 'none set yet'), '',
      'Active projects:', list(d.projects.map((p) => `${p.title} (${p.pct}% complete${p.deadline ? `, by ${p.deadline}` : ''})`), 'none right now'), '',
      'What I need:',
      week
        ? 'Make me a realistic plan for this week. Give each day a short list (three main things at most), put the most important work early in the week, include my habits, and leave some free space. If something is unclear, ask me one question first.'
        : 'Make me a realistic plan for the rest of today with time blocks. Start with the most important task, include my habits, and keep it achievable. If something is unclear, ask me one question first.',
      ANSWER_STYLE,
    ];
  },

  review(d) {
    return [
      ...intro(d), '',
      `This week: ${d.week.xp} XP earned. Level ${d.level} (${d.rank}), ${d.xp} XP in total.`,
      `Habit check-ins this week: ${d.week.checkins}.`, '',
      `Tasks I finished this week (${d.week.tasksDone.length}):`, list(d.week.tasksDone, 'none recorded'), '',
      'Tasks still open:', list(d.tasks.map((t) => `${t.title}${t.due ? ` (due ${t.due})` : ''}`), 'none'), '',
      'Active goals:', list(d.goals.map((g) => `${g.title} (${g.pct}% complete)`), 'none set yet'), '',
      'Active projects:', list(d.projects.map((p) => `${p.title} (${p.pct}% complete)`), 'none right now'), '',
      'What I need:',
      'Review my week. Tell me what went well, what needs attention (without blame), and what to carry into next week. Suggest at most three priorities for next week. Be honest and encouraging, not harsh. Missed days are information, not failure.',
      ANSWER_STYLE,
    ];
  },

  career(d, o) {
    const c = d.career; const names = o.names !== false;
    const nm = (t, i, kind) => (names ? t : `${kind} ${i + 1}`);
    const apps = c.applications.map((a, i) => `${nm(a.company, i, 'Company')}${a.role ? `, ${a.role}` : ''}: ${a.stage}${a.followUp ? `, follow up ${a.followUp}` : ''}`);
    const certs = c.skills.map((s) => `${s.title}: ${s.status}${s.expires ? `, expires ${s.expires}` : ''}`);
    const contacts = c.contacts.map((x, i) => `${nm(x.name, i, 'Contact')} (${x.kind}${x.org && names ? `, ${x.org}` : ''})${x.followUp ? `, get in touch ${x.followUp}` : ''}`);
    const ask = {
      next: 'Look at where my search stands and tell me the three most useful things to do this week. Point out anything that needs a follow-up and any certificate I should sort out first.',
      interview: 'Run a practice interview with me for the role I am closest to. Ask one question at a time, wait for my answer, then give short honest feedback and one way to improve. After about eight questions, summarise my strengths and what to practise next.',
      followup: 'Write short, polite follow-up messages I can send for the applications and contacts that are waiting on me. Keep each to three or four sentences, and leave room for me to add my own details.',
    }[o.focus] || '';
    return [
      ...intro(d), '',
      d.targetCareer ? `The career I am heading towards: ${d.targetCareer}.` : '',
      d.qualifications ? `My qualifications: ${d.qualifications}.` : '', '',
      'My applications:', list(apps, 'none yet'), '',
      'Certificates and skills:', list(certs, 'none recorded'), '',
      'People I should be in touch with:', list(contacts, 'none recorded'), '',
      'What I need:', ask, ANSWER_STYLE,
    ].filter((x, i, a) => x !== '' || a[i - 1] !== '');
  },
};

/* d = the snapshot from assistant-data.js. Returns the text to copy. */
export function buildPrompt(templateId, d, options = {}) {
  const build = BUILDERS[templateId];
  if (!build) throw new Error('Unknown prompt.');
  return build(d, options).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/* Default title for a saved reply, e.g. "Weekly review, Mon 28 Dec". */
export function defaultNoteTitle(templateId, dateText) {
  const t = TEMPLATES.find((x) => x.id === templateId);
  return `${t ? t.label : 'Reply from Claude'}, ${dateText}`;
}

export function validateNote(i = {}) {
  const title = String(i.title ?? '').trim().replace(/\s+/g, ' ');
  if (!title) return { ok: false, error: 'Give the note a title.' };
  if (title.length > 100) return { ok: false, error: 'Keep the title to 100 characters or fewer.' };
  const body = String(i.body ?? '').trim();
  if (!body) return { ok: false, error: "Paste Claude's reply first." };
  if (body.length > NOTE_BODY_MAX) return { ok: false, error: `That is too long to save (the limit is ${NOTE_BODY_MAX} characters). Save the part you need.` };
  return { ok: true, value: { title, body, tag: TAGS.some((t) => t.id === i.tag) ? i.tag : 'other' } };
}

/* Bullet or numbered lines in a reply that could become tasks. */
export function taskCandidates(body, limit = 12) {
  const out = [];
  for (const raw of String(body).split('\n')) {
    const m = raw.match(/^\s*(?:[-*\u2022]|\d{1,2}[.)])\s+(.{3,})$/);
    if (!m) continue;
    const t = m[1].replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    if (t.length <= 100 && !out.includes(t)) out.push(t);
    if (out.length >= limit) break;
  }
  return out;
}

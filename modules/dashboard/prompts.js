/* ==========================================================================
   prompts.js: builds the text the AI Assistant card copies for you to paste
   into Claude (or any AI). Pure text, no network: nothing leaves your device
   unless you paste it somewhere yourself.
   ========================================================================== */

export const PROMPT_KINDS = [
  { id: 'plan',    label: 'Plan my day' },
  { id: 'review',  label: 'Review progress' },
  { id: 'goal',    label: 'Break down a goal' },
  { id: 'advice',  label: 'Get advice' },
];

const ASK = {
  plan: "Make me a realistic plan for the rest of today. Use time blocks, start with the most important task, include my habits, and keep it achievable. Ask me one question first if something is unclear.",
  review: "Review my progress. Tell me what is going well, what needs attention, and the one thing to do next. Be honest and encouraging, not harsh.",
  advice: "Give me practical advice on what to focus on this week and one small habit change that would help. Keep it short and specific.",
};

function list(items, empty) { return items.length ? items.map((i) => `- ${i}`).join('\n') : `- ${empty}`; }

/* d = { name, dateText, level, rank, xp, tasks:[{title,due}], habits:[{name,done}], goals:[{title,pct,area}] } */
export function buildPrompt(kind, d, question = '') {
  const lines = [
    `I use Daymark OS, my personal planning app. Today is ${d.dateText}.${d.name ? ` My name is ${d.name}.` : ''}`,
    ...(d.about && d.about.length ? ['', 'About me:', list(d.about, '')] : []),
    '',
    `Level ${d.level} (${d.rank}), ${d.xp} XP in total.`,
    '',
    'Open tasks:',
    list(d.tasks.map((t) => `${t.title}${t.due ? ` (due ${t.due})` : ''}`), 'none right now'),
    '',
    "Today's habits:",
    list(d.habits.map((h) => `${h.name}: ${h.done ? 'done' : 'not yet'}`), 'none scheduled'),
    '',
    'Active goals:',
    list(d.goals.map((g) => `${g.title} (${g.pct}% complete${g.area ? `, ${g.area}` : ''})`), 'none set yet'),
    '',
  ];
  if (d.money) lines.push(`This month's money (South African rand): ${d.money.income} in, ${d.money.spent} out. Set aside in total: ${d.money.saved}.`, '');
  let ask;
  if (kind === 'goal') {
    const g = d.goals[0];
    ask = g
      ? `Break my goal "${g.title}" into 5 to 8 small, concrete steps I can start this week. Suggest a first step I can do in 10 minutes.`
      : 'Help me choose one meaningful goal for the next three months and break it into small steps.';
  } else if (kind === 'ask') {
    ask = question.trim() || ASK.advice;
  } else ask = ASK[kind] || ASK.advice;
  lines.push('What I need:', ask);
  return lines.join('\n');
}

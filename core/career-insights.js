/* ==========================================================================
   core/career-insights.js: Career calculations shared by the Career screens and
   the Dashboard (so they always agree). Plain functions, no storage.
   ========================================================================== */

import { isRealDate } from './profile.js';

export const SOON_DAYS = 90;   // a certificate "expires soon" when it ends within this many days

/* The application pipeline, in order. `closed` stages are shown calmly, never as failure. */
export const STAGES = [
  { id: 'wishlist',   label: 'Wishlist' },
  { id: 'applied',    label: 'Applied' },
  { id: 'phone',      label: 'Phone screen' },
  { id: 'interview',  label: 'Interview' },
  { id: 'trial',      label: 'Trial day / sea trial' },
  { id: 'references', label: 'Reference check' },
  { id: 'offer',      label: 'Offer' },
  { id: 'accepted',   label: 'Accepted', done: true },
  { id: 'rejected',   label: 'Not this time', closed: true },
  { id: 'noreply',    label: 'No reply', closed: true },
];
export const stageLabel = (id) => STAGES.find((s) => s.id === id)?.label || id;
export const isActive = (app) => { const s = STAGES.find((x) => x.id === app.status); return !!s && !s.closed && !s.done; };

export function daysUntil(iso, today) {
  if (!isRealDate(iso) || !isRealDate(today)) return null;
  return Math.round((new Date(iso + 'T12:00:00Z') - new Date(today + 'T12:00:00Z')) / 86400000);
}
/* ok | soon | expired | none (only certificates you HAVE can expire) */
export function skillState(skill, today) {
  if (skill.status !== 'have' || !skill.expires) return 'none';
  const d = daysUntil(skill.expires, today);
  if (d === null) return 'none';
  return d < 0 ? 'expired' : d <= SOON_DAYS ? 'soon' : 'ok';
}

/* Everything with a date that needs you soon: follow-ups on active applications and contacts,
   and certificates that expire soon or have expired. Sorted, soonest first. */
export function comingUp(state, today, limit = 50) {
  const items = [];
  for (const a of state.applications) {
    if (a.followUp && isActive(a)) items.push({ kind: 'application', id: a.id, title: `Follow up: ${a.company}`, sub: a.role, date: a.followUp });
  }
  for (const c of state.contacts) {
    if (c.followUp) items.push({ kind: 'contact', id: c.id, title: `Get in touch: ${c.name}`, sub: c.org, date: c.followUp });
  }
  for (const s of state.skills) {
    const st = skillState(s, today);
    if (st === 'soon' || st === 'expired') items.push({ kind: 'skill', id: s.id, title: `${s.title} ${st === 'expired' ? 'has expired' : 'expires'}`, sub: '', date: s.expires, expired: st === 'expired' });
  }
  return items.map((x) => ({ ...x, days: daysUntil(x.date, today) })).filter((x) => x.days !== null)
    .sort((a, b) => a.days - b.days).slice(0, limit);
}

export function summary(state, today) {
  const active = state.applications.filter(isActive);
  const byStage = Object.fromEntries(STAGES.map((s) => [s.id, state.applications.filter((a) => a.status === s.id).length]));
  return {
    total: state.applications.length, active: active.length, byStage,
    interviews: active.filter((a) => ['phone', 'interview', 'trial', 'references', 'offer'].includes(a.status)).length,
    certsHave: state.skills.filter((s) => s.status === 'have').length,
    certsTotal: state.skills.length,
    next: comingUp(state, today, 3),
  };
}


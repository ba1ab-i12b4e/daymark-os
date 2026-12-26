/* ==========================================================================
   habits-data.js: saving and loading habits and ticks.
   The only Habits file that talks to the database (through ctx.db).

   Two stores (created by migration 2):
     habits    { id, name, timeOfDay, schedule, createdAt, status }
     checkins  { id: "<habitId>_<date>", habitId, date, doneAt }
   `status` is always 'active' for now. It is kept so pausing or archiving
   can be added later without changing the data.
   ========================================================================== */

import { uid, todayISO } from '../../core/utils.js';
import { validateHabit, isTickableDate } from './habits-logic.js';

/* Loads everything. Returns { habits: [...], ticks: Map(habitId -> Set(dates)) }. */
export async function loadAll(db) {
  const [habits, checkins] = await Promise.all([db.getAll('habits'), db.getAll('checkins')]);
  habits.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const ticks = new Map(habits.map((h) => [h.id, new Set()]));
  for (const c of checkins) ticks.get(c.habitId)?.add(c.date);   // ticks for deleted habits are ignored
  return { habits: habits.filter((h) => h.status !== 'archived'), ticks };
}

export async function addHabit(db, input) {
  const result = validateHabit(input);
  if (!result.ok) throw new Error(result.error);
  const habit = { id: uid('habit'), ...result.value, createdAt: new Date().toISOString(), status: 'active' };
  await db.put('habits', habit);
  return habit;
}

/* Changes name, time of day and schedule. Keeps id, createdAt and all ticks. */
export async function updateHabit(db, id, input) {
  const result = validateHabit(input);
  if (!result.ok) throw new Error(result.error);
  const existing = await db.get('habits', id);
  if (!existing) throw new Error('That habit no longer exists.');
  const habit = { ...existing, ...result.value };
  await db.put('habits', habit);
  return habit;
}

/* Deletes a habit AND all its ticks. Ticks go first, so if something fails
   halfway the habit is still there and can simply be deleted again. */
export async function deleteHabit(db, id) {
  const checkins = (await db.getAll('checkins')).filter((c) => c.habitId === id);
  for (const c of checkins) await db.remove('checkins', c.id);
  await db.remove('habits', id);
  return checkins.length;
}

/* Ticks or un-ticks one day. Only today and the last 7 days are allowed. */
export async function setCheckin(db, habitId, date, done, today = todayISO()) {
  if (!isTickableDate(date, today)) throw new Error('You can only change today and the last 7 days.');
  const id = `${habitId}_${date}`;
  if (done) await db.put('checkins', { id, habitId, date, doneAt: new Date().toISOString() });
  else await db.remove('checkins', id);
}

/* ==========================================================================
   settings.js: user preferences, saved on this device
   Usage:
     settings.get('appearance.theme')            // read
     await settings.set('appearance.theme','light')   // save; false if invalid
   Listen for changes:  on('settings:changed', ({ path, value }) => { ... })

   Safety:
   - Every saved value is checked. A bad or outdated value is replaced by the
     default instead of breaking the app.
   - Settings this version does not know about are kept, never deleted.
   - If saving is impossible (e.g. private browsing) the app still works for
     this visit and status() explains why.
   ========================================================================== */

import { validTaught } from './voice-teach.js';
import * as db from './db.js';
import { DEFAULT_SETTINGS } from './config.js';
import { emit } from './events.js';
import { validDetails, isRealDate, STATUS_OPTIONS } from './profile.js';

const STORE = 'settings';
const RECORD_KEY = 'user';

/* Allowed values. Anything not listed here only has to match its default's type. */
const RULES = {
  'appearance.style':     (v) => ['glass', 'hud', 'classic'].includes(v),
  'appearance.theme':     (v) => ['dark', 'light'].includes(v),
  'finance.categories':   (v) => Array.isArray(v) && v.length >= 1 && v.length <= 30 && v.every((x) => typeof x === 'string' && x.trim() && x.length <= 30) && new Set(v.map((x) => x.toLowerCase())).size === v.length,
  'finance.goals.y1':     intBetween(0, 10000000000),
  'finance.goals.y3':     intBetween(0, 10000000000),
  'finance.goals.y5':     intBetween(0, 10000000000),
  'finance.goals.y10':    intBetween(0, 10000000000),
  'voice.enabled':        (v) => typeof v === 'boolean',
  'voice.listen':         (v) => ['tap', 'always'].includes(v),
  'voice.speak':          (v) => typeof v === 'boolean',
  'voice.voice':          (v) => typeof v === 'string' && v.length <= 120,
  'voice.rate':           (v) => [0.8, 0.9, 1, 1.1, 1.2].includes(v),
  'voice.taught':         (v) => validTaught(v),
  'layout.dock':          (v) => ['hide', 'show'].includes(v),
  'layout.float':         (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 20 && Object.values(v).every((r) => r && typeof r.on === 'boolean' && r.tiles && typeof r.tiles === 'object' && Object.keys(r.tiles).length <= 60 && Object.values(r.tiles).every((t) => t && ['x', 'y', 'w', 'h'].every((n) => Number.isFinite(t[n]) && t[n] >= -0.001 && t[n] <= 10) && (t.z === undefined || (Number.isInteger(t.z) && t.z >= 0 && t.z < 100000)) && (t.m === undefined || typeof t.m === 'boolean'))),
  'layout.orders':        (v) => v.length <= 300 && v.every((e) => e && typeof e.host === 'string' && Array.isArray(e.keys) && e.keys.every((k) => typeof k === 'string') && (e.tiles === undefined || (e.tiles && typeof e.tiles === 'object' && Object.values(e.tiles).every((t) => t && typeof t === 'object' && (t.s === undefined || (t.s >= 1 && t.s <= 12)) && (t.h === undefined || (t.h >= 40 && t.h <= 3000)) && (t.x === undefined || typeof t.x === 'boolean'))))),
  'progress.financeWeekXp': intBetween(0, 500),
  'profile.name':         (v) => typeof v === 'string' && v.length <= 30,
  'profile.fullName':     text(60), 'profile.pronouns': text(30), 'profile.city': text(60), 'profile.country': text(60), 'profile.languages': text(120),
  'profile.role': text(80), 'profile.targetCareer': text(80), 'profile.availability': text(80),
  'profile.qualifications': text(600), 'profile.about': text(600), 'profile.strengths': text(600), 'profile.struggles': text(600),
  'profile.birthday':     (v) => v === '' || (isRealDate(v) && v >= '1900-01-01' && v <= new Date().toISOString().slice(0, 10)),
  'profile.status':       (v) => STATUS_OPTIONS.some((o) => o.value === v),
  'profile.heightCm':     (v) => v === 0 || (v >= 50 && v <= 260),
  'profile.weightKg':     (v) => v === 0 || (v >= 20 && v <= 400),
  'profile.sleepGoal':    (v) => v === 0 || (v >= 3 && v <= 14),
  'profile.wakeTime':     (v) => v === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
  'profile.bedTime':      (v) => v === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
  'profile.shareWithAi':  (v) => ['none', 'name', 'selected'].includes(v),
  'profile.details':      validDetails,
  'app.startModule':      (v) => typeof v === 'string' && /^[a-z0-9-]{1,30}$/.test(v),
  'modules.order':        (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  'appearance.radius':    (v) => ['sharp', 'normal', 'round'].includes(v),
  'appearance.motion':    (v) => ['full', 'reduced'].includes(v),
  'appearance.effects':   (v) => ['full', 'minimal'].includes(v),
  'appearance.sidebar':   (v) => ['full', 'compact'].includes(v),
  'dashboard.hidden':     (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  'dashboard.order':      (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  'appearance.accent':    (v) => ['blue', 'cyan', 'teal', 'green', 'amber', 'rose', 'purple'].includes(v) || /^#[0-9a-fA-F]{6}$/.test(v),
  'appearance.fontScale': (v) => [0.9, 1, 1.15, 1.3].includes(v),
  'appearance.font':      (v) => ['system', 'serif', 'mono'].includes(v),
  'appearance.cards':     (v) => ['raised', 'flat', 'outline'].includes(v),
  'appearance.density':   (v) => [1, 0.8].includes(v),
  'modules.disabled':     (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  'backup.reminderDays':  (v) => [0, 3, 7, 14, 30].includes(v),
  'sync.deviceName':      (v) => typeof v === 'string' && v.length <= 20,
  'progress.habitXp':        intBetween(0, 500),
  'progress.taskSmallXp':    intBetween(0, 500),
  'progress.taskMediumXp':   intBetween(0, 500),
  'progress.taskBigXp':      intBetween(0, 500),
  'progress.milestoneXp':    intBetween(0, 2000),
  'progress.goalXp':         intBetween(0, 5000),
  'progress.capHabits':      intBetween(10, 5000),
  'progress.capTasks':       intBetween(10, 5000),
  'progress.levelBase':      intBetween(20, 2000),
  'progress.levelStep':      intBetween(0, 500),
  'progress.weeklyLossCap':  intBetween(0, 5000),
};

function intBetween(min, max) { return (v) => Number.isInteger(v) && v >= min && v <= max; }

let data = clone(DEFAULT_SETTINGS);
let saveError = null;        // set when the last load or save failed
let queue = Promise.resolve();   // saves happen one after another, in order

function text(max) { return (v) => typeof v === 'string' && v.length <= max; }
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

function isValid(path, value, fallback) {
  if (value === undefined || value === null) return false;
  if (typeof value !== typeof fallback) return false;
  if (Array.isArray(value) !== Array.isArray(fallback)) return false;
  const rule = RULES[path];
  return rule ? Boolean(rule(value)) : true;
}

/* Combine saved data with defaults, keeping only valid values. */
function sanitise(defaults, stored, prefix = '') {
  const out = {};
  const source = isPlainObject(stored) ? stored : {};
  for (const key of Object.keys(defaults)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(defaults[key])) {
      out[key] = sanitise(defaults[key], source[key], path);
    } else {
      out[key] = isValid(path, source[key], defaults[key]) ? source[key] : clone(defaults[key]);
    }
  }
  for (const key of Object.keys(source)) {          // keep settings from newer versions
    if (!(key in out)) out[key] = source[key];
  }
  return out;
}

/* ---------- Public API ---------- */

export async function load() {
  try {
    const record = await db.get(STORE, RECORD_KEY);
    data = sanitise(DEFAULT_SETTINGS, record && record.value);
    saveError = null;
  } catch (err) {
    console.error('[settings] could not load saved settings, using defaults', err);
    data = clone(DEFAULT_SETTINGS);
    saveError = err;
  }
  emit('settings:loaded');
  return data;
}

export function get(path) {
  return path.split('.').reduce((node, key) => (node == null ? undefined : node[key]), data);
}

export function getAll() { return clone(data); }

export async function set(path, value) {
  const fallback = path.split('.').reduce((node, key) => (node == null ? undefined : node[key]), DEFAULT_SETTINGS);
  if (fallback !== undefined && !isValid(path, value, fallback)) {
    console.warn(`[settings] rejected invalid value for "${path}"`, value);
    return false;
  }
  const keys = path.split('.');
  const last = keys.pop();
  const parent = keys.reduce((node, key) => (node[key] = isPlainObject(node[key]) ? node[key] : {}), data);
  parent[last] = clone(value);
  emit('settings:changed', { path, value });
  await save();
  return true;
}

function save() {
  const snapshot = clone(data);
  queue = queue
    .then(() => db.put(STORE, { key: RECORD_KEY, value: snapshot, savedAt: new Date().toISOString() }))
    .then(() => { saveError = null; })
    .catch((err) => {
      saveError = err;
      console.error('[settings] could not save', err);
      emit('settings:error', err);
    });
  return queue;
}

/* For the Settings screen: can changes be saved? */
export function status() {
  return { saving: saveError === null, error: saveError ? (saveError.message || String(saveError)) : null };
}

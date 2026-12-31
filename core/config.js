/* ==========================================================================
   config.js: the central control panel
   To ADD a module:    create js/modules/<id>/index.js and add one entry below.
   To REMOVE a module: delete its entry below (the folder can stay or go).
   To REORDER:         change the order of the entries below.
   To add a SETTING:   add it to DEFAULT_SETTINGS (and a rule in settings.js if
                       only certain values are allowed). Old saved data keeps working.
   ========================================================================== */

export const APP = {
  name: 'Daymark OS',
  version: '0.20.0',
  defaultRoute: 'dashboard',   // the module shown first, and when a link is unknown
};

/*  id          folder name AND address (#/habits). Letters, digits and hyphens only.
    name        shown in the navigation
    icon        a single character shown beside the name
    description one line explaining the module
    required    true = cannot be switched off (so you can never lock yourself out)  */
export const MODULES = [
  { id: 'dashboard',   name: 'Dashboard',  icon: '◆', required: true,
    description: 'Daily overview and quick actions.' },
  { id: 'claude',      name: 'Assistant',  icon: '✦',
    description: 'Prompt companion: prepares prompts to paste into Claude.' },
  { id: 'career',      name: 'Career',     icon: '◈',
    description: 'Job applications, CV, interview preparation and contacts.' },
  { id: 'finance',     name: 'Finance',    icon: '▣',
    description: 'Savings, income, expenses and budgets in rand (ZAR).' },
  { id: 'projects',    name: 'Projects',   icon: '❖',
    description: 'Projects, tasks, milestones and notes.' },
  { id: 'habits',      name: 'Habits',     icon: '●',
    description: 'Small daily habits, counted by the week.' },
  { id: 'goals',        name: 'Goals',      icon: '◎',
    description: 'Goals, milestones and tasks.' },
  { id: 'progression', name: 'Progress',   icon: '★',
    description: 'XP, levels, ranks, achievements and pledges.' },
  { id: 'settings',    name: 'Settings',   icon: '⚙', required: true,
    description: 'Appearance, modules, backup and preferences.' },
];

/* Settings a brand-new install starts with. Saved on this device only. */
export const DEFAULT_SETTINGS = {
  modules: {
    disabled: [],            // ids of modules the user switched off
    order: [],               // menu order (empty = default)
  },
  appearance: {              // applied in the customisation stage
    style: 'glass',          // 'glass' (frosted, default) | 'hud' (futuristic) | 'classic' (flat panels)
    theme: 'dark',           // 'dark' | 'light'
    accent: 'blue',          // a preset name or a #rrggbb colour
    fontScale: 1,            // 0.9 | 1 | 1.15 | 1.3
    font: 'system',          // 'system' | 'serif' | 'mono'
    cards: 'raised',         // 'raised' | 'flat' | 'outline'
    density: 1,              // 1 comfortable | 0.8 compact
    radius: 'normal',        // corner roundness: 'sharp' | 'normal' | 'round'
    motion: 'full',          // 'full' | 'reduced' (switches animations off)
    effects: 'full',         // 'full' | 'minimal' (no blur or glow: lighter on battery)
    clock24: true,           // 24-hour clock (false = am/pm)
    sidebar: 'full',         // 'full' | 'compact' (icons only, wide screens)
  },
  layout: {                  // saved card order per screen (see ui/layout-editor.js): [{ host, keys }]
    orders: [],
    dock: 'hide',            // hidden cards: 'hide' (gone until called back) | 'show' (small icons in a dock)
    float: {},               // free-form (floating) cards per screen: { dashboard: { on, tiles: { key: { x, y, w, h, z, m } } } } (see ui/float-layout.js)
  },
  voice: {                   // microphone commands (see ui/voice.js)
    enabled: true,           // show the mic button
    listen: 'tap',           // 'tap' (one command per tap) | 'always' (keeps listening; only acts after the word "Daymark")
    speak: true,             // Daymark answers out loud (ui/speak.js)
    voice: '',               // name of the speaking voice ('' = automatic, English UK if there is one)
    rate: 1,                 // speaking speed: 0.8 | 0.9 | 1 | 1.1 | 1.2
    taught: [],              // phrases you taught Daymark: [{ id, phrase, steps }] (see core/voice-teach.js)
  },
  privacy: {                 // hide every rand amount (for when others can see your screen)
    hideAmounts: false,
    hideNames: false,        // hide company, contact and document names on the Career screens
  },
  finance: {                 // Finance: spending categories and long-term goals (budgets are in the database)
    goals: { y1: 10000000, y3: 50000000, y5: 100000000, y10: 0 },   // in cents: R100 000, R500 000, R1 000 000, 10 years still to be decided (0)
    showGoals: true,           // show the long-term goals card on the Finance overview
    categories: ['Food', 'Transport', 'Data and airtime', 'Rent', 'Bills', 'Health', 'Fun', 'Other'],
  },
  profile: {                 // about you (see core/profile.js). Stays on this device; shared with AI prompts only as chosen
    name: '', fullName: '', birthday: '', pronouns: '', city: '', country: '', languages: '',
    status: '', role: '', targetCareer: '', qualifications: '', availability: '',
    heightCm: 0, weightKg: 0, sleepGoal: 0, wakeTime: '', bedTime: '',
    about: '', strengths: '', struggles: '',
    shareWithAi: 'name',     // 'none' | 'name' | 'selected'
    details: [],             // your own details: [{ id, group, label, value, type, ai }]
  },
  app: {
    startModule: 'dashboard', // the screen Daymark opens on
    hideMenu: false,          // the menu (sidebar or tab bar) is tucked away
  },
  dashboard: {               // Dashboard widgets: ids hidden, and the order (empty = default)
    hidden: [],
    order: [],
  },
  progress: {                // XP rules (changed on the Progress > Rules tab)
    habitXp: 10,             // per habit tick
    taskSmallXp: 10,         // per task, by size
    taskMediumXp: 25,
    taskBigXp: 60,
    milestoneXp: 100,
    goalXp: 300,
    financeWeekXp: 20,       // for logging money on 3 or more days in a week
    capHabits: 150,          // most habit XP per day
    capTasks: 200,           // most task XP per day
    levelBase: 100,          // XP to go from level n to n+1 = levelBase + levelStep * n
    levelStep: 40,
    pledgesEnabled: true,    // false = no new pledges, and missed ones cost nothing
    weeklyLossCap: 300,      // most XP pledges can take in one week
  },
  backup: {
    reminderDays: 7,         // remind after this many days without a backup; 0 = never
  },
};

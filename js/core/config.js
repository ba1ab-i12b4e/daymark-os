/* ==========================================================================
   config.js: the central control panel
   To ADD a module:    create js/modules/<id>/index.js and add one entry below.
   To REMOVE a module: delete its entry below (the folder can stay or go).
   To REORDER:         change the order of the entries below.
   ========================================================================== */

export const APP = {
  name: 'Daymark OS',
  version: '0.0.3',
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
    description: 'Daily habits, streaks, challenges and reflections.' },
  { id: 'progression', name: 'Progress',   icon: '★',
    description: 'XP, levels, achievements and quests.' },
  { id: 'settings',    name: 'Settings',   icon: '⚙', required: true,
    description: 'Appearance, modules, backup and preferences.' },
];

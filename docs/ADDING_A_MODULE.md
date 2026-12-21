# Adding, removing or disabling a module

## Add a module
1. Create a folder: `js/modules/<id>/` (for example `js/modules/calendar/`). Use lowercase letters, digits and hyphens.
2. Inside it, create `index.js`:

   ```js
   import { el } from '../../core/utils.js';
   import { pageWrap, pageHeader } from '../../ui/page.js';

   export default {
     render(container, ctx) {
       container.replaceChildren(pageWrap(
         pageHeader('Calendar', 'My events'),
         el('section', { class: 'card' }, el('p', { text: 'Hello' }))));
     },
   };
   ```
3. Add one entry to `MODULES` in `js/core/config.js` (id, name, icon, description).
4. Upload both changes. The module appears in the navigation and at `#/<id>`.

## Remove a module
Delete its entry from `MODULES` in `js/core/config.js`. Nothing else needs to change. The folder may be deleted too.

## Disable a module
Open Settings and switch it off. Modules marked `required: true` in the config (Dashboard and Settings) cannot be switched off.

## Rules
- A module never imports another module. To talk to other modules, use the event bus (`js/core/events.js`).
- A module that crashes is shown as "Failed" and the rest of the app keeps working.

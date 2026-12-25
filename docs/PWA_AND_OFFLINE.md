# PWA and offline

## What happens
1. **First online visit:** the browser downloads the app, and `service-worker.js` saves a copy of every app file on the device. A message says "Daymark is ready to work offline".
2. **Every visit after that:** the app opens from the saved copy, even with no internet. Your data lives separately in IndexedDB, so it is always there.
3. **Updates:** when a new version is uploaded, the app notices (when opened, when brought back to the front, and hourly). It downloads the new files in the background and shows **"A new version of Daymark is ready"**. Press **Update now** and the page reloads on the new version. Choose **Later** to carry on and update next time. Nothing is ever replaced without your choice.
4. **Your data is never touched by an update.** The saved copy holds app files only.

## Installing on an iPad or iPhone
1. Open the site in **Safari** (not Chrome).
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Open Daymark from the new Home Screen icon. It now runs full screen, like an app, and is far less likely to have its data cleared by Safari.

A Home Screen app keeps its own storage on iOS. If you already saved data in the Safari tab, make a backup there (Settings → Download backup) and restore it inside the Home Screen app.

## Installing on a computer or Android
Chrome and Edge show an install icon in the address bar, and Settings → App and offline has an **Install Daymark** button when the browser offers it.

## Testing offline
1. Open the site online and wait for "ready to work offline". Settings → App and offline should say **Ready** with all files saved.
2. Turn on **airplane mode** (or switch off Wi-Fi). Fully close and reopen the app.
3. It should open normally, with an "You are offline" bar at the top. Your data, settings and every screen still work.
4. Turn the connection back on. The bar disappears. (The app tests the real connection every 30 seconds, so it also notices Wi-Fi that is connected but has no internet.)

## Releasing a new version (important)
Every time you change any app file:
1. Raise `version` in `js/core/config.js` **and** `VERSION` in `service-worker.js` to the **same** new number (for example 0.0.8). The browser only notices an update if `service-worker.js` itself changes.
2. If you added or removed a file, update the `PRECACHE` list in `service-worker.js`. A file missing from the list will not work offline.
3. Upload to GitHub and wait about a minute.

Settings → App and offline warns you if the two version numbers differ or any listed file is missing from the saved copy.

## If something looks stuck
- **Old version still showing:** Settings → App and offline → **Check for updates**, then use the banner. On a computer, Ctrl + F5 also works.
- **Offline use says "Not ready":** a file listed in `PRECACHE` is probably missing from the repository. Check the list against your files, upload the missing one and reload.
- **Starting over (last resort):** your data is not affected by clearing the app files. On a computer: browser menu → site settings → clear **cached files** for the site only. Do not clear "site data" unless you have a backup, because that includes your IndexedDB data.

## Technical notes
- Strategy: the whole app is saved as one versioned cache (`daymark-shell-<version>`). Files are served from it first, so every screen always comes from one consistent version. Old versions' caches are deleted when the new version activates.
- Installing is all or nothing: if any listed file cannot be downloaded, the new version is not installed and the old one keeps working.
- All paths are relative, so the app works from any folder, such as `https://name.github.io/daymark-os/`.
- Service workers need `https` (GitHub Pages provides it) or `localhost`.
- On iOS the status bar uses the default style, so it stays readable in both dark and light themes.

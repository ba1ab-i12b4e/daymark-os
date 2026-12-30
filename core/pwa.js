/* ==========================================================================
   pwa.js: installation, offline copy, updates and online/offline status
   Talks to service-worker.js and tells the rest of the app through events:
     pwa:status         anything changed (online/offline, update ready, install state)
     pwa:offline-ready  the offline copy was completed for the first time
   Screens read the current picture with getState().
   ========================================================================== */

import { emit } from './events.js';

const HOUR = 60 * 60 * 1000;

/* Replaceable by tests. */
export const hooks = { reload() { window.location.reload(); } };

const state = {
  supported: false,        // does this browser have service workers at all?
  secure: true,            // service workers need https (or localhost)
  registered: false,
  controlled: false,       // true once the app is running from the saved copy
  updateReady: false,      // a newer version is downloaded and waiting
  installError: null,      // set if the offline copy could not be completed
  online: true,
  canInstall: false,       // the browser offered an install prompt (Chrome, Edge, Android)
};

let registration = null;
let installPrompt = null;
let userRequestedUpdate = false;

const changed = () => emit('pwa:status', getState());

/* ---------- Online / offline status ---------- */

function setOnline(value) {
  if (state.online === value) return;
  state.online = value;
  changed();
}

/* navigator.onLine only knows if there is a network connection, not if the internet works
   (think Wi-Fi with no internet). So we also ask the server for a tiny answer. */
export async function checkConnection() {
  if (navigator.onLine === false) { setOnline(false); return false; }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch(`./?ping=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: controller.signal });
    setOnline(true);
    return true;
  } catch (err) {
    setOnline(false);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function isStandalone() {
  try {
    return Boolean((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone);
  } catch (err) { return false; }
}

export function isIOS() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function getState() {
  return { ...state, standalone: isStandalone() };
}

/* ---------- Start-up ---------- */

export async function init() {
  state.online = navigator.onLine !== false;
  window.addEventListener('online', () => { checkConnection(); });
  window.addEventListener('offline', () => setOnline(false));

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();              // we show our own Install button instead
    installPrompt = event;
    state.canInstall = true;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    state.canInstall = false;
    changed();
  });

  state.supported = 'serviceWorker' in navigator;
  state.secure = window.isSecureContext !== false;
  setInterval(() => { if (document.visibilityState === 'visible') checkConnection(); }, 30000);
  checkConnection();

  if (!state.supported || !state.secure) { changed(); return; }

  try {
    registration = await navigator.serviceWorker.register('service-worker.js', { scope: './', updateViaCache: 'none' });
  } catch (err) {
    console.error('[pwa] service worker could not be registered', err);
    state.installError = 'The offline copy could not be set up on this device.';
    changed();
    return;
  }

  state.registered = true;
  state.controlled = Boolean(navigator.serviceWorker.controller);

  if (registration.waiting && navigator.serviceWorker.controller) state.updateReady = true;

  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        state.updateReady = true;                 // a newer version is waiting for the user
        changed();
      } else if (worker.state === 'redundant' && !registration.active) {
        state.installError = 'The offline copy could not be completed. A file may be missing from the app. Reload to try again.';
        changed();
      }
    });
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (userRequestedUpdate) { hooks.reload(); return; }       // the user pressed Update now
    if (!state.controlled) {                                    // first install finished
      state.controlled = true;
      changed();
      emit('pwa:offline-ready');
    } else {                                                    // another tab updated the app
      state.updateReady = true;
      changed();
    }
  });

  // Look for a newer version now, whenever the app comes back to the front, and hourly.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { checkConnection(); checkForUpdate(); }
  });
  setInterval(checkForUpdate, HOUR);
  checkForUpdate();
  changed();
}

/* ---------- Updates ---------- */

/* Looks for a newer version. Resolves true if one is ready to install. */
export async function checkForUpdate() {
  if (!registration) return false;
  try { await registration.update(); } catch (err) { return state.updateReady; }   // offline: nothing to do
  for (let i = 0; i < 20 && !state.updateReady; i++) {                              // give it a few seconds to download
    if (!registration.installing && !registration.waiting) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return state.updateReady;
}

/* Switch to the waiting version. The page reloads by itself afterwards. */
export function applyUpdate() {
  if (registration && registration.waiting) {
    userRequestedUpdate = true;
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
  } else {
    hooks.reload();
  }
}

/* ---------- Install to home screen / desktop ---------- */

export async function promptInstall() {
  if (!installPrompt) return false;
  installPrompt.prompt();
  const choice = await installPrompt.userChoice;
  installPrompt = null;
  state.canInstall = false;
  changed();
  return choice.outcome === 'accepted';
}

/* ---------- Asking the service worker ---------- */

function askWorker(message) {
  return new Promise((resolve) => {
    const worker = (registration && registration.active) || navigator.serviceWorker.controller;
    if (!worker) { resolve(null); return; }
    const channel = new MessageChannel();
    channel.port1.onmessage = (event) => resolve(event.data);
    worker.postMessage(message, [channel.port2]);
    setTimeout(() => resolve(null), 3000);
  });
}

/* { version, cache, expected, cached, missing: [...] } or null if no worker is running */
export function getWorkerStatus() {
  if (!state.supported || !state.registered) return Promise.resolve(null);
  return askWorker({ type: 'GET_STATUS' });
}

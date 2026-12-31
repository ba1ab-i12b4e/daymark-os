/* ==========================================================================
   ui/speak.js: Daymark talks back, using the browser's own voices.
   Free, works offline, nothing is sent anywhere. Safari only lets a page speak
   after you have tapped something (the microphone tap counts).
   Settings: voice.speak (on/off), voice.voice (voice name, '' = automatic), voice.rate.
   ========================================================================== */

export function createSpeaker({ settings, synth, Utter } = {}) {
  const S = synth || (typeof window !== 'undefined' ? window.speechSynthesis : null);
  const U = Utter || (typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null);
  const supported = !!(S && U);
  let quietUntil = 0;   // the microphone stays deaf until then (an estimate, in case the browser never says it has finished)

  const voices = () => { try { return supported ? S.getVoices() || [] : []; } catch (err) { return []; } };
  const englishVoices = () => voices().filter((v) => /^en\b|^en[-_]/i.test(v.lang || ''));

  function pick() {
    const name = settings.get('voice.voice');
    const all = voices();
    return (name && all.find((v) => v.name === name)) || all.find((v) => /^en[-_]GB/i.test(v.lang || '')) || all.find((v) => /^en/i.test(v.lang || '')) || null;
  }

  function cancel() { try { if (supported) S.cancel(); } catch (err) { /* nothing speaking */ } quietUntil = 0; }

  /* Say something. Cleans it for the ear, stops anything still being said, and never throws. */
  function speak(text) {
    if (!supported || settings.get('voice.speak') === false) return false;
    const clean = String(text || '').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) return false;
    try {
      S.cancel();
      const u = new U(clean);
      const v = pick(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
      u.rate = Number(settings.get('voice.rate')) || 1;
      const rate = u.rate;
      const done = () => { quietUntil = Date.now() + 500; };
      u.onend = done; u.onerror = done;
      quietUntil = Date.now() + 800 + (clean.length * 75) / rate;
      S.speak(u);
      return true;
    } catch (err) { quietUntil = 0; return false; }
  }

  /* True while talking and for a moment after, so the microphone does not hear Daymark itself. */
  const speaking = () => Date.now() < quietUntil;

  return { speak, cancel, speaking, supported, voices, englishVoices };
}

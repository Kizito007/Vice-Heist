/**
 * Plays recorded lines if they exist. Put `<line id>.mp3` in public/voice and add
 * the id to public/voice/manifest.json. Lines without a recording stay text only.
 */
export function createVoice() {
  let ids = new Set();
  let current = null;
  let muted = false;
  fetch('./voice/manifest.json').then((r) => r.json()).then((list) => { ids = new Set(list); }).catch(() => {});
  const stop = () => { current?.pause(); current = null; };
  return {
    stop,
    say(line, lang) {
      stop();
      if (muted || lang !== 'en' || !ids.has(line.id)) return;
      current = new Audio(`./voice/${line.id}.mp3`);
      current.play().catch(() => {});
    },
    toggleMute() { muted = !muted; if (muted) stop(); }
  };
}

// Every sound in Bloomfield is synthesised with WebAudio: no audio files.
export function createAudio() {
  const audio = { ctx: null, muted: false, birds: 0 };
  function ensure() {
    if (!audio.ctx) {
      try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, filterFreq, when = 0) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }
  return {
    get muted() { return audio.muted; },
    toggleMute() { audio.muted = !audio.muted; return audio.muted; },
    unlock() { ensure(); },
    plant() { tone(180, 0.12, 'sine', 0.18, 0, 120); noise(0.08, 0.10, 900); },
    water() { noise(0.45, 0.16, 2400); noise(0.3, 0.10, 1200, 0.08); },
    harvest() { tone(523, 0.12, 'triangle', 0.2); tone(659, 0.12, 'triangle', 0.2, 0.09); tone(784, 0.2, 'triangle', 0.22, 0.18); },
    coin() { tone(988, 0.1, 'sine', 0.16); tone(1319, 0.18, 'sine', 0.16, 0.07); },
    weed() { tone(320, 0.1, 'square', 0.08, 0, 90); noise(0.08, 0.12, 500); },
    pest() { tone(220, 0.16, 'sawtooth', 0.07, 0, 440); },
    error() { tone(140, 0.15, 'square', 0.08); },
    season() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, i * 0.1)); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.12)); },
    click() { tone(600, 0.05, 'sine', 0.1); },
    bird() {
      // A two-note chirp, called on a timer by the main loop.
      const base = 2200 + Math.random() * 1200;
      tone(base, 0.08, 'sine', 0.05);
      tone(base * 1.3, 0.1, 'sine', 0.045, 0.09);
    },
  };
}

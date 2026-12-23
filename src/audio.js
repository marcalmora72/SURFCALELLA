// So generat amb Web Audio: no hi ha cap fitxer.
const sound = (() => {
  let ctx, master, seaGain, seaFilter, windGain, rainGain, noise, muted = false;
  const loop = (type, freq, q) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f).connect(g).connect(master); s.start(0, Math.random() * 2); return [g, f];
  };
  const tone = (f0, f1, dur, type = 'sine', vol = 0.2, delay = 0) => {
    if (!ctx) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  };
  const splash = (dur, freq, vol) => {
    if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.18, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur);
  };
  return {
    start() {
      if (ctx) { ctx.resume(); return; }
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
        [seaGain, seaFilter] = loop('lowpass', 500, 0.4); [windGain] = loop('bandpass', 900, 0.8); [rainGain] = loop('highpass', 2600, 0.3);
      } catch { ctx = null; }
    },
    update(active, speed, air, rain, crest) {
      if (!ctx) return; const t = ctx.currentTime, on = active ? 1 : 0.35;
      seaGain.gain.setTargetAtTime(on * (air ? 0.05 : 0.12 + crest * 0.1), t, 0.12); seaFilter.frequency.setTargetAtTime(300 + speed * 22, t, 0.2);
      windGain.gain.setTargetAtTime(on * (air ? 0.17 : 0.03), t, 0.15); rainGain.gain.setTargetAtTime(on * rain * 0.05, t, 0.4);
    },
    mute(v) { muted = v; if (ctx) master.gain.setTargetAtTime(v ? 0 : 0.7, ctx.currentTime, 0.03); },
    jump() { tone(210, 520, 0.2, 'triangle', 0.16); splash(0.25, 2600, 0.16); },
    land(p) { splash(0.45, 1500 + p * 900, 0.32); tone(150, 60, 0.18, 'sine', 0.2); },
    shell(n) { const f = 780 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(n, 5)] / 12); tone(f, f * 1.01, 0.13, 'triangle', 0.13); tone(f * 1.5, f * 1.5, 0.18, 'sine', 0.08, 0.05); },
    trick() { [523, 659, 880].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.1, i * 0.055)); },
    bank() { [392, 523, 659, 784].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.1, i * 0.07)); },
    crash() { splash(0.8, 1200, 0.6); tone(170, 42, 0.45, 'sawtooth', 0.16); },
    heart() { tone(440, 880, 0.3, 'sine', 0.18); },
    boost() { splash(0.6, 4200, 0.2); tone(120, 420, 0.4, 'sawtooth', 0.05); },
    zone() { [294, 440, 587].forEach((f, i) => tone(f, f, 0.8, 'sine', 0.09, i * 0.12)); },
    thunder() { splash(2.2, 340, 0.7); }
  };
})();

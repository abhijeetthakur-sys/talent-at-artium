/* =====================================================================
   Sound: a tanpura-like drone, synthesised (no audio files). Off until the
   visitor turns it on. Four strings in the usual cycle, Pa Sa Sa Sa(low),
   each with a bright buzzing attack (the jawari) that mellows as it rings.
   ===================================================================== */
export function createSound({ onPluck } = {}) {
  let ctx = null, master, verb, dry, on = false, timer = 0, next = 0, step = 0; // next: start of the current cycle
  const SA = 146.83; // D3
  const CYCLE = [
    { f: SA * 0.75, at: 0.0, g: 0.85 },   // Pa (lower)
    { f: SA,        at: 1.15, g: 0.7 },   // Sa
    { f: SA,        at: 1.75, g: 0.65 },  // Sa
    { f: SA * 0.5,  at: 2.4, g: 1.0 }     // Sa (low)
  ];
  const LEN = 3.9;
  let wave;

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    dry = ctx.createGain(); dry.gain.value = 0.55; dry.connect(master);
    verb = ctx.createConvolver(); verb.buffer = impulse(4.2);
    const wet = ctx.createGain(); wet.gain.value = 0.5; verb.connect(wet).connect(master);
    // a bowed-string-like spectrum: many harmonics, gently falling, a few lifted (the buzz)
    const n = 40, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = (1 / Math.pow(i, 0.85)) * (i % 7 === 0 ? 0.4 : 1) * (i > 8 && i < 18 ? 1.35 : 1);
    wave = ctx.createPeriodicWave(re, im);
  }
  function impulse(sec) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return b;
  }
  function pluck(f, t, gain, dur = 4.6, bright = 1) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16 * gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(3800 * bright, t); lp.frequency.exponentialRampToValueAtTime(700, t + dur * 0.8);
    // the jawari: a resonance that sweeps down through the overtones
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
    bp.frequency.setValueAtTime(f * 14, t); bp.frequency.exponentialRampToValueAtTime(f * 3, t + dur * 0.7);
    const bg = ctx.createGain(); bg.gain.value = 0.9;
    [0, 2.5, -2.2].forEach((cents, i) => {
      const o = ctx.createOscillator();
      o.setPeriodicWave(wave);
      o.frequency.value = f; o.detune.value = cents;
      const og = ctx.createGain(); og.gain.value = i ? 0.35 : 0.6;
      o.connect(og); og.connect(lp); og.connect(bp);
      o.start(t); o.stop(t + dur + 0.1);
    });
    bp.connect(bg).connect(g); lp.connect(g);
    g.connect(dry); g.connect(verb);
  }
  function schedule() {
    const ahead = ctx.currentTime + 0.6;
    for (;;) {
      const s = CYCLE[step];
      const t = next + s.at;
      if (t > ahead) break;
      if (t > ctx.currentTime - 0.05) {
        pluck(s.f, t, s.g);
        const g = s.g;
        setTimeout(() => on && onPluck && onPluck(g), Math.max(0, (t - ctx.currentTime) * 1000));
      }
      step++;
      if (step === CYCLE.length) { step = 0; next += LEN; }
    }
  }

  return {
    get on() { return on; },
    async enable() {
      if (!ctx) init();
      if (ctx.state !== 'running') await ctx.resume();
      on = true;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.6);
      next = ctx.currentTime + 0.15; step = 0;
      clearInterval(timer); timer = setInterval(schedule, 200); schedule();
    },
    disable() {
      if (!ctx) return;
      on = false;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      clearInterval(timer);
    },
    /* a soft high note when an avenue is touched: Sa, Pa, Sa' */
    touch(k) {
      if (!on) return;
      const f = [SA * 2, SA * 3, SA * 4][k] || SA * 2;
      pluck(f, ctx.currentTime + 0.01, 0.4, 2.6, 0.6);
    }
  };
}

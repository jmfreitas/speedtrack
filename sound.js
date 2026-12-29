// Synthesised engine sound. No recording is used: the tables hold the relative strength of
// each engine order (0.5, 1, 1.5 ... 24 times crank speed) for a four-cylinder race engine.
const ENGINE_ORDERS = {
  low: [.03,.028,.031,1,.16,.127,.121,.419,.04,.036,.156,.407,.181,.159,.144,.393,.133,.094,.077,.128,.051,.087,.056,.106,.048,.053,.071,.04,.061,.043,.055,.045,.019,.059,.042,.03,.041,.046,.046,.037,.017,.016,.021,.046,.032,.06,.047,.062],
  high: [.03,.029,.118,1,.123,.025,.029,.631,.097,.08,.104,.233,.049,.021,.022,.141,.081,.097,.076,.087,.02,.018,.047,.104,.045,.03,.035,.05,.046,.024,.013,.035,.028,.021,.029,.036,.037,.012,.03,.041,.012,.026,.035,.027,.019,.013,.013,.016],
  off: [.031,.031,.098,1,.076,.08,.052,.359,.079,.027,.098,.291,.084,.072,.021,.163,.04,.066,.02,.136,.033,.049,.018,.131,.051,.061,.033,.086,.03,.034,.027,.062,.023,.039,.018,.042,.017,.022,.011,.025,.011,.028,.025,.047,.024,.017,.012,.053]
};

// onBang(level, delay) is called for every backfire, so the flames match the sound
function createEngineSound(ctx, onBang = () => {}) {
  const node = (type, props = {}) => {
    const n = ctx['create' + type]();
    for (const k in props) n[k] instanceof AudioParam ? n[k].value = props[k] : n[k] = props[k];
    return n;
  };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  const set = (param, value, t, tau = .025) => param.setTargetAtTime(value, t, tau);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // output: saturation for body, then a compressor to keep it loud without clipping
  const master = node('Gain', { gain: 0 });
  const comp = node('DynamicsCompressor', { threshold: -16, knee: 10, ratio: 4, attack: .004, release: .12 });
  const duck = node('Gain', { gain: 1 });               // engine steps back for a moment under each bang
  const limiter = node('DynamicsCompressor', { threshold: -2.5, knee: 0, ratio: 20, attack: .001, release: .06 });
  const out = node('Gain', { gain: .84 });
  chain(master, comp, node('Gain', { gain: .72 }), duck, limiter, out, ctx.destination);
  const curve = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(1.9 * x + .12) - Math.tanh(.12); }
  const drive = node('WaveShaper', { curve, oversample: '2x' });
  const body = node('BiquadFilter', { type: 'peaking', frequency: 290, Q: .8, gain: 4 });
  const tone = node('BiquadFilter', { type: 'lowpass', frequency: 3000, Q: .5 });
  const cut = node('Gain', { gain: 1 });               // ignition cut during gear changes
  chain(drive, node('BiquadFilter', { type: 'highpass', frequency: 45 }), body, tone, cut, master);

  // tone: one oscillator per load condition, cross-faded
  const layers = {};
  for (const k in ENGINE_ORDERS) {
    const a = ENGINE_ORDERS[k], re = new Float32Array(a.length + 1), im = new Float32Array(a.length + 1);
    a.forEach((v, i) => { const p = i * i * .11 + (i % 4 == 3 ? 0 : i * 1.7); re[i + 1] = v * Math.cos(p); im[i + 1] = v * Math.sin(p); });
    const o = node('Oscillator'), g = node('Gain', { gain: 0 });
    o.setPeriodicWave(ctx.createPeriodicWave(re, im, { disableNormalization: true }));
    chain(o, g, drive); o.start(); layers[k] = { o, g };
  }
  // slightly uneven combustion
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const src = node('BufferSource', { buffer: noise, loop: true }); src.start();
  const wobble = node('Gain', { gain: 60 });
  chain(src, node('BiquadFilter', { type: 'lowpass', frequency: 14 }), wobble);
  for (const k in layers) wobble.connect(layers[k].o.detune);

  // intake and exhaust noise, pulsing with each combustion
  const fire = node('Oscillator', { type: 'sine' }), pulse = node('Gain', { gain: .55 });
  const breath = node('Gain', { gain: 1 }); fire.start(); chain(fire, pulse, breath.gain);
  const band = (freq, Q, into) => { const g = node('Gain', { gain: 0 }); chain(src, node('BiquadFilter', { type: 'bandpass', frequency: freq, Q }), g, into); return g; };
  const rumble = band(120, .9, breath), roar = band(330, .7, breath), growl = band(820, .8, breath), rasp = band(1900, .7, breath), hiss = band(4300, .6, breath);
  breath.connect(cut);
  const wind = band(600, .4, master), tyre = band(950, 2.2, master), gravel = band(240, .8, master);

  const burst = (t, level, freq, length) => {
    const s = node('BufferSource', { buffer: noise }), g = node('Gain', { gain: 0 });
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.001, t + length);
    chain(s, node('BiquadFilter', { type: 'lowpass', frequency: freq, Q: 1.5 }), g, master);
    s.start(t, Math.random() * 2.5, length + .02);
  };
  // turbo: whistle that follows boost, plus air rushing through the compressor
  const whistle = node('Oscillator', { type: 'sine' }), whistle2 = node('Oscillator', { type: 'sine' });
  const spool = node('Gain', { gain: 0 }), air = node('Gain', { gain: 0 }), airBand = node('BiquadFilter', { type: 'bandpass', frequency: 3000, Q: 5 });
  whistle.start(); whistle2.start(); chain(whistle, spool, master); chain(whistle2, node('Gain', { gain: .4 }), spool); chain(src, airBand, air, master);

  // dump valve: a falling rush of air that flutters as the pressure drops
  const dumpValve = (t, power) => {
    const len = .28 + .3 * power, n = node('BufferSource', { buffer: noise }), f = node('BiquadFilter', { type: 'bandpass', Q: 1.6 });
    const g = node('Gain', { gain: 0 }), fl = node('Gain', { gain: 1 }), lfo = node('Oscillator', { type: 'sine' }), depth = node('Gain', { gain: .42 });
    f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(1300, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.95 * power, t + .018); g.gain.exponentialRampToValueAtTime(.001, t + len);
    lfo.frequency.setValueAtTime(34, t); lfo.frequency.linearRampToValueAtTime(19, t + len);
    chain(lfo, depth, fl.gain); chain(n, f, fl, g, master);
    n.start(t, Math.random() * 2, len + .02); lfo.start(t); lfo.stop(t + len + .02);
  };
  // backfire: sharp crack, mid-range blast, deep thump and an echo off the mountain.
  // It has its own saturated path, so the engine's compressor cannot flatten it.
  const hard = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) hard[i] = Math.tanh(3.2 * (i / 512 - 1));
  const blast = node('WaveShaper', { curve: hard, oversample: '2x' }), blastOut = node('Gain', { gain: 1.05 });
  chain(blast, blastOut, limiter);
  const echo = node('Delay', { delayTime: .19 }), back = node('Gain', { gain: .3 });
  chain(blastOut, node('BiquadFilter', { type: 'lowpass', frequency: 850 }), node('Gain', { gain: .26 }), echo, limiter);
  chain(echo, back, echo);
  const puff = (t, level, type, freq, Q, length) => {
    const n = node('BufferSource', { buffer: noise }), g = node('Gain', { gain: 0 });
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(level, t + .0015); g.gain.exponentialRampToValueAtTime(.001, t + length);
    chain(n, node('BiquadFilter', { type, frequency: freq, Q }), g, blast);
    n.start(t, Math.random() * 2.5, length + .02);
  };
  const bang = (t, level) => {
    onBang(level, Math.max(0, t - ctx.currentTime));
    const size = .8 + Math.random() * .45;                                   // every one a little different
    puff(t, .9 * level, 'highpass', 1700, .7, .022);                         // crack
    puff(t, 2.6 * level, 'bandpass', 620 / size, .8, .10 * size);            // blast
    puff(t + .004, 1.5 * level, 'lowpass', 240, .9, .17 * size);             // body
    const o = node('Oscillator', { type: 'sine' }), g = node('Gain', { gain: 0 });
    o.frequency.setValueAtTime(190 / size, t); o.frequency.exponentialRampToValueAtTime(48, t + .11);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1.3 * level, t + .003); g.gain.exponentialRampToValueAtTime(.001, t + .2 * size);
    chain(o, g, blast); o.start(t); o.stop(t + .22 * size);                  // thump
    duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(1 - .5 * Math.min(1, level), t, .003); duck.gain.setTargetAtTime(1, t + .07, .05);
  };

  let last = null, boost = 0, dumped = -9, heat = 0, overrun = 0, nextBang = 0;
  const stats = { dumps: 0, bangs: 0 };

  // s: { on, mute, rpm, thr, v, slip, off, gear }, thr and slip from 0 to 1
  const update = (s, t = ctx.currentTime) => {
    const f = s.rpm / 120, hi = clamp((s.rpm - 6500) / 3000, 0, 1), th = s.thr, r = clamp(s.rpm / 10500, .4, 1.1);
    for (const k in layers) set(layers[k].o.frequency, f, t, .012);
    set(fire.frequency, s.rpm / 30, t, .012);
    set(layers.low.g.gain, .33 * th * (1 - hi), t, .04); set(layers.high.g.gain, .37 * th * hi, t, .04);
    set(layers.off.g.gain, .28 * (1 - th) * (.6 + .4 * r), t, .04);
    set(tone.frequency, 1500 + 2600 * th + 1500 * r, t, .04); set(body.gain, 3 + 3 * th, t);
    const load = (.45 + .55 * th) * r * r;
    set(roar.gain, .50 * load, t); set(growl.gain, .88 * load, t); set(rasp.gain, .85 * load, t); set(hiss.gain, .26 * load, t); set(rumble.gain, 1.5 * load, t);
    set(wind.gain, .00003 * s.v * s.v, t, .1); set(tyre.gain, .55 * s.slip * s.slip, t, .05); set(gravel.gain, s.off ? .5 * Math.min(1, s.v / 20) : 0, t, .05);
    set(master.gain, s.on ? .85 : 0, t, .05); set(out.gain, s.mute ? 0 : .84, t, .02);
    const dt = last ? clamp(t - last.t, .001, .1) : .016;

    // boost builds with load and revs, and drops quickly off throttle
    const goal = th * clamp((s.rpm - 4800) / 3800, 0, 1);
    const before = boost; boost += (goal - boost) * (1 - Math.exp(-dt / (goal > boost ? .55 : .16)));
    set(whistle.frequency, 2300 + 4300 * boost, t, .05); set(whistle2.frequency, (2300 + 4300 * boost) * 1.503, t, .05); set(airBand.frequency, 2300 + 4300 * boost, t, .05);
    set(spool.gain, .034 * boost * boost, t, .05); set(air.gain, .42 * boost * boost, t, .05);

    if (s.on && last) {
      const shiftUp = s.gear > last.gear, shiftDown = s.gear < last.gear, lift = last.thr > .45 && th <= .45;
      if (shiftUp) { // a brief dip, not a gap
        cut.gain.cancelScheduledValues(t); cut.gain.setTargetAtTime(.74, t, .012); cut.gain.setTargetAtTime(1, t + .05, .035);
        burst(t + .02, .22, 800, .08);
        if (before > .85 && t - dumped > 1.2) { dumpValve(t + .01, .28); dumped = t; }
      }
      // lifting off with the turbo spooled opens the dump valve
      if (lift && before > .5 && t - dumped > .5) { dumpValve(t, clamp(before, .5, 1)); dumped = t; stats.dumps++; }
      // unburnt fuel only pops in a hot exhaust: hard running first, then a lift at high revs
      heat = clamp(heat + (th > .8 && s.rpm > 7500 ? dt / 1.6 : -dt / 3.5), 0, 1);
      if (lift && heat > .45 && s.rpm > 7800) { overrun = t + .35 + .9 * heat; nextBang = t + .1 + Math.random() * .12; }
      if (th > .3 || s.rpm < 5600) overrun = 0;
      if (t < overrun && t >= nextBang) { bang(t, (.45 + .55 * Math.random()) * (.7 + .3 * heat)); stats.bangs++; nextBang = t + (Math.random() < .35 ? .045 : .09 + Math.random() * .22); }
      if (shiftDown) { if (s.rpm > 7000 && heat > .2 && th < .3) { // the big one, often doubled
        bang(t + .02, .8 + .2 * heat); stats.bangs++;
        if (Math.random() < .5) bang(t + .085 + Math.random() * .03, .6);
        nextBang = Math.max(nextBang, t + .22);
      } else burst(t, .2, 650, .08); }
    }
    last = { t, gear: s.gear, thr: th };
  };
  update.stats = stats;
  return update;
}

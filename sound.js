// Backfire character. weight: low-end punch; crack: sharpness of the attack; tail: how long each one
// roars, in seconds; beat: average time between them; top: highest frequency in Hz; volume.
const BACKFIRE = { weight: .9, crack: 1.5, tail: .022, beat: .08, top: 4600, volume: .68 };

// Synthesised engine sound. No recording is used: the tables hold the relative strength of
// each engine order (0.5, 1, 1.5 ... 24 times crank speed) for a four-cylinder race engine.
const ENGINE_ORDERS = {
  low: [.03,.028,.031,1,.16,.127,.121,.419,.04,.036,.156,.407,.181,.159,.144,.393,.133,.094,.077,.128,.051,.087,.056,.106,.048,.053,.071,.04,.061,.043,.055,.045,.019,.059,.042,.03,.041,.046,.046,.037,.017,.016,.021,.046,.032,.06,.047,.062],
  high: [.03,.029,.118,1,.123,.025,.029,.631,.097,.08,.104,.233,.049,.021,.022,.141,.081,.097,.076,.087,.02,.018,.047,.104,.045,.03,.035,.05,.046,.024,.013,.035,.028,.021,.029,.036,.037,.012,.03,.041,.012,.026,.035,.027,.019,.013,.013,.016],
  off: [.031,.031,.098,1,.076,.08,.052,.359,.079,.027,.098,.291,.084,.072,.021,.163,.04,.066,.02,.136,.033,.049,.018,.131,.051,.061,.033,.086,.03,.034,.027,.062,.023,.039,.018,.042,.017,.022,.011,.025,.011,.028,.025,.047,.024,.017,.012,.053]
};

// onBang(level, delay) is called for every backfire, so the flames match the sound
// voice: optional { turbo, orders, strokes, backfire } for engines other than the default
function createEngineSound(ctx, onBang = () => {}, voice = {}) {
  const orders = voice.orders || ENGINE_ORDERS, TURBO = voice.turbo === false ? 0 : 1, FIRE = voice.strokes == 2 ? 60 : 30, BANGS = voice.backfire !== false;
  const power = a => Math.sqrt(a.reduce((t, x) => t + x * x, 0));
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
    const limiter = node('DynamicsCompressor', { threshold: -2.5, knee: 0, ratio: 20, attack: .001, release: .06 });
  const out = node('Gain', { gain: .84 });
  chain(master, comp, node('Gain', { gain: .72 }), limiter, out, ctx.destination);
  const curve = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(1.9 * x + .12) - Math.tanh(.12); }
  const drive = node('WaveShaper', { curve, oversample: '2x' });
  const body = node('BiquadFilter', { type: 'peaking', frequency: 290, Q: .8, gain: 4 });
  const tone = node('BiquadFilter', { type: 'lowpass', frequency: 3000, Q: .5 });
  const cut = node('Gain', { gain: 1 });               // ignition cut during gear changes
  chain(drive, node('BiquadFilter', { type: 'highpass', frequency: 45 }), body, tone, cut, master);

  // tone: one oscillator per load condition, cross-faded
  const layers = {};
  for (const k in orders) {
    const same = power(ENGINE_ORDERS[k]) / power(orders[k]), a = orders[k].map(x => x * same), re = new Float32Array(a.length + 1), im = new Float32Array(a.length + 1);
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
  // Backfires: small explosions, with no musical note in them. Each is an abrupt pressure wave (a jump,
  // then a dip below zero), a crack, and a short roar of low noise broken up by a few smaller blasts.
  const sr = ctx.sampleRate;
  const makePop = size => {
    const n = Math.ceil(.2 * sr), b = ctx.createBuffer(1, n, sr), y = b.getChannelData(0), R = Math.random;
    const wave = (at, amp, len) => { for (let k = Math.floor(at * sr), k0 = k; k < n && k - k0 < len * 9 * sr; k++) { const u = (k - k0) / sr; y[k] += amp * (1 - u / len) * Math.exp(-1.1 * u / len); } };
    wave(0, 1.5 * BACKFIRE.weight, .0032 * size); wave(.0011 + .001 * R(), -.7 * BACKFIRE.weight, .0021 * size);
    for (let i = 0, m = 3 + Math.floor(R() * 4); i < m; i++) wave(.004 + .03 * R() * size, (R() < .5 ? -1 : 1) * (.25 + .5 * R()), (.0007 + .0016 * R()) * size);
    const c1 = 1 - Math.exp(-6.283 * 1500 / size / sr), c2 = 1 - Math.exp(-6.283 * 2600 / sr), ch = 1 - Math.exp(-6.283 * 110 / sr), tail = BACKFIRE.tail * size;
    let a = 0, a2 = 0, c = 0, h = 0, rough = 1, aim = 1;
    for (let k = 0; k < n; k++) {
      const u = k / sr, w = R() * 2 - 1;
      if (k % 90 == 0) aim = .35 + 1.3 * R() * R() + .3 * R(); rough += (aim - rough) * .03;      // uneven, tearing roar
      a += (w - a) * c1; a2 += (a - a2) * c1; c += (w - c) * c2;
      y[k] += 2.6 * a2 * rough * (.75 * Math.exp(-u / (tail * .45)) + .25 * Math.exp(-u / (tail * 1.5))) + .95 * BACKFIRE.crack * c * Math.exp(-u / .0026);
      h += (y[k] - h) * ch; y[k] -= h;                                                          // no rumble below 110 Hz
    }
    let pk = 0; for (let k = 0; k < n; k++) { y[k] = Math.tanh(1.7 * y[k]); pk = Math.max(pk, Math.abs(y[k])); }
    for (let k = 0; k < n; k++) y[k] *= Math.min(1, (n - k) / (.04 * sr)) / pk;
    return b;
  };
  const POPS = Array.from({ length: 12 }, (_, i) => makePop(.75 + i * .055));
  const soft = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) soft[i] = Math.tanh(2 * (i / 512 - 1)) / Math.tanh(2);
  const blast = node('WaveShaper', { curve: soft, oversample: '2x' }), gate = node('Gain', { gain: 1 }), blastOut = node('Gain', { gain: BACKFIRE.volume });
  chain(blast, node('BiquadFilter', { type: 'lowpass', frequency: BACKFIRE.top, Q: .5 }), gate, blastOut, limiter);
  // a touch of open-air reverberation, short enough to keep the pops apart
  const ir = ctx.createBuffer(1, Math.floor(.45 * sr), sr), id = ir.getChannelData(0);
  for (let k = 0, lp = 0; k < id.length; k++) { const u = k / sr; lp += ((Math.random() * 2 - 1) - lp) * .16; id[k] = u < .02 ? 0 : lp * Math.exp(-u / .09); }
  const space = node('Convolver', { buffer: ir }); chain(blastOut, space, node('Gain', { gain: .16 }), limiter);

  const pop = (t, level) => {
    const n = node('BufferSource', { buffer: POPS[Math.floor(Math.random() * POPS.length)], playbackRate: .9 + Math.random() * .22 });
    chain(n, node('Gain', { gain: level }), blast); n.start(t); onBang(level, Math.max(0, t - ctx.currentTime));
  };
  // one "tra-ta-ta": returns how long it lasts. Gaps and strengths are uneven on purpose; a steady,
  // fading beat sounds like a bouncing ball.
  const bang = (t, level, kind = 'roll') => {
    const count = kind == 'shift' ? 2 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 4);
    let u = t; if (kind == 'shift') pop(u, level * 1.1); else { pop(u, level * .55); u += .018 + Math.random() * .014; pop(u, level); }
    for (let i = 1; i < count; i++) {
      u += BACKFIRE.beat * (.45 + 1.15 * Math.random() * (Math.random() < .25 ? 1.5 : 1));
      pop(u, level * (.45 + .6 * Math.random()));
      if (Math.random() < .3) { u += .014 + Math.random() * .016; pop(u, level * (.5 + .5 * Math.random())); } // doubled
    }
    return u - t + .05;
  };

  let last = null, boost = 0, dumped = -9, heat = 0, overrun = 0, nextBang = 0;
  const stats = { dumps: 0, bangs: 0 };

  // s: { on, mute, k (10900 / rev limit), rpm, thr, v, slip, off, gear }, thr and slip from 0 to 1
  const update = (s, t = ctx.currentTime) => {
    const rev = s.rpm * (s.k || 1); // revs relative to this engine's limit
    const f = s.rpm / 120, hi = clamp((rev - 6500) / 3000, 0, 1), th = s.thr, r = clamp(rev / 10500, .4, 1.1);
    for (const k in layers) set(layers[k].o.frequency, f, t, .012);
    set(fire.frequency, s.rpm / FIRE, t, .012);
    set(layers.low.g.gain, .33 * th * (1 - hi), t, .04); set(layers.high.g.gain, .37 * th * hi, t, .04);
    set(layers.off.g.gain, .28 * (1 - th) * (.6 + .4 * r), t, .04);
    set(tone.frequency, 1500 + 2600 * th + 1500 * r, t, .04); set(body.gain, 3 + 3 * th, t);
    const load = (.45 + .55 * th) * r * r;
    set(roar.gain, .50 * load, t); set(growl.gain, .88 * load, t); set(rasp.gain, .85 * load, t); set(hiss.gain, .26 * load, t); set(rumble.gain, 1.5 * load, t);
    set(wind.gain, .00003 * s.v * s.v, t, .1); set(tyre.gain, .55 * s.slip * s.slip, t, .05); set(gravel.gain, s.off ? .5 * Math.min(1, s.v / 20) : 0, t, .05);
    set(master.gain, s.on ? .85 : 0, t, .05); set(out.gain, s.mute ? 0 : .84, t, .02);
    const dt = last ? clamp(t - last.t, .001, .1) : .016;

    // boost builds with load and revs, and drops quickly off throttle
    const goal = TURBO * th * clamp((rev - 4800) / 3800, 0, 1);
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
      heat = clamp(heat + (th > .8 && rev > 7500 ? dt / 1.6 : -dt / 3.5), 0, 1);
      if (lift && heat > .45 && rev > 7800) { overrun = t + .5 + 1.5 * heat; nextBang = t + .05 + Math.random() * .08; }
      if (th > .3 || rev < 5600 || !BANGS) overrun = 0;
      if (t < overrun && t >= nextBang) { // groups with a breath between them, fading as the exhaust cools
        const len = bang(t + .01, (.62 + .3 * Math.random()) * (.65 + .35 * heat) * (TURBO ? 1 : .8)); stats.bangs++;
        nextBang = t + len + .16 + Math.random() * .34;
      }
      set(gate.gain, th > .35 ? 0 : 1, t, .02); // back on the throttle: the rest of the group is cut
      if (shiftDown) { if (BANGS && rev > 7000 && heat > .2 && th < .3) { // the big one
        const len = bang(t + .015, .82 + .18 * heat, 'shift'); stats.bangs++;
        nextBang = Math.max(nextBang, t + len + .14 + Math.random() * .2);
      } else burst(t, .2, 650, .08); }
    }
    last = { t, gear: s.gear, thr: th };
  };
  update.stats = stats; update.bang = bang;
  return update;
}

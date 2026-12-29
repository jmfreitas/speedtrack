// Synthesised engine sound. No recording is used: the tables hold the relative strength of
// each engine order (0.5, 1, 1.5 ... 24 times crank speed) for a four-cylinder race engine.
const ENGINE_ORDERS = {
  low: [.03,.028,.031,1,.16,.127,.121,.419,.04,.036,.156,.407,.181,.159,.144,.393,.133,.094,.077,.128,.051,.087,.056,.106,.048,.053,.071,.04,.061,.043,.055,.045,.019,.059,.042,.03,.041,.046,.046,.037,.017,.016,.021,.046,.032,.06,.047,.062],
  high: [.03,.029,.118,1,.123,.025,.029,.631,.097,.08,.104,.233,.049,.021,.022,.141,.081,.097,.076,.087,.02,.018,.047,.104,.045,.03,.035,.05,.046,.024,.013,.035,.028,.021,.029,.036,.037,.012,.03,.041,.012,.026,.035,.027,.019,.013,.013,.016],
  off: [.031,.031,.098,1,.076,.08,.052,.359,.079,.027,.098,.291,.084,.072,.021,.163,.04,.066,.02,.136,.033,.049,.018,.131,.051,.061,.033,.086,.03,.034,.027,.062,.023,.039,.018,.042,.017,.022,.011,.025,.011,.028,.025,.047,.024,.017,.012,.053]
};

function createEngineSound(ctx) {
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
  chain(master, comp, node('Gain', { gain: .72 }), ctx.destination);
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
  let last = null;

  // s: { on, rpm, thr, v, slip, off, gear }, thr and slip from 0 to 1
  return (s, t = ctx.currentTime) => {
    const f = s.rpm / 120, hi = clamp((s.rpm - 6500) / 3000, 0, 1), th = s.thr, r = clamp(s.rpm / 10500, .4, 1.1);
    for (const k in layers) set(layers[k].o.frequency, f, t, .012);
    set(fire.frequency, s.rpm / 30, t, .012);
    set(layers.low.g.gain, .33 * th * (1 - hi), t); set(layers.high.g.gain, .37 * th * hi, t);
    set(layers.off.g.gain, .28 * (1 - th) * (.6 + .4 * r), t);
    set(tone.frequency, 1500 + 2600 * th + 1500 * r, t); set(body.gain, 3 + 3 * th, t);
    const load = (.45 + .55 * th) * r * r;
    set(roar.gain, .50 * load, t); set(growl.gain, .88 * load, t); set(rasp.gain, .85 * load, t); set(hiss.gain, .26 * load, t); set(rumble.gain, 1.5 * load, t);
    set(wind.gain, .00003 * s.v * s.v, t, .1); set(tyre.gain, .55 * s.slip * s.slip, t, .05); set(gravel.gain, s.off ? .5 * Math.min(1, s.v / 20) : 0, t, .05);
    set(master.gain, s.on ? .85 : 0, t, .05);
    if (s.on && last) {
      const dt = clamp(t - last.t, .001, .1);
      if (s.gear > last.gear) { cut.gain.cancelScheduledValues(t); cut.gain.setValueAtTime(.12, t); cut.gain.setTargetAtTime(1, t + .045, .012); burst(t + .04, .8, 900, .09); }
      else if (s.gear < last.gear) burst(t, .45, 700, .08);
      if (last.thr > .5 && th <= .5 && s.rpm > 7000) last.pops = t + .55;
      if (t < last.pops && Math.random() < dt * 16) burst(t, .25 + Math.random() * .4, 700 + Math.random() * 1300, .035 + Math.random() * .04);
    }
    last = { t, gear: s.gear, thr: th, pops: last ? last.pops : 0 };
  };
}

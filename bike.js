// Enduro bike: model and riding physics. Original design; the front points to -z.
function buildBike(THREE, paint, ghost) {
  const g = new THREE.Group(), LIME = 0xc3dc2e, INK = 0x16202c, WHITE = 0xf3f3ee;
  const lime = paint(LIME, { gloss: 50, flat: true }), white = paint(WHITE, { gloss: 40, flat: true }), dark = paint(INK), metal = paint(0x9ba1a8, { gloss: 60 }), rubber = paint(0x1b1c1f), glove = paint(0x2b6fb0), kit = paint(0x24415f), gold = paint(0xb98a3c, { gloss: 60 });
  const add = (geo, mat, x = 0, y = 0, z = 0, to = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const bar = (a, b, r, mat, to = g, r2 = r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = add(new THREE.CylinderGeometry(r2, r, d.length(), 8), mat, 0, 0, 0, to); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  // plate along the bike: points [z, y], width at each end of the bike
  const shell = (P, mat, to = g) => { const p = [], id = []; P.forEach(([z, y, w, t]) => p.push(-w, y, z, 0, y + .035, z, w, y, z, w, y - t, z, -w, y - t, z)); for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < 5; i++) { const a = k * 5 + i, b = k * 5 + (i + 1) % 5; id.push(a, b, b + 5, a, b + 5, a + 5); } for (const k of [0, P.length - 1]) { const a = k * 5; id.push(...(k ? [a, a + 1, a + 2, a, a + 2, a + 3, a, a + 3, a + 4] : [a, a + 2, a + 1, a, a + 3, a + 2, a, a + 4, a + 3])); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setIndex(id); e.computeVertexNormals(); return add(e, mat, 0, 0, 0, to); };
  const wheel = (to, x, y, z, r, w) => { const p = new THREE.Group(); p.position.set(x, y, z); const t = new THREE.Group(); p.add(t); const tor = new THREE.TorusGeometry(r - w, w, 7, 22); tor.rotateY(Math.PI / 2); t.add(new THREE.Mesh(tor, rubber)); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, k = add(box(w * 1.7, .03, .035), rubber, 0, Math.sin(a) * r, Math.cos(a) * r, t); k.rotation.x = -a; }
    const h = new THREE.Group(); p.add(h); const rim = new THREE.TorusGeometry(r - w * 2.1, .012, 5, 22); rim.rotateY(Math.PI / 2); h.add(new THREE.Mesh(rim, gold)); for (let i = 0; i < 8; i++) { const s = add(box(.008, (r - w * 2) * 2, .008), metal, 0, 0, 0, h); s.rotation.x = i / 8 * Math.PI; } const hub = new THREE.CylinderGeometry(.045, .045, .12, 8); hub.rotateZ(Math.PI / 2); h.add(new THREE.Mesh(hub, gold)); to.add(p); return p; };

  // steering assembly: fork, front wheel, mudguard, number plate, bars, hands
  const s = g.bars = new THREE.Group(); s.position.set(0, .92, -.47); g.add(s);
  const front = wheel(s, 0, -.57, -.29, .35, .045);
  for (const x of [-.1, .1]) { bar([x, -.57, -.29], [x, .04, -.02], .026, x < 0 ? metal : metal, s); bar([x, -.2, -.13], [x, .1, .0], .032, gold, s); }
  shell([[-.72, -.2, .045, .02], [-.6, -.165, .075, .03], [-.3, -.14, .085, .035], [-.1, -.16, .06, .03]], lime, s); shell([[-.66, -.163, .02, .005], [-.34, -.128, .028, .005]], dark, s);
  const plate = add(box(.2, .22, .025), white, 0, .06, -.11, s); plate.rotation.x = -.35; add(box(.12, .05, .03), dark, 0, .1, -.125, s).rotation.x = -.35;
  add(box(.24, .035, .09), dark, 0, .12, .01, s); add(box(.16, .05, .05), lime, 0, .19, .03, s);
  bar([-.17, .2, .03], [.17, .2, .03], .014, dark, s); for (const q of [-1, 1]) {
    bar([q * .17, .2, .03], [q * .29, .25, .07], .014, dark, s); bar([q * .29, .25, .07], [q * .42, .255, .11], .019, rubber, s);
    const guard = add(box(.17, .085, .025), white, q * .36, .26, -.03, s); guard.rotation.y = -q * .28; add(box(.17, .025, .027), lime, q * .36, .28, -.031, s).rotation.y = -q * .28;
    bar([q * .26, .245, .02], [q * .38, .245, .035], .007, metal, s);                                          // levers
    const hand = add(new THREE.SphereGeometry(.052, 10, 8), glove, q * .355, .268, .1, s); hand.scale.set(1.1, .85, 1.25); for (let k = 0; k < 4; k++) add(box(.019, .035, .055), dark, q * (.317 + k * .024), .27, .058, s);
    bar([q * .36, .275, .14], [q * .41, .3, .42], .042, kit, s, .055);                                        // forearms
  }

  // frame, engine, tank, seat, rear end
  bar([0, .9, -.45], [0, .42, -.3], .035, dark); bar([0, .42, -.3], [0, .3, .16], .03, dark); for (const q of [-1, 1]) { bar([q * .05, .88, -.42], [q * .11, .5, .2], .025, dark); bar([q * .1, .37, .16], [q * .1, .33, .73], .026, metal); bar([q * .12, .3, .1], [q * .2, .3, .1], .018, metal); }
  add(box(.2, .22, .34), metal, 0, .44, -.02); add(box(.13, .24, .15), metal, 0, .62, -.13).rotation.x = -.2; add(box(.26, .16, .16), dark, 0, .4, .04);
  for (const q of [-1, 1]) { const w = add(box(.03, .3, .3), lime, q * .16, .77, -.26); w.rotation.set(-.15, q * .16, q * .12); add(box(.032, .08, .27), dark, q * .162, .72, -.25).rotation.set(-.15, q * .16, q * .12); add(box(.02, .2, .3), white, q * .13, .72, .5); }
  shell([[-.36, .95, .1, .16], [-.18, .99, .12, .22], [.04, .93, .1, .16], [.16, .92, .09, .1]], lime); shell([[.0, .945, .075, .06], [.2, .935, .1, .08], [.55, .97, .105, .08], [.72, .98, .08, .05]], dark);
  shell([[.55, .92, .1, .06], [.85, .96, .085, .035], [1.08, 1.0, .05, .015]], lime); add(box(.09, .04, .02), paint(0xe02a22), 0, .95, 1.03);
  bar([.1, .55, -.18], [.13, .34, -.3], .03, gold); bar([.13, .34, -.3], [.14, .36, .1], .026, gold); bar([.14, .5, .25], [.17, .74, .78], .045, metal);
  const rear = wheel(g, 0, .335, .74, .335, .055);

  // rider
  const d = g.driver = new THREE.Group(); g.add(d);
  bar([0, 1.0, .28], [0, 1.42, .06], .15, lime, d, .19); add(new THREE.SphereGeometry(.145, 14, 12), white, 0, 1.63, -.02, d); add(box(.2, .03, .15), lime, 0, 1.73, -.17, d); add(box(.19, .09, .05), dark, 0, 1.63, -.145, d); add(box(.12, .08, .08), white, 0, 1.53, -.15, d);
  for (const q of [-1, 1]) { bar([q * .18, 1.4, .06], [q * .41, 1.22, .0], .055, kit, d); bar([q * .1, 1.0, .28], [q * .19, .72, -.12], .085, kit, d, .065); bar([q * .19, .72, -.12], [q * .19, .34, .1], .06, dark, d); add(box(.1, .09, .26), white, q * .19, .32, .06, d); }
  g.fin = new THREE.Group(); g.add(g.fin); g.glass = new THREE.Group(); g.add(g.glass);
  const dummy = () => { const p = new THREE.Group(); p.add(new THREE.Group(), new THREE.Group()); return p; };
  g.W = [front, dummy(), rear, dummy()]; g.exhaust = [.17, .74, .85];
  return g;
}

// Wet mud in the stream bed: patches that wander from side to side, always leaving firm ground on one of them.
// c is the middle of the patch and w its half width, in metres. Used for both the drawing and the riding.
function mudAt(K, i) {
  if (K.sf[i] != 2) return { c: 0, w: 0 };
  const w = .12 + .85 * Math.sin(i * .15 + .6) * Math.sin(i * .034 + 1) + .12 * Math.sin(i * .9);
  return { c: .8 * Math.sin(i * .052), w: Math.min(.95, Math.max(0, w)) };
}

// Riding model. The rider balances the bike by himself; what is left to you is speed, line, throttle on the
// climbs and attitude in the air. w holds the track functions the model needs.
function createRider({ solid, ease, st, K, CAR, at, hd, kp, clamp, lerp, table, groundZ, limits, G, DS, N, crash }) {
  const S = CAR.surface, surf = () => S[K.sf[st.i]], mud = Array.from({ length: N }, (_, i) => mudAt(K, i));
  // 0 on firm ground, 1 in the middle of the mud
  const inMud = () => { const m = mud[st.i]; return m.w > .05 ? clamp((m.w - Math.abs(st.lat - m.c)) / .18, 0, 1) : 0; };
  // the easy line: round the mud, through the wider gap
  const aim = new Float32Array(N); { const q = mud.map((m, i) => { if (m.w < .12) return 0; const L = K.w[i] - m.c - m.w, R = K.w[i] + m.c - m.w; return L > R ? m.c + m.w + L * .45 : m.c - m.w - R * .45; }); for (let i = 0; i < N; i++) { let a = 0, n = 0; for (let j = -5; j <= 5; j++) { a += q[clamp(i + j, 0, N - 1)]; n++; } aim[i] = a / n; } }
  const slopeAt = (s, lat, e = .7) => (groundZ(s + e, lat) - groundZ(s - e, lat)) / (2 * e);
  const turn = v => Math.min(v / 1.7 + .7, 2.6, 1.12 * surf().mu * G / Math.max(v, 1) + .15); // highest turning rate
  // Ground under the bike: the mean of both wheels. Small steps in the surface are taken up by the suspension,
  // so they move the bike smoothly and never throw it; upward speed can only come from riding up a slope.
  // Obstacles. Upright, the bike rolls over almost anything; the more it leans, the smaller the thing that
  // takes the front wheel away: about 40 cm at 12 degrees, 18 cm at 25, 8 cm at 40, all at 30 km/h. At 50 km/h it takes half
  // of that; at walking pace the bike climbs over almost anything.
  const HOLD = .78, LEAN = .3, cell = 2, grid = new Map(), key = (a, b) => a * 100003 + b;
  solid.forEach((o, n) => { const k = key(Math.floor(o[0] / cell), Math.floor(o[1] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(n); });
  const limit = lean => HOLD * ease() * (1 - .2 * st.wob) * Math.exp(-Math.abs(lean) / LEAN), pace = v => clamp(Math.pow(v / 8.5, 1.4), .2, 2.4); // speed counts as much as lean
  let lastHit = -1, lastLog = -1;
  const strike = (h, v, text) => { // returns after a fall, a scare or nothing
    const risk = h * pace(v) / limit(st.lean);
    if (risk > 1) { st.hit = Math.max(st.hit, .8); crash(text); return; }
    st.hit = Math.max(st.hit, clamp(h * 1.6 * pace(v) + risk * .15, 0, .5)); st.vx *= 1 - clamp(h * .18, 0, .06);
    if (risk > .45) { st.wob = Math.max(st.wob, risk * .8); st.r += (Math.random() < .5 ? -1 : 1) * risk * .7; } // the bars kick: a warning
  };
  function obstacles(dt, v, touch) {
    st.grace = Math.max(0, (st.grace || 0) - dt); // a moment to settle after getting back on
    if (!touch || v < 1.5 || st.grace) { st.mud = 0; return; }
    const x = st.x + Math.cos(st.psi) * .7, y = st.y + Math.sin(st.psi) * .7, a = Math.floor(x / cell), b = Math.floor(y / cell);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const n of grid.get(key(i, j)) || []) { const o = solid[n]; if (n != lastHit && Math.hypot(o[0] - x, o[1] - y) < o[2] * .8 + .06) { lastHit = n; strike(o[3], v, o[4] == 'log' ? 'Slipped on a log' : 'Hit a rock'); if (st.fall) return; } }
    for (const [i, h] of K.logs) if (i != lastLog && Math.abs(st.s + .7 - i) < .25) { lastLog = i; strike(h * .27, v, 'Slipped on a log'); if (st.fall) return; }
    if (lastLog >= 0 && Math.abs(st.s - lastLog) > 3) lastLog = -1;
    // wet mud gives way under a leaning bike, after a moment
    const slick = inMud() > .4 ? .18 * pace(v) / limit(st.lean) : 0; st.mud = Math.max(0, (st.mud || 0) + (slick > 1 ? dt : -3 * dt)); if (st.mud > .1) st.wob = Math.max(st.wob, .6); if (st.mud > .22) crash('Slid in the mud');
  }
  const DROOP = .1, ABSORB = 14, wheels = (s, lat) => (groundZ(s + .6, lat) + groundZ(s - .6, lat)) / 2;
  const reset = () => Object.assign(st, { h: null, gz: 0, z: 0, vz: 0, air: 0, pitch: 0, wheelie: 0, wr: 0, lean: 0, wob: 0, mud: 0, grace: 1.2, down: '', jump: 0 });

  function step(dt, inp, locate) {
    const sf = surf(), along = Math.cos(st.psi - at(hd, st.s));
    if (st.h == null) { st.h = st.gz = st.z = wheels(st.s, st.lat); st.pitch = Math.atan(slopeAt(st.s, st.lat) * along); }
    const out = Math.max(0, Math.abs(st.lat) - K.w[st.i]), touch = st.h - st.gz < DROOP, wet = touch ? inMud() : 0, mu = sf.mu * (out > .3 ? .85 : 1) * (1 - .3 * wet);
    st.steer += clamp(inp.steer - st.steer, -dt * 6, dt * 6); st.thr += clamp(inp.thr - st.thr, -dt * 9, dt * 6); st.brk += clamp(inp.brk - st.brk, -dt * 12, dt * 9);
    const v = Math.max(st.vx, 0), slope = clamp(slopeAt(st.s, st.lat) * along, -.9, .9), c0 = 1 / Math.sqrt(1 + slope * slope);

    // drive, brakes, gravity and the drag of the surface
    let a = 0, drive = 0;
    if (touch) {
      const want = st.shift > 0 ? -.05 * G : lerp(-CAR.coast(v), table(CAR.full, v), st.thr) * G, cap = mu * G * c0 * .95;
      drive = Math.min(want, cap); st.spin = clamp((want - cap * .92) / (.35 * G), 0, 1) * st.thr;
      a = drive - G * slope * c0 - st.brk * Math.min(.85, mu) * G * c0 * Math.min(1, v / .6) - (sf.drag + out * .5) * Math.min(1, v / 2) - .004 * v * v - wet * (1.2 + .32 * v) * Math.min(1, v / 2); // mud holds the bike back, but only where there is mud
      if (st.thr > .2 && v < 1.6) a = Math.max(a, .8 * st.thr); // feet down, paddling: never stuck on a climb
    } else { a = -.003 * v * v; st.spin = st.thr * .5; }
    st.shift = Math.max(0, st.shift - dt);

    // steering: turning rate from the bars, sideways grip limited by the surface and by what the drive uses up
    const slip = Math.atan2(st.vy, Math.max(v, 3)), want = touch ? st.steer * turn(v) * (1 - clamp(st.wheelie * 1.2, 0, .7)) + slip * 1.6 : st.r;
    st.r += clamp(want - st.r, -dt * 14, dt * 14);
    const hold = touch ? mu * G * Math.sqrt(1 - Math.min(.8, (Math.max(drive, 0) / (mu * G)) ** 2 * CAR.loose)) : 0;
    let fy = clamp(-st.vy * 16, -hold, hold);
    const sg = Math.sign(st.lat), f = (sg > 0 ? K.l : K.r)[st.i];
    if (touch && out > 0) fy -= sg * along * f * G * .75 * Math.min(1, out / .5); // banks push you back, drops pull
    // rough ground: riding over its pace shakes the bike, which makes every rock, log and patch of mud more dangerous
    st.wob = clamp(st.wob + (touch ? (clamp((v / sf.pace - 1.1) * 2, 0, 1) - st.wob) * 3 : -st.wob) * dt, 0, 1);
    if (touch) st.r += (Math.random() - .5) * dt * (2.5 * st.wob + sf.rough * Math.min(1, v / 6) * 2.5 + wet * Math.min(14, v) * .9) * 6; // the bike squirms in the mud, more so with speed
    st.vx += (a + st.r * st.vy) * dt; st.vy += (fy - st.r * st.vx) * dt; if (st.vx < 0) st.vx = 0; if (st.vx < .4 && !inp.thr) st.vy *= 1 - 8 * dt;
    st.ax = lerp(st.ax, touch ? a + G * slope * c0 : 0, dt * 14); st.ay = lerp(st.ay, touch ? fy : 0, dt * 18);
    st.psi += st.r * dt; const c = Math.cos(st.psi), n = Math.sin(st.psi); st.x += (st.vx * c - st.vy * n) * dt; st.y += (st.vx * n + st.vy * c) * dt; locate();

    // height: free fall, stopped by the ground. Leaving a lip is simply the ground dropping away
    const rise = v * clamp(slopeAt(st.s, st.lat, .6), -.9, .9) * along; st.gz += rise * dt; st.gz += (wheels(st.s, st.lat) - st.gz) * Math.min(1, dt * 22); const g1 = st.gz;
    st.vz -= G * dt; st.h += st.vz * dt;
    if (st.h <= g1) {
      const hit = rise - st.vz, before = Math.max(st.air > 0 ? Math.min(rise, 0) : st.vz, 0); if (st.air > .12) { st.hit = clamp(hit / 9, 0, 1); st.jump = st.air; const off = st.pitch - Math.atan(slope); if (hit > 11 || Math.abs(off) > 1) crash('Crash'); }
      else if (hit > 2.2) st.hit = Math.max(st.hit, clamp((hit - 2.2) / 14, 0, .35));
      st.h = g1; st.vz = rise > before ? before + (rise - before) * Math.min(1, dt * ABSORB) : rise; st.air = 0;
    } else if (st.h - g1 > DROOP) st.air += dt;
    st.z = g1 + Math.max(0, st.h - g1 - DROOP); // the wheels stay down until the suspension is fully extended

    // attitude: wheelies on the ground, throttle and brake in the air
    if (touch) {
      const lift = Math.max(drive, 0) / G * .62 + slope * .5 - .47 - st.wheelie * .55;
      st.wr += (lift * 11 - st.wr * 3) * dt; st.wheelie += st.wr * dt; if (st.wheelie <= 0) { st.wheelie = 0; st.wr = Math.max(0, st.wr); } if (st.brk > .3) st.wr -= 6 * dt;
      if (st.wheelie > 1.1) crash('Looped out');
      st.pitch += (Math.atan(slope) + st.wheelie - st.pitch) * Math.min(1, dt * 16);
    } else { const level = Math.atan2(st.vz, Math.max(v, 3)) * .6; st.pitch += ((level - st.pitch) * 1.5 + (st.thr - .3) * .55 - st.brk * 1.3) * dt; st.wheelie = Math.max(0, st.wheelie - dt); st.wr = 0; }
    st.lean += (clamp(Math.atan(v * st.r / G) * 1.05 + (Math.random() - .5) * st.wob * .5, -.95, .95) - st.lean) * Math.min(1, dt * 9);

    // ways to fall off
    obstacles(dt, v, touch); if (st.fall) return;
    if (Math.abs(st.vy) > 6.5 && touch) crash('Low side');
    const { wall, drop } = limits(st.i, sg);
    if (Math.abs(st.lat) > wall) {
      if (drop) { if (Math.abs(st.lat) > wall + .5) crash('Off the trail', true); }
      else { const H = at(hd, st.s), nx = -Math.sin(H) * sg, ny = Math.cos(H) * sg, ov = Math.abs(st.lat) - wall; st.x -= nx * ov; st.y -= ny * ov; const wx = st.vx * c - st.vy * n, wy = st.vx * n + st.vy * c, vn = wx * nx + wy * ny;
        if (vn > 7) crash('Into the bushes'); if (vn > 0) { const X = wx - nx * vn * 1.15, Y = wy - ny * vn * 1.15, k = 1 - clamp(vn / 9, .02, .5); st.vx = Math.max(0, (X * c + Y * n) * k); st.vy = (-X * n + Y * c) * k; let e = H - st.psi; e = Math.atan2(Math.sin(e), Math.cos(e)); st.psi += e * .12; st.hit = Math.max(st.hit, clamp(vn / 8, 0, .8)); } }
    }
    // gearbox
    const R = CAR.ratio; if (st.shift <= 0 && touch) { const rp = v * R[st.gear - 1]; if (rp > CAR.up && st.gear < R.length) { st.gear++; st.shift = .06; } else if (st.gear > 1 && v * R[st.gear - 2] < CAR.down - st.thr * 300) st.gear--; }
    const road = v * R[st.gear - 1], idle = st.gear == 1 ? lerp(CAR.idle, CAR.clutch, st.thr) : CAR.idle, free = !touch || st.spin > .3 ? st.thr * 1900 * (touch ? st.spin : 1) : 0;
    st.rpm = lerp(st.rpm, Math.min(CAR.up + 500, Math.max(idle, road + free)), Math.min(1, dt * 22));
  }

  // target speeds: surface pace, corners, and a braking zone before each
  const vt = new Float32Array(N);
  for (let i = 0; i < N; i++) { const q = S[K.sf[i]]; let k = 1e-4; for (let j = -1; j <= 2; j++) k = Math.max(k, Math.abs(kp[clamp(i + j, 0, N - 1)])); vt[i] = Math.min(q.pace * .9, Math.sqrt(.5 * q.mu * G / k)); }
  for (let i = N - 2; i >= 0; i--) { const dz = (K.z[i + 1] - K.z[i]) / DS; vt[i] = Math.min(vt[i], Math.sqrt(vt[i + 1] ** 2 + 2 * Math.max(1.2, 3.6 + clamp(dz, -.4, .3) * G * .8) * DS)); }
  function auto() {
    const v = st.vx, L = 1.7 + .38 * v, s = st.s + L; let e = Math.atan2(at(K.y, s) + Math.cos(at(hd, s)) * at(aim, s) - st.y, at(K.x, s) - Math.sin(at(hd, s)) * at(aim, s) - st.x) - st.psi - Math.atan2(st.vy, Math.max(v, 3)) * .6; e = Math.atan2(Math.sin(e), Math.cos(e));
    const x = at(vt, st.s + v * .12) - v;
    return { steer: clamp(2 * Math.max(v, 1.5) * Math.sin(e) / L / turn(v), -1, 1), thr: st.air > .05 ? .3 : clamp(x * .7 + .3, 0, 1) * (st.wheelie > .5 ? .2 : 1), brk: st.air > .05 ? 0 : clamp(-x * .5 - .1, 0, 1) };
  }
  return { step, auto, vt, reset, aim, mud };
}

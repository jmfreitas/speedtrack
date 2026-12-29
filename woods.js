// Woodland scenery for the off-road track: bare spring trees, leaf litter, a muddy stream, fallen logs,
// barrier tape and a few spectators. Everything is generated from the track data.
const TRAIL = { // colours per surface: road, trail, stream, loose climb, gravel
  tone: [0x8a6a4b, 0x74563d, 0x665c50, 0x85603f, 0x8f8069], edge: [0x7a5f42, 0x5f5136, 0x5d5444, 0x70563a, 0x7c6f58]
};
function buildWoods(o) {
  const { THREE, S, K, TR, chunks, hd, kp, Z0, N, DS, F, PRE, sideH, shAt, roadDist, wide, hf, lam, merge, blob, rnd, clamp, lerp, sst, Tn } = o;
  const up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
  const vc = lam({ vertexColors: true, flatShading: true }), furniture = m => { m.userData.furniture = true; m.frustumCulled = false; return m; };
  const stick = (x0, y0, z0, x1, y1, z1, r0, r1, n = 4) => { const A = new THREE.Vector3(x0, y0, z0), B = new THREE.Vector3(x1, y1, z1), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), n, 1, true); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()))); A.add(B).multiplyScalar(.5); g.translate(A.x, A.y, A.z); return g; };

  // models
  const BARK = [0x4b4038, 0x5a4d42, 0x3f372f], LEAF = [0x7f9a48, 0x6d8c3f, 0x97ab58];
  const bare = (leaves, trunks) => { const P = []; for (let t = 0; t < trunks; t++) { const a = t * 2.3, x = trunks > 1 ? Math.cos(a) * .35 : 0, z = trunks > 1 ? Math.sin(a) * .35 : 0, lx = Math.cos(a) * 1.1, lz = Math.sin(a) * 1.1, H = 10.5 - t * 1.4, c = BARK[t % 3];
      P.push([stick(x, -1.2, z, x + lx * .5, H * .55, z + lz * .5, .17, .11, 5), c], [stick(x + lx * .5, H * .55, z + lz * .5, x + lx, H, z + lz, .11, .03), c]);
      for (let b = 0; b < 5; b++) { const u = .5 + b * .09, q = a + b * 2.2, y = H * u, l = 1.9 - b * .2; P.push([stick(x + lx * u, y, z + lz * u, x + lx * u + Math.cos(q) * l, y + 1.5, z + lz * u + Math.sin(q) * l, .045, .012, 3), c]); if (leaves && b < 4) P.push([blob(x + lx * u + Math.cos(q) * l, y + 1.4, z + lz * u + Math.sin(q) * l, .42 + .12 * (b % 3)), LEAF[(b + t) % 3]]); } }
    return merge(P); };
  const tree = [bare(false, 3), bare(true, 2), bare(true, 1)];
  const ivy = merge([[blob(0, .45, 0, .8), 0x3f5f2a], [blob(.7, .3, .3, .55), 0x4f7434], [blob(-.6, .35, -.25, .6), 0x36522a]]), scrub = merge([[blob(0, .5, 0, .7), 0x8a8f3c], [blob(.5, .7, .2, .5), 0x9fa648], [blob(-.4, .6, .3, .5), 0x6f7a34]]);
  const fern = merge(Array.from({ length: 9 }, (_, k) => { const g = new THREE.ConeGeometry(.13, .85, 3); g.scale(1, 1, .25); g.translate(0, .42, 0); g.rotateX(.75 + .12 * (k % 3)); g.rotateY(k * .698 + (k % 2) * .2); return [g, [0x57883a, 0x6b9b45, 0x4b7a33][k % 3]]; }));
  const leafPile = merge([[(() => { const g = new THREE.IcosahedronGeometry(1, 0); g.scale(1, .13, .8); return g; })(), 0x8a5a38]]), stone = merge([[new THREE.IcosahedronGeometry(1, 0), 0xd2cdc0]]);
  const log = merge([[(() => { const g = new THREE.CylinderGeometry(1, 1.12, 1, 8); g.rotateX(Math.PI / 2); return g; })(), 0x7a6248]]);
  const crew = [0x2f6fb5, 0xd8492f, 0xe6c52e, 0x3c4048, 0x57a05a].map(c => merge([[(() => { const g = new THREE.CylinderGeometry(.17, .14, .8, 7); g.translate(0, .4, 0); return g; })(), 0x2c3440], [(() => { const g = new THREE.CylinderGeometry(.2, .24, .68, 7); g.translate(0, 1.12, 0); return g; })(), c], [stick(-.22, 1.38, 0, -.33, .85, .12, .065, .055), c], [stick(.22, 1.38, 0, .3, .95, -.18, .065, .055), c], [(() => { const g = new THREE.SphereGeometry(.125, 8, 6); g.translate(0, 1.62, 0); return g; })(), 0xd9a886]]));
  const inst = (grp, geo, list) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, vc, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; grp.add(m); };

  // barrier tape on the outside of corners and along the climbs
  const tapeM = [['#2456b8', '#f2f2f2', '#d23a30'], ['#d23a30', '#f2f2f2', '#d23a30']].map(q => { const c = document.createElement('canvas'); c.width = 96; c.height = 8; const x = c.getContext('2d'); q.forEach((k, i) => { x.fillStyle = k; x.fillRect(i * 32, 0, 32, 8); }); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); });
  const pointAt = (i, q, off, y) => { const sg = q ? -1 : 1; return [K.x[i] - Math.sin(hd[i]) * sg * off, sideH(i, q, off) - Z0 + y, -(K.y[i] + Math.cos(hd[i]) * sg * off)]; };
  const stakes = [], solid = []; // solid: what the wheels can hit [x, y, radius, height, kind]
  const note = (r, h, kind) => solid.push([V.x, -V.z, r, h, kind]);
  const tape = (grp, a, b, q, off, mat) => { const p = [], uv = [], id = []; let n = 0; for (let i = a; i < b; i += 4) { const j = Math.min(b, i + 4), A = pointAt(i, q, off, .85), B = pointAt(j, q, off, .85); if (roadDist(A[0], -A[2]) < off - .5) continue; stakes.push([A, i]); if (roadDist(B[0], -B[2]) < off - .5) continue;
      for (let k = 0; k < 4; k++) for (const [u, dy] of [[k / 4, 0], [k / 4, .1], [(k + 1) / 4, .1], [(k + 1) / 4, 0]]) { const sag = .16 * 4 * u * (1 - u); p.push(lerp(A[0], B[0], u), lerp(A[1], B[1], u) - sag + dy, lerp(A[2], B[2], u)); uv.push((i + u * (j - i)) / 1.1, dy * 10); } for (let k = 0; k < 4; k++) { id.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } }
    if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); grp.add(furniture(new THREE.Mesh(g, mat))); };

  const waterM = new THREE.MeshPhongMaterial({ color: 0x86755c, shininess: 40, specular: 0x3a4044, transparent: true, opacity: .62, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const ch of chunks) {
    const d = ch.detail = new THREE.Group(); ch.grp.add(d); const T = [[], [], []], iv = [], fe = [], sc = [], le = [], st = [], lo = [], pp = crew.map(() => []);
    const put = (i, q, off, list, z, y = 0, sy = 1, clear = 0) => { const sg = q ? -1 : 1, j = rnd() * DS, x = K.x[i] - Math.sin(hd[i]) * sg * off + Math.cos(hd[i]) * j, yy = K.y[i] + Math.cos(hd[i]) * sg * off + Math.sin(hd[i]) * j; if (roadDist(x, yy) < shAt(i) + clear) return false; V.set(x, sideH(i, q, off) - Z0 + y, -yy); list.push(M.compose(V, Q.setFromAxisAngle(up, rnd() * 6.3), SC.set(z, z * sy, z)).clone()); return true; };
    for (let i = ch.c0; i < ch.c1; i++) for (let q = 0; q < 2; q++) {
      const w = wide[q][i], sh = shAt(i), sf = K.sf[i], f = (q ? K.r : K.l)[i], den = (q ? K.tr : K.tl)[i]; if (w < sh + 1) continue; const room = w - .5;
      if (room > sh + 2.8 && rnd() < den * .48) put(i, q, lerp(sh + 2.7, room, Math.pow(rnd(), 1.25)), T[rnd() * 3 | 0], .75 + rnd() * .5, -.1, .85 + rnd() * .4, 2.4);
      if (rnd() < (sf == 0 ? .12 : .26)) put(i, q, lerp(sh + 1.5, Math.min(room, sh + 9), rnd() * rnd()), iv, .6 + rnd() * .8, -.1, 1, 1.1);
      if (rnd() < (sf == 2 ? .3 : .1)) put(i, q, lerp(sh + .7, Math.min(room, sh + 5), rnd()), fe, .8 + rnd() * .7, 0, 1, .75);
      if (rnd() < (sf == 0 || sf == 3 ? .16 : .04)) put(i, q, lerp(sh + 1.4, Math.min(room, sh + 8), rnd()), sc, .6 + rnd() * .8, -.1, 1, 1.1);
      if (rnd() < (sf == 2 ? .1 : .3)) put(i, q, lerp(sh + .5, Math.min(room, sh + 7), rnd()), le, .5 + rnd() * .9, .0, 1, .4);
      if (rnd() < [.05, .06, .3, .16, .28][sf]) { const zs = .1 + rnd() * rnd() * .42; put(i, q, lerp(sh + .15, Math.min(room, sh + 2.5), rnd()), st, zs, 0, .75, .1) && note(zs, zs * .75, 'rock'); }
      if (rnd() < [.006, .022, 0, .025, .07][sf]) { // loose stones on the trail itself, away from the middle line
        const t = (q ? -1 : 1) * K.w[i] * (.45 + .5 * rnd()), z = .09 + rnd() * .13; V.set(K.x[i] - Math.sin(hd[i]) * t, K.z[i] - Z0, -(K.y[i] + Math.cos(hd[i]) * t)); st.push(M.compose(V, Q.setFromAxisAngle(up, rnd() * 6), SC.set(z * 1.1, z * .8, z)).clone()); note(z, z * .8, 'rock'); }
      if (sf == 2 && q == 0) for (let k = 0; k < 2; k++) if (rnd() < .75) { const t = (rnd() * 2 - 1) * K.w[i], j = rnd(), z = .12 + rnd() * .24; V.set(K.x[i] - Math.sin(hd[i]) * t + Math.cos(hd[i]) * j, K.z[i] - Z0 - z * .16, -(K.y[i] + Math.cos(hd[i]) * t + Math.sin(hd[i]) * j)); st.push(M.compose(V, Q.setFromAxisAngle(up, rnd() * 6), SC.set(z * 1.3, z * .36, z)).clone()); note(z, z * .2, 'rock'); } // slabs in the stream bed
      if (sf == 2 && rnd() < .16) { const L = 1.5 + rnd() * 3, r = .05 + rnd() * .11, off = sh + .8 + rnd() * 1.6; if (off < room) { const [x, y, z] = pointAt(i, q, off, r * .8 + rnd() * .3); if (roadDist(x, -z) > sh + .55) lo.push(M.compose(V.set(x, y, z), Q.setFromEuler(E.set((rnd() - .5) * .3, hd[i] + Math.PI / 2 + (rnd() - .5) * .5, 0)), SC.set(r, r, L)).clone()); const ax = new THREE.Vector3(0, 0, 1).applyQuaternion(Q); for (let u = -L / 2; u <= L / 2; u += .35) solid.push([x + ax.x * u, -(z + ax.z * u), r + .12, r * 1.6, 'log']); } }
      if (sf == 3 && rnd() < .13 && room > sh + 4.5 && Math.abs(f) < 1) put(i, q, sh + 3 + rnd() * 1.5, pp[rnd() * 5 | 0], .95 + rnd() * .15, 0, 1, 2.2);
    }
    for (let k = 0; k < 3; k++) inst(d, tree[k], T[k]); inst(d, ivy, iv); inst(d, fern, fe); inst(d, scrub, sc); inst(d, leafPile, le); inst(d, stone, st); inst(d, log, lo); pp.forEach((l, k) => inst(d, crew[k], l));
    // tape
    for (let a = ch.c0; a < ch.c1; a += 16) { const m = Math.min(N - 1, a + 8), sf = K.sf[m]; let q = kp[m] > 0 ? 1 : 0, b = Math.min(ch.c1, a + 16); const want = sf == 3 || (Math.abs(kp[m]) > .035 && sf != 2) || rnd() < .12; if (!want) continue; for (const e of sf == 3 ? [0, 1] : [q]) if (Math.min(wide[e][a], wide[e][b], wide[e][m]) > shAt(m) + 2) tape(ch.grp, a, b, e, shAt(m) + 1.7, tapeM[sf == 3 ? 1 : 0]); }
    // water running down the middle of the stream bed
    let run = []; const flush = () => { if (run.length > 2) { const p = [], id = []; run.forEach((i, k) => { const c = Math.sin(i * .23) * .35, w = Math.max(.04, .3 + .34 * Math.sin(i * .41 + 1) * Math.sin(i * .13) + .16 * Math.sin(i * 1.3)); for (const e of [1, -1]) { const t = c + e * w; p.push(K.x[i] - Math.sin(hd[i]) * t, K.z[i] - Z0 + .03, -(K.y[i] + Math.cos(hd[i]) * t)); } if (k) { const a = 2 * k - 2; id.push(a, a + 1, a + 3, a, a + 3, a + 2); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); ch.grp.add(furniture(new THREE.Mesh(g, waterM))); } run = []; };
    for (let i = ch.c0; i <= ch.c1; i++) { if (K.sf[i] == 2) run.push(i); else flush(); } flush();
  }
  if (stakes.length) { const g = new THREE.CylinderGeometry(.022, .025, 1.25, 5); g.translate(0, -.3, 0); const m = furniture(new THREE.InstancedMesh(g, lam({ color: 0x6b5a45 }), stakes.length)); stakes.forEach(([p], i) => m.setMatrixAt(i, M.makeTranslation(p[0], p[1], p[2]))); S.add(m); }

  // logs across the trail; the bumps themselves are part of the height data
  for (const [i, h] of K.logs) { const w = K.w[i] * 2 + 1.6, r = Math.max(.13, h * .5), m = furniture(new THREE.Mesh(log, vc)); m.scale.set(r, r, w); m.position.set(K.x[i], K.z[i] - Z0 - r + .05, -K.y[i]); m.rotation.y = hd[i] + (rnd() - .5) * .25; S.add(m); }
  // a fallen tree overhead, half way up the stream
  { let a = K.sf.indexOf(2); if (a > 0) { const i = a + 62, m = furniture(new THREE.Mesh(log, vc)); m.scale.set(.2, .2, 11); m.position.set(K.x[i], K.z[i] - Z0 + 3.1, -K.y[i]); m.rotation.set(.16, hd[i] + .3, 0, 'YXZ'); S.add(m); } }
  // start and finish tent
  { const bl = lam({ color: 0x2350b8, flatShading: true }), wh = lam({ color: 0xf2f2f2 }), i = F - 6, q = 0, off = Math.min(wide[0][i] - 3, shAt(i) + 5.5), [x, y, z] = pointAt(i, q, off, 0), g = new THREE.Group(); const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.5, 4), bl); roof.rotation.y = Math.PI / 4; roof.position.y = 3.45; g.add(roof); for (const a of [-1, 1]) for (const b of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.5, 3.4, .5), bl); l.position.set(a * 1.95, 1.2, b * 1.95); g.add(l); const f = new THREE.Mesh(new THREE.BoxGeometry(.54, .45, .54), wh); f.position.set(a * 1.95, .3, b * 1.95); g.add(f); } for (const a of [-1, 1]) for (const r of [0, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(r ? .3 : 4.2, .45, r ? 4.2 : .3), bl); l.position.set(r ? a * 1.95 : 0, 2.65, r ? 0 : a * 1.95); g.add(l); } g.position.set(x, y, z); g.rotation.y = hd[i]; if (off > shAt(i) + 3.4) S.add(g); }

  // the rest of the forest, on the hills around
  const far = [[], [], []]; for (let k = 0, n = 0; k < 9000 && n < TR.forest; k++) { const x = Tn.x0 + 30 + rnd() * ((Tn.w - 3) * Tn.cell), y = Tn.y0 + 30 + rnd() * ((Tn.h - 3) * Tn.cell); if (roadDist(x, y) < 49) continue; let near = 1e9; for (let i = 0; i < N; i += 12) near = Math.min(near, Math.hypot(K.x[i] - x, K.y[i] - y)); if (near > 330) continue; n++; const z = .8 + rnd() * .7; V.set(x, hf(x, y) - Z0 - (near < 62 ? 9 * (1 - sst(34, 62, near)) : 0) - .3, -y); far[rnd() * 3 | 0].push(M.compose(V, Q.setFromAxisAngle(up, rnd() * 6), SC.set(z, z, z)).clone()); }
  const FG = [0, 1, 2].map(k => merge([[stick(0, -1, 0, .5, 6, .2, .16, .09, 3), BARK[k]], [stick(.5, 6, .2, .2, 10.5, .6, .09, .02, 3), BARK[k]], [stick(.3, 4, .1, -1.4, 8, .4, .05, .02, 3), BARK[k]], [stick(.4, 5, .1, 1.9, 8.5, -.6, .05, .02, 3), BARK[k]], ...(k ? [[blob(-1.2, 7.6, .4, .9), LEAF[k]], [blob(1.6, 8.2, -.5, .8), LEAF[k - 1]]] : [])]));
  far.forEach((l, k) => { if (l.length) { const m = new THREE.InstancedMesh(FG[k], vc, l.length); l.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; S.add(m); } });
  return solid;
}

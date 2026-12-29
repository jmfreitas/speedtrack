// Hypercar with a closed, transparent cockpit. Original design; the front points to -z.
// paint(color, options) returns the material to use, so the ghost can be drawn as a hologram.
function buildHypercar(THREE, paint, ghost) {
  const g = new THREE.Group(), BODY = 0xe2502a, DARK = 0x15181e, ACCENT = 0xf4f1ea;
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  // smooth hull through rounded cross-sections [z, half width, bottom, top], squareness e
  const loft = (S, e = 3, M = 20) => {
    const p = [], id = [];
    S.forEach(([z, w, y0, y1]) => { for (let i = 0; i < M; i++) { const t = i / M * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), f = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / e);
      p.push(w * f(c), (y0 + y1) / 2 + (y1 - y0) / 2 * f(s), z); } });
    for (let k = 0; k < S.length - 1; k++) for (let i = 0; i < M; i++) { const a = k * M + i, b = k * M + (i + 1) % M; id.push(a, b, b + M, a, b + M, a + M); }
    for (const [k, flip] of [[0, 1], [S.length - 1, 0]]) { const c = p.length / 3, [z, , y0, y1] = S[k]; p.push(0, (y0 + y1) / 2, z); for (let i = 0; i < M; i++) { const a = k * M + i, b = k * M + (i + 1) % M; flip ? id.push(c, b, a) : id.push(c, a, b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(id); geo.computeVertexNormals(); return geo;
  };
  const body = paint(BODY, { gloss: 70 }), dark = paint(DARK), carbon = paint(0x232830, { gloss: 30 }), white = paint(ACCENT, { gloss: 60 });

  add(loft([[-2.45, .74, .14, .24], [-2.2, .9, .12, .34], [-1.86, .84, .11, .41], [-1.7, .64, .11, .44], [-1.15, .64, .11, .5], [-1.0, .86, .11, .5], [-.6, .84, .11, .54], [0, .84, .11, .56], [.8, .92, .12, .62], [1.6, .8, .16, .68], [2.3, .62, .28, .62]]), body);
  add(box(1.8, .03, .5), carbon, 0, .1, -2.3); add(box(1.84, .05, 1.7), carbon, 0, .12, .1); add(box(1.3, .16, .36), dark, 0, .27, 2.16); for (const x of [-.45, -.15, .15, .45]) add(box(.02, .17, .4), carbon, x, .26, 2.2);
  add(loft([[-2.35, .1, .27, .3], [-1.7, .13, .42, .5], [-.95, .12, .53, .58]]), white);                           // bonnet stripe
  for (const s of [-1, 1]) {
    add(loft([[-2.3, .1, .2, .3], [-1.98, .2, .3, .56], [-1.6, .23, .5, .72], [-1.25, .23, .52, .74], [-.85, .2, .36, .64], [-.35, .09, .28, .46]]), body, s * .8);
    add(loft([[.45, .08, .3, .46], [.85, .2, .4, .66], [1.2, .25, .54, .8], [1.6, .26, .56, .82], [2.0, .22, .4, .72], [2.42, .12, .4, .58]]), body, s * .81);
    add(box(.26, .28, .06), dark, s * .74, .4, .5);                                                                 // side intake
    add(box(.05, .03, .5), carbon, s * .98, .72, -.62); add(loft([[-.12, .06, .7, .78], [.02, .1, .68, .82], [.1, .08, .7, .8]]), body, s * 1.0, 0, -.62); // mirror
    add(box(.34, .035, .03), paint(0xffffff, { glow: true }), s * .72, .45, -2.06);                                // headlights
    add(box(.03, .34, .62), carbon, s * .88, 1.1, 2.2); add(box(.05, .5, .16), carbon, s * .34, .88, 2.02);
  }
  add(box(1.78, .045, .4), carbon, 0, 1.16, 2.2); add(box(1.74, .035, .2), body, 0, 1.24, 2.38);                    // rear wing
  add(box(1.5, .04, .03), paint(0xff2a20, { glow: true }), 0, .6, 2.36);                                           // rear light bar
  g.fin = add(loft([[.75, .03, .7, 1.0], [1.4, .025, .66, 1.12], [2.15, .02, .62, 1.14]]), body);
  add(loft([[.5, .34, .6, 1.08], [1.1, .26, .58, .96], [1.9, .12, .56, .7]]), body);                                 // engine cover behind the cockpit

  // cockpit: tub, driver, wheel
  add(loft([[-.95, .4, .42, .56], [-.55, .48, .4, .66], [-.32, .46, .42, .62]]), dark);
  const drv = g.driver = new THREE.Group(); g.add(drv);
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); drv.add(m); return m; };
  part(box(.44, .4, .26), paint(0x20344f), 0, .6, .28); part(new THREE.SphereGeometry(.135, 16, 12), white, 0, .89, .22); part(box(.2, .055, .05), dark, 0, .9, .1);
  g.wheelRim = add(new THREE.TorusGeometry(.13, .02, 8, 20), carbon, 0, .64, -.34); g.wheelRim.rotation.x = -.35;

  // transparent canopy with a slim frame
  const CX = .6, CY = .68, CZ = 1.2, Y0 = .5, Z0 = -.08, dome = new THREE.SphereGeometry(1, 28, 14, 0, 2 * Math.PI, 0, Math.PI / 2); dome.scale(CX, CY, CZ);
  const glass = ghost ? paint(0) : new THREE.MeshPhongMaterial({ color: 0xa9d8ea, transparent: true, opacity: .3, shininess: 160, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false });
  g.glass = add(dome, glass, 0, Y0, Z0); g.glass.renderOrder = 2;
  const arch = (z, r) => { const k = Math.sqrt(1 - (z / CZ) ** 2), pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * Math.PI; pts.push(new THREE.Vector3(Math.cos(t) * CX * k, Y0 + Math.sin(t) * CY * k, Z0 + z)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 6); };
  add(arch(-.2, .016), carbon); add(arch(.5, .03), body);
  const rim = []; for (let i = 0; i < 40; i++) { const t = i / 40 * 2 * Math.PI; rim.push(new THREE.Vector3(Math.cos(t) * CX, Y0 + .01, Z0 + Math.sin(t) * CZ)); }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 60, .022, 6, true), carbon);

  g.W = [[-.8, -1.44, .32, .335], [.8, -1.44, .32, .335], [-.8, 1.44, .36, .345], [.8, 1.44, .36, .345]].map(([x, z, w, r]) => {
    const p = new THREE.Group(); p.position.set(x, r, z);
    const t = new THREE.CylinderGeometry(r, r, w, 22); t.rotateZ(Math.PI / 2); p.add(new THREE.Mesh(t, paint(0x1b1c20)));
    const h = new THREE.CylinderGeometry(r * .68, r * .68, w + .02, 7); h.rotateZ(Math.PI / 2); p.add(new THREE.Mesh(h, paint(0xb7bcc4, { flat: true }))); g.add(p); return p;
  });
  const pipe = new THREE.CylinderGeometry(.075, .09, .3, 12); pipe.rotateX(Math.PI / 2); add(pipe, paint(0xa9a39c), 0, .74, 2.1);
  g.exhaust = [0, .74, 2.22]; g.ground = .46;
  return g;
}

// Small boxy two-door rally car of the early eighties. Original design and livery; the front points to -z.
function buildRallyHatch(THREE, paint, ghost) {
  const g = new THREE.Group(), BODY = 0xf0ede3, TEAL = 0x12707a, SUN = 0xf4a81d, DARK = 0x17191d;
  const body = paint(BODY, { gloss: 50, flat: true }), teal = paint(TEAL, { gloss: 40, flat: true }), sun = paint(SUN, { gloss: 40, flat: true }), dark = paint(DARK), trim = paint(0x2a2d33, { gloss: 20 }), lamp = paint(0xfff6d8, { glow: true });
  const ext = new THREE.Group(); g.add(ext); g.fin = ext; // parts hidden in the onboard view
  const add = (geo, mat, x = 0, y = 0, z = 0, to = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  // side profile [z, y] extruded across the car
  const slab = (P, w) => { const s = new THREE.Shape(); P.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y)); const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); e.translate(0, 0, -w / 2); e.rotateY(Math.PI / 2); return e; };
  const bar = (a, b, r, mat, to = g) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), e = new THREE.CylinderGeometry(r, r, d.length(), 6), m = add(e, mat, 0, 0, 0, to); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const quad = (a, b, c, d, mat, to = g) => { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); e.setIndex([0, 1, 2, 0, 2, 3]); e.computeVertexNormals(); return add(e, mat, 0, 0, 0, to); };

  // lower body, with a stripe along the flanks and across the bonnet
  add(slab([[-1.82, .3], [-1.84, .6], [-1.74, .72], [-.74, .84], [-.72, .8], [1.25, .8], [1.3, .86], [1.76, .84], [1.82, .62], [1.8, .3], [1.5, .22], [-1.5, .22]], 1.46), body);
  for (const s of [-1, 1]) {
    add(slab([[-1.76, .5], [-1.76, .6], [1.8, .7], [1.8, .46], [.2, .46]], .012), teal, s * .735); add(slab([[-1.76, .44], [-1.76, .485], [.2, .445], [1.8, .445], [1.8, .4], [.2, .4]], .012), sun, s * .735);
    for (const z of [-1.15, 1.15]) { const a = new THREE.TorusGeometry(.345, .045, 5, 12, Math.PI); a.rotateY(Math.PI / 2); add(a, body, s * .735, .3, z); const k = new THREE.CylinderGeometry(.34, .34, .02, 18); k.rotateZ(Math.PI / 2); add(k, dark, s * .73, .3, z); add(box(.03, .26, .24), dark, s * .74, .2, z + .42, ext); }
    add(box(.05, .1, 1.7), trim, s * .735, .25, 0);
    add(box(.15, .1, .07), trim, s * .84, .93, -.5); add(box(.13, .08, .01), paint(0x9fb7c4), s * .84, .93, -.46); // door mirrors
    add(box(.02, .025, .13), trim, s * .742, .76, .32, ext);
  }
  quad([-.16, .728, -1.745], [.16, .728, -1.745], [.16, .848, -.745], [-.16, .848, -.745], teal); quad([.17, .728, -1.745], [.24, .728, -1.745], [.24, .848, -.745], [.17, .848, -.745], sun);
  add(box(1.5, .13, .12), trim, 0, .36, -1.83); add(box(1.5, .14, .12), trim, 0, .38, 1.82); add(box(1.24, .17, .02), dark, 0, .58, -1.845);
  const disc = (r, d) => { const c = new THREE.CylinderGeometry(r, r, d, 16); c.rotateX(Math.PI / 2); return c; };
  for (const x of [-.55, .55]) { add(disc(.085, .03), lamp, x, .58, -1.855); add(box(.24, .13, .02), paint(0xc81f1a), x, .66, 1.825); }
  for (const x of [-.42, -.15, .15, .42]) { add(disc(.105, .1), dark, x, .8, -1.83, ext); add(disc(.09, .02), lamp, x, .8, -1.885, ext); } // spot lamps
  add(box(.36, .1, .01), paint(0xffffff), 0, .56, 1.835);

  // cabin: pillars, roof, tailgate
  const Fb = s => [s * .66, .84, -.74], Ft = s => [s * .55, 1.3, -.26], Rt = s => [s * .55, 1.3, .98], Rb = s => [s * .67, .85, 1.52], Bt = s => [s * .565, 1.29, .42], Bb = s => [s * .69, .82, .46];
  for (const s of [-1, 1]) { bar(Fb(s), Ft(s), .024, body); bar(Rt(s), Rb(s), .05, body); bar(Bt(s), Bb(s), .04, body); bar(Ft(s), Rt(s), .03, body); bar([s * .7, .82, -.7], [s * .68, .84, 1.5], .025, trim);
    quad(Rt(s), [s * .56, 1.29, .8], [s * .68, .84, 1.12], Rb(s), paint(BODY, { gloss: 50, flat: true }), ext).material.side = 2; }
  add(box(1.12, .035, 1.26), body, 0, 1.318, .36); add(box(1.08, .012, 1.22), dark, 0, 1.296, .36); add(box(.2, .012, 1.24), teal, 0, 1.342, .36); add(box(1.1, .1, .02), sun, 0, 1.262, -.27, ext);
  add(box(1.1, .03, .22), body, 0, 1.33, 1.06, ext); bar(Ft(-1), Ft(1), .026, dark); bar(Fb(-1), Fb(1), .02, trim); bar(Rb(-1), Rb(1), .04, body);
  const pane = ghost ? paint(0) : new THREE.MeshPhongMaterial({ color: 0x5f7a86, transparent: true, opacity: .42, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false });
  g.glass = new THREE.Group(); g.add(g.glass);
  quad(Fb(-1), Fb(1), Ft(1), Ft(-1), pane, g.glass); quad(Rb(-1), Rb(1), Rt(1), Rt(-1), pane, g.glass); for (const s of [-1, 1]) quad(Fb(s), Ft(s), Rt(s), Rb(s), pane, g.glass);
  g.glass.children.forEach(m => m.renderOrder = 2);

  // interior: dash, steering wheel on the left, roll cage, crew
  add(box(1.36, .02, 2.0), dark, 0, .812, .3); add(slab([[-.72, .8], [-.72, .87], [-.5, .9], [-.42, .86], [-.42, .8]], 1.3), dark);
  add(slab([[-.46, .86], [-.52, .97], [-.36, .95], [-.34, .86]], .34), trim, -.32); const dial = add(disc(.03, .01), paint(0x1b5c4a, { glow: true }), -.32, .915, -.345); dial.rotation.x = -.2;
  for (const s of [-1, 1]) { bar([s * .66, .82, -.66], [s * .53, 1.28, -.2], .012, trim); bar([s * .53, 1.28, -.2], [s * .53, 1.28, .5], .012, trim); }
  add(box(.2, .05, .02), trim, 0, 1.235, -.2);
  const w = g.wheelRim = new THREE.Group(); w.position.set(-.32, .845, -.24); w.rotation.x = -.42; g.add(w);
  add(new THREE.TorusGeometry(.165, .017, 8, 26), trim, 0, 0, 0, w); add(box(.045, .022, .015), sun, 0, .165, .008, w); for (const a of [Math.PI / 2, Math.PI * 7 / 6, -Math.PI / 6]) { if (a == Math.PI / 2) continue; const m = add(box(.15, .035, .012), trim, Math.cos(a) * .08, Math.sin(a) * .08, 0, w); m.rotation.z = a; } add(box(.02, .15, .012), trim, 0, -.08, 0, w); add(disc(.032, .02), dark, 0, 0, 0, w);
  g.driver = new THREE.Group(); g.add(g.driver);
  for (const x of [-.32, .32]) { add(box(.4, .34, .24), paint(0x1d3b44), x, .92, .3, g.driver); add(new THREE.SphereGeometry(.13, 14, 10), x < 0 ? sun : body, x, 1.14, .24, g.driver); add(box(.19, .06, .05), dark, x, 1.15, .12, g.driver); add(box(.46, .5, .1), dark, x, .96, .47, g.driver); }

  g.W = [[-.68, -1.15], [.68, -1.15], [-.68, 1.15], [.68, 1.15]].map(([x, z]) => {
    const p = new THREE.Group(), r = .295; p.position.set(x, r, z);
    const t = new THREE.CylinderGeometry(r, r, .2, 20); t.rotateZ(Math.PI / 2); p.add(new THREE.Mesh(t, paint(0x1b1c20)));
    const h = new THREE.CylinderGeometry(r * .66, r * .66, .215, 8); h.rotateZ(Math.PI / 2); p.add(new THREE.Mesh(h, paint(0xd9d4c4, { flat: true }))); g.add(p); return p;
  });
  const pipe = new THREE.CylinderGeometry(.04, .045, .24, 10); pipe.rotateX(Math.PI / 2); add(pipe, paint(0xa9a39c), .45, .22, 1.86);
  g.exhaust = [.45, .24, 1.98];
  return g;
}

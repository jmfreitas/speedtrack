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

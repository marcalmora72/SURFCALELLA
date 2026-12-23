// Models low poly fets amb codi. Cada model és una sola malla amb color per vèrtex.
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

class Builder {
  constructor() { this.p = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const a = g.attributes.position.array, c = new THREE.Color(color);
    for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.c.push(c.r, c.g, c.b); }
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

// Pedra irregular: mou els vèrtexs iguals en bloc perquè no s'obrin esquerdes.
function stone(r, jitter = 0.25, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), a = g.attributes.position, seen = {};
  for (let i = 0; i < a.count; i++) {
    const k = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(3)).join();
    const f = seen[k] ??= 1 + (Math.random() - 0.5) * 2 * jitter;
    a.setXYZ(i, a.getX(i) * f, a.getY(i) * f, a.getZ(i) * f);
  }
  return g;
}

// Buc de barca: secció en planta amb proa, més estret a baix.
function hull(len, wid, hei) {
  const s = new THREE.Shape(), l = len / 2, w = wid / 2;
  s.moveTo(-l, 0); s.lineTo(-l * 0.72, w * 0.82); s.lineTo(0, w); s.lineTo(l * 0.6, w * 0.78); s.lineTo(l, 0);
  s.lineTo(l * 0.6, -w * 0.78); s.lineTo(0, -w); s.lineTo(-l * 0.72, -w * 0.82); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: hei, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) if (a.getY(i) < hei / 2) { a.setX(i, a.getX(i) * 0.78); a.setZ(i, a.getZ(i) * 0.55); }
    else a.setY(i, a.getY(i) + Math.abs(a.getX(i) / l) ** 2 * 0.35);
  return g;
}
function foamRing(b, r, color = '#ffffff') {
  const g = new THREE.RingGeometry(r * 0.9, r * 1.18, 14); g.rotateX(-Math.PI / 2);
  b.add(g, color, 0, 0.22, 0);
}
function boatBuilder(stripe) {
  return new Builder().add(hull(6.4, 2.5, 1.1), '#fdfaf2', 0, -0.25).add(hull(6.55, 2.6, 0.26), stripe, 0, 0.62)
    .add(hull(5.4, 1.9, 0.1), '#c98f55', 0, 0.86).add(box(1.7, 1, 1.4), '#fdfaf2', -0.9, 1.4, 0)
    .add(box(2, 0.14, 1.7), stripe, -0.9, 1.95, 0).add(box(0.5, 0.45, 1.45), '#24506b', -0.35, 1.5, 0)
    .add(box(0.3, 0.14, 1.8), '#8a5a30', 1.3, 1.05, 0);
}

const MODEL = {
  rock() {
    const b = new Builder(), t = pick(['#c58f62', '#b57b55', '#d1a274']);
    b.add(stone(2.1, 0.22), t, 0, 0.5, 0, 0, rnd(0, 6), 0, 1.1, 1.05, 1).add(stone(1.2, 0.25), '#a86f4d', 1.6, 0.2, 0.7).add(stone(0.95, 0.25), '#dcb588', -1.5, 0.3, 0.8);
    foamRing(b, 2.7); return b;
  },
  buoy() {
    const b = new Builder().add(cyl(0.85, 0.65, 0.8, 9), '#f0432f', 0, 0.3).add(cyl(0.42, 0.8, 0.9, 9), '#fff6ea', 0, 1.1)
      .add(cyl(0.12, 0.42, 0.8, 9), '#f0432f', 0, 1.9).add(ball(0.24, 0), '#ffd24a', 0, 2.4);
    foamRing(b, 0.95); return b;
  },
  boat() { return boatBuilder(pick(['#1d6fb8', '#e2492f', '#1f9a7a'])); },
  // Patí de vela català: dos bucs i una vela alta.
  patin() {
    const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.quadraticCurveTo(2.9, 1.2, 3, 1); sail.quadraticCurveTo(1.9, 4.6, 0, 7.2); sail.closePath();
    const b = new Builder().add(box(4.6, 0.42, 0.42), '#fff8ec', 0, 0.35, 0.8).add(box(4.6, 0.42, 0.42), '#fff8ec', 0, 0.35, -0.8);
    for (const x of [-1.4, -0.4, 0.6, 1.5]) b.add(box(0.2, 0.12, 2), '#c98f55', x, 0.62, 0);
    b.add(cyl(0.06, 0.09, 7.6, 6), '#c98f55', 0.7, 4.2, 0);
    const g = new THREE.ExtrudeGeometry(sail, { depth: 0.05, bevelEnabled: false });
    return b.add(g, '#fffdf6', 0.62, 0.95, 0.12, 0, Math.PI - 0.25, 0).add(box(1.5, 0.35, 0.09), '#f0533a', -0.25, 3.3, 0.3, 0, -0.25, 0);
  },
  container() {
    const c = pick(['#c8502f', '#2c6d9e', '#d9a02d']), b = new Builder().add(box(6, 2.3, 2.4), c, 0, 0.5, 0, 0.12, 0, 0.1);
    for (let i = -2.5; i <= 2.5; i += 0.72) b.add(box(0.22, 2.36, 2.5), new THREE.Color(c).multiplyScalar(0.78), i, 0.5 + i * 0.1, 0, 0.12, 0, 0.1);
    return b;
  },
  barrel() {
    const b = new Builder().add(cyl(0.7, 0.7, 1.7, 10), '#e07b2a', 0, 0.45, 0, 0, 0, Math.PI / 2);
    for (const x of [-0.5, 0, 0.5]) b.add(cyl(0.76, 0.76, 0.14, 10), '#4a3a30', x, 0.45, 0, 0, 0, Math.PI / 2);
    foamRing(b, 1.05); return b;
  },
  spout() {
    const b = new Builder();
    for (let i = 0; i < 11; i++) b.add(cyl(0.95 + i * i * 0.05, 0.8 + i * i * 0.042, 1.75, 9), i % 2 ? '#b9cbc8' : '#dce7e4', Math.sin(i * 0.7) * 0.5, i * 1.6 + 0.6, Math.cos(i * 0.7) * 0.4, 0, i, 0.06);
    foamRing(b, 2); foamRing(b, 2.8); return b;
  },
  lampboat() { return boatBuilder('#2b3f8f').add(cyl(0.07, 0.07, 2.4, 6), '#8a5a30', 2, 1.9, 0); },
  jelly() {
    const b = new Builder();
    for (const [x, z, s] of [[0, 0, 1], [1.2, 0.8, 0.7], [-1.1, 0.6, 0.62]]) {
      b.add(new THREE.SphereGeometry(0.85 * s, 9, 4, 0, 6.3, 0, 1.6), s === 1 ? '#ff7fd0' : '#8f9bff', x, 0.15, z);
      b.add(new THREE.SphereGeometry(0.5 * s, 7, 3, 0, 6.3, 0, 1.6), '#ffd9f3', x, 0.5 * s, z);
      for (let i = 0; i < 5; i++) b.add(box(0.07, 0.3, 0.07), '#ffd9f3', x + Math.cos(i * 1.26) * 0.7 * s, 0.12, z + Math.sin(i * 1.26) * 0.7 * s);
    }
    return b;
  },
  ramp() {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(5.6, 0); s.lineTo(5.6, 1.9); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 4.6, bevelEnabled: false }); g.translate(-2.8, 0, -2.3); g.rotateY(Math.PI / 2);
    const b = new Builder().add(g, '#c98f55', 0, 0.05);
    const tilt = Math.atan2(1.9, 5.6);
    for (let i = 0; i < 3; i++) for (const d of [-1, 1])
      b.add(box(1.7, 0.08, 0.42), '#fff3df', d * 0.62, 0.62 + i * 0.52, 1.35 - i * 1.55, tilt, d * -0.6, 0);
    for (const x of [-2.4, 2.4]) b.add(cyl(0.42, 0.42, 5.6, 8), '#f0533a', x, 0.15, 0, Math.PI / 2, 0, 0);
    return b;
  },
  shell() {
    const b = new Builder();
    for (let i = -3; i <= 3; i++) b.add(cyl(0.17, 0.05, 0.95, 5), i % 2 ? '#ffb52e' : '#ffe07a', Math.sin(i * 0.3) * 0.42, Math.cos(i * 0.3) * 0.42, 0, 0, 0, -i * 0.3);
    return b.add(box(0.42, 0.2, 0.2), '#ffb52e', 0, -0.1, 0);
  },
  heart() {
    const s = new THREE.Shape(); s.moveTo(0, -0.7); s.bezierCurveTo(-1.5, 0.35, -0.7, 1.15, 0, 0.45); s.bezierCurveTo(0.7, 1.15, 1.5, 0.35, 0, -0.7);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 5 });
    g.translate(0, 0, -0.17); return new Builder().add(g, '#ff3b4e');
  }
};

// hx, hz: mitja mida de xoc · top: alçada que cal superar per passar-hi per sobre
const SPEC = {
  rock: { hx: 2.4, hz: 2, top: 2.5, still: true }, buoy: { hx: 0.8, hz: 0.8, top: 2.1 }, boat: { hx: 3, hz: 1.2, top: 2, drift: 1.6 },
  patin: { hx: 2.2, hz: 1.1, top: 7.5, drift: 2.4 }, container: { hx: 3, hz: 1.4, top: 1.8 }, barrel: { hx: 0.95, hz: 0.8, top: 1.2, drift: 1 },
  spout: { hx: 1.8, hz: 1.6, top: 99, drift: 3, spin: 5 }, lampboat: { hx: 3, hz: 1.2, top: 2 }, jelly: { hx: 1.5, hz: 1, top: 0.9 },
  ramp: { hx: 2.5, hz: 2.6, top: 0 }, shell: { hx: 1.3, hz: 1.3, top: 2 }, heart: { hx: 1.4, hz: 1.4, top: 2 }
};

const geoCache = {};
function makeProp(type) {
  const list = geoCache[type] ??= Array.from({ length: ['rock', 'boat', 'container'].includes(type) ? 3 : 1 }, () => MODEL[type]().geo());
  const m = new THREE.Mesh(pick(list), ['jelly', 'shell', 'heart'].includes(type) ? GLOW : MAT);
  if (type === 'lampboat') {
    m.add(new THREE.Mesh(ball(0.42, 1), new THREE.MeshBasicMaterial({ color: '#fff0b0' })));
    m.children[0].position.set(2, 3.2, 0);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color: '#ffc861', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(9); halo.position.set(2, 3.1, 0); m.add(halo);
  }
  return m;
}
let haloTex;
function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(0.3, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return haloTex = new THREE.CanvasTexture(c);
}

// ---- Costa: trams que es reciclen a banda i banda ----
function pine(b, x, y, z, s) {
  b.add(cyl(0.22, 0.38, 4, 5), '#7a4c2e', x, y + 1.8 * s, z, 0, 0, rnd(-0.16, 0.16), s);
  b.add(stone(2.3, 0.14), '#2f7d4a', x, y + 4.4 * s, z, 0, rnd(0, 6), 0, s, s * 0.46, s);
  b.add(stone(1.6, 0.14), '#429a55', x + 0.7 * s, y + 5.2 * s, z, 0, rnd(0, 6), 0, s, s * 0.45, s);
}
function house(b, x, y, z, s) {
  const h = rnd(3.4, 5.4);
  b.add(box(4, h, 4), pick(['#fffaf0', '#fff1dc', '#ffe0bf']), x, y + h / 2 * s, z, 0, 0, 0, s);
  b.add(cyl(0.1, 3.2, 1.5, 4), '#d8683c', x, y + (h + 0.7) * s, z, 0, Math.PI / 4, 0, s);
  for (const dz of [-1, 1]) b.add(box(0.12, 1, 0.75), '#2a78a8', x - Math.sign(x) * 2.03 * s, y + h * 0.6 * s, z + dz * s, 0, 0, 0, s);
  b.add(box(0.12, 1.6, 0.9), '#2a78a8', x - Math.sign(x) * 2.03 * s, y + 0.8 * s, z, 0, 0, 0, s);
}
// side: -1 esquerra, 1 dreta
function coastGeo(kind, side) {
  const b = new Builder(), rockC = ['#cf9a6a', '#c0855a', '#dcb081', '#b4774f'];
  if (kind === 'gap') { for (let i = 0; i < 4; i++) b.add(stone(rnd(1.5, 3.5), 0.3), pick(rockC), side * rnd(48, 66), 0, rnd(-26, 26)); return b.geo(); }
  const tall = kind === 'cliff' ? rnd(13, 20) : kind === 'light' ? 9 : 4.5;
  for (let i = 0; i < 6; i++) {
    const z = -27 + i * 11, h = tall * rnd(0.75, 1.15);
    b.add(stone(10, 0.2), pick(rockC), side * rnd(63, 68), h * 0.22, z, 0, rnd(0, 6), 0, 1, h / 11, 0.95);
    b.add(stone(5, 0.25), pick(rockC), side * rnd(53, 57), 0, z + rnd(-4, 4), 0, rnd(0, 6), 0, 1, rnd(0.5, 0.9), 1);
    if (kind === 'cliff') { b.add(stone(8.5, 0.12), '#5da35c', side * 68, h * 0.95, z, 0, rnd(0, 6), 0, 1, 0.34, 1); if (Math.random() < 0.85) pine(b, side * rnd(62, 68), h * 1.05, z + rnd(-3, 3), rnd(1, 1.6)); }
  }
  if (kind === 'village') {
    b.add(box(24, 3, 60), '#e7c99b', side * 74, 2.6, 0);
    for (let i = 0; i < 9; i++) house(b, side * (66 + (i % 2) * 8), 3.6 + (i % 2) * 2, -25 + i * 6.2, rnd(1.05, 1.4));
    b.add(box(4, 13, 4), '#fff1dc', side * 80, 10, 4).add(cyl(0.1, 3.4, 4, 4), '#d8683c', side * 80, 18.4, 4, 0, Math.PI / 4, 0);
  }
  if (kind === 'light') {
    b.add(cyl(1.7, 2.6, 13, 10), '#fffaf0', side * 62, 13, 0);
    for (const y of [10, 15]) b.add(cyl(2.12 - (y - 10) * 0.07, 2.26 - (y - 10) * 0.07, 2, 10), '#e2492f', side * 62, y, 0);
    b.add(cyl(2.4, 2.4, 0.5, 10), '#33424f', side * 62, 19.7, 0).add(cyl(1.2, 1.2, 1.9, 8), '#fff3b0', side * 62, 20.8, 0).add(cyl(0.1, 1.8, 1.4, 10), '#e2492f', side * 62, 22.4, 0);
    pine(b, side * 66, 8, 12, 1.2);
  }
  return b.geo();
}
class Coast {
  constructor(scene) {
    this.items = []; this.len = 62; this.count = 7;
    const kinds = ['cliff', 'village', 'cliff', 'light', 'gap', 'cliff', 'gap'];
    for (const side of [-1, 1]) kinds.forEach((k, i) => {
      const kind = side > 0 ? kinds[(i + 3) % 7] : k, m = new THREE.Mesh(coastGeo(kind, side), MAT);
      m.position.z = 40 - i * this.len; scene.add(m); const it = { m, home: m.position.z };
      if (kind === 'light') {
        const g = new THREE.ConeGeometry(7, 70, 12, 1, true); g.translate(0, -35, 0); g.rotateZ(Math.PI / 2);
        it.beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
        it.beam.position.set(side * 62, 20.8, 0); m.add(it.beam);
      }
      this.items.push(it);
    });
  }
  reset() { for (const i of this.items) i.m.position.z = i.home; }
  update(z, night, t) {
    for (const i of this.items) {
      while (i.m.position.z > z + 70) i.m.position.z -= this.len * this.count;
      if (i.beam) { i.beam.visible = night > 0.02; i.beam.material.opacity = night * 0.08; i.beam.rotation.y = t * 0.9; }
    }
  }
}

// ---- Gavines i núvols ----
function makeGulls(scene) {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.35, 1.7, 0.1, 0.25], 3)); wing.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), list = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), l = new THREE.Mesh(wing, mat), r = new THREE.Mesh(wing, mat); r.scale.x = -1;
    g.add(l, r, new THREE.Mesh(new Builder().add(ball(0.3, 0), '#ffffff', 0, 0, 0, 0, 0, 0, 0.8, 0.8, 2).geo(), mat));
    scene.add(g); list.push({ g, l, r, x: rnd(-26, 26), y: rnd(9, 15), d: rnd(35, 95), p: rnd(0, 6) });
  }
  return (z, t) => list.forEach(o => {
    const f = Math.sin(t * 6 + o.p) * 0.5 * (0.4 + 0.6 * Math.max(0, Math.sin(t * 0.6 + o.p)));
    o.l.rotation.z = f + 0.15; o.r.rotation.z = -f - 0.15;
    o.g.position.set(o.x + Math.sin(t * 0.3 + o.p) * 9, o.y + Math.sin(t * 0.7 + o.p), z - o.d); o.g.rotation.y = Math.cos(t * 0.3 + o.p) * -0.5;
  });
}
function makeClouds(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), list = [];
  for (let i = 0; i < 9; i++) {
    const b = new Builder(); for (let j = 0; j < 5; j++) b.add(stone(rnd(9, 17), 0.12), '#fff', (j - 2) * 15, rnd(0, 4), rnd(-5, 5), 0, 0, 0, 1, 0.42, 0.6);
    const m = new THREE.Mesh(b.geo(), mat); const a = -1.25 + i * 0.31 + rnd(-0.08, 0.08);
    scene.add(m); list.push({ m, x: Math.sin(a) * 520, y: rnd(75, 190), z: -Math.cos(a) * 520, r: -a }); m.rotation.y = -a;
  }
  return { mat, update(cam) { list.forEach(o => o.m.position.set(cam.x + o.x, o.y, cam.z + o.z)); } };
}

// ---- Surfista ----
const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
class Surfer {
  constructor() {
    this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.body = new THREE.Group();
    this.pivot.position.y = 0.95; this.body.position.y = -0.95; this.root.add(this.pivot); this.pivot.add(this.body);
    this.limbs = {}; this.pose = { crouch: 0.3, grab: 0, air: 0, lean: 0, fall: 0 };
  }
  part(color) { return new THREE.MeshLambertMaterial({ color, flatShading: true }); }
  dress(s, b) {
    this.body.clear();
    const shape = new THREE.Shape(); shape.moveTo(0, 1.55); shape.bezierCurveTo(0.42, 1.1, 0.44, 0.4, 0.4, -0.5); shape.quadraticCurveTo(0.36, -1.15, 0.16, -1.3);
    shape.lineTo(0, -1.15); shape.lineTo(-0.16, -1.3); shape.quadraticCurveTo(-0.36, -1.15, -0.4, -0.5); shape.bezierCurveTo(-0.44, 0.4, -0.42, 1.1, 0, 1.55);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 7 }); g.rotateX(-Math.PI / 2);
    const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); a.setY(i, a.getY(i) + (z < -0.8 ? ((-z - 0.8) ** 2) * 0.55 : 0)); }
    const bb = new Builder().add(g, b.a).add(box(0.12, 0.02, 2.2), b.b, 0, 0.135, 0.1).add(box(0.74, 0.02, 0.16), b.b, 0, 0.136, -0.62).add(box(0.74, 0.02, 0.16), b.b, 0, 0.136, 0.8);
    for (const x of [-0.2, 0.2]) bb.add(box(0.04, 0.3, 0.26), b.b, x, -0.14, 0.95, 0.3, 0, 0);
    this.board = new THREE.Mesh(bb.geo(), b.id === 'fanal' ? GLOW : MAT); this.body.add(this.board);
    const suit = this.part(s.suit), skin = this.part(s.skin), trim = this.part(s.suit2), limb = (n, r, m) => {
      const k = new THREE.Mesh(cyl(r * 0.85, r, 1, 7), m); this.limbs[n] = k; this.body.add(k);
    };
    const old = s.hat === 'helmet';
    limb('th1', 0.15, suit); limb('th2', 0.15, suit); limb('sh1', 0.11, old ? suit : skin); limb('sh2', 0.11, old ? suit : skin);
    limb('ua1', 0.095, suit); limb('ua2', 0.095, suit); limb('fa1', 0.075, skin); limb('fa2', 0.075, skin); limb('neck', 0.09, skin);
    this.torso = new THREE.Mesh(new Builder().add(cyl(0.27, 0.2, 0.62, 8), s.suit, 0, 0.3, 0, 0, 0, 0, 0.78, 1, 1.12).add(cyl(0.275, 0.262, 0.12, 8), s.suit2, 0, 0.44, 0, 0, 0, 0, 0.8, 1, 1.13).geo(), MAT);
    this.body.add(this.torso);
    this.feet = [-1, 1].map(() => { const f = new THREE.Mesh(box(0.34, 0.1, 0.16), old ? trim : skin); this.body.add(f); return f; });
    const h = new Builder(); if (!old) h.add(ball(0.23, 1), s.skin).add(box(0.05, 0.06, 0.05), s.skin, 0, -0.02, -0.23);
    if (!old) for (const x of [-0.09, 0.09]) h.add(box(0.045, 0.06, 0.03), '#1b1b22', x, 0.04, -0.205);
    if (s.hat === 'ponytail') h.add(ball(0.25, 1), s.hair, 0, 0.06, 0.05, 0, 0, 0, 1, 0.92, 0.95).add(stone(0.15, 0.1), s.hair, 0, 0.06, 0.33).add(cyl(0.11, 0.03, 0.42, 6), s.hair, 0, -0.1, 0.42, 0.5, 0, 0);
    if (s.hat === 'barretina') h.add(ball(0.24, 1), s.hair, 0, 0.02, 0.06).add(cyl(0.25, 0.255, 0.1, 9), '#1c1c1c', 0, 0.13, 0).add(cyl(0.17, 0.25, 0.26, 9), '#d8232a', 0, 0.3, 0.01).add(cyl(0.08, 0.17, 0.3, 8), '#d8232a', 0, 0.42, 0.14, 1, 0, 0).add(ball(0.09, 0), '#d8232a', 0, 0.36, 0.34);
    if (s.hat === 'cap') { h.add(new THREE.SphereGeometry(0.255, 10, 5, 0, 6.3, 0, 1.6), '#ff86b0', 0, 0.02, 0.02); for (let i = 0; i < 7; i++) h.add(ball(0.065, 0), i % 2 ? '#fff' : '#ffe36b', Math.cos(i * 0.9) * 0.2, 0.2, Math.sin(i * 0.9) * 0.2); }
    if (old) h.add(ball(0.32, 1), '#c98a3c').add(cyl(0.34, 0.38, 0.14, 10), '#9c6526', 0, -0.26, 0).add(cyl(0.17, 0.17, 0.12, 10), '#ffd58a', 0, 0.02, -0.29, Math.PI / 2).add(cyl(0.125, 0.125, 0.14, 10), '#17424f', 0, 0.02, -0.3, Math.PI / 2).add(cyl(0.1, 0.1, 0.7, 8), '#ffd58a', 0, 0.04, 0, 0, 0, Math.PI / 2).add(cyl(0.08, 0.08, 0.16, 6), '#9c6526', 0, 0.36, 0);
    this.head = new THREE.Mesh(h.geo(), MAT); this.body.add(this.head);
  }
  set(n, a, b) {
    const m = this.limbs[n]; _d.subVectors(b, a); const l = _d.length(); m.scale.set(1, l, 1);
    m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(l || 1));
  }
  // Tota la postura surt de quatre valors: ajupit, agafada, aire i inclinació.
  animate(t) {
    const p = this.pose, V = (x, y, z) => new THREE.Vector3(x, y, z), c = clamp(p.crouch + p.grab * 0.55, 0, 1.1);
    const hip = V(-0.12 - c * 0.1, 0.98 - c * 0.36, 0.1), lean = 0.12 + c * 0.42, tl = 0.6;
    const chest = V(hip.x + Math.sin(lean) * tl, hip.y + Math.cos(lean) * tl, hip.z - 0.08);
    const f1 = V(0.02, 0.22, -0.52), f2 = V(0.02, 0.22, 0.6), w = Math.sin(t * 7) * 0.05;
    const h1 = V(hip.x, hip.y, hip.z - 0.12), h2 = V(hip.x, hip.y, hip.z + 0.12);
    const k1 = f1.clone().add(h1).multiplyScalar(0.5).add(V(0.16 + c * 0.22, 0.05, -0.08)), k2 = f2.clone().add(h2).multiplyScalar(0.5).add(V(0.16 + c * 0.22, 0.05, 0.1));
    this.set('th1', h1, k1); this.set('sh1', k1, f1); this.set('th2', h2, k2); this.set('sh2', k2, f2);
    this.feet[0].position.set(0.08, 0.19, -0.52); this.feet[1].position.set(0.08, 0.19, 0.6);
    this.torso.position.copy(hip); this.torso.rotation.set(0.08, 0, -lean);
    const s1 = chest.clone().add(V(0, -0.06, -0.26)), s2 = chest.clone().add(V(0, -0.06, 0.26));
    const up = p.air * 0.32 + p.fall * 0.5;
    const n1 = V(0.3, chest.y - 0.12 + up + w - p.lean * 0.3, -0.95).lerp(V(0.36, 0.26, -0.1), p.grab);
    const n2 = V(-0.08, chest.y + 0.05 + up - w + p.lean * 0.3 + p.grab * 0.35, 0.98);
    const e1 = s1.clone().add(n1).multiplyScalar(0.5).add(V(0.05, -0.1, 0)), e2 = s2.clone().add(n2).multiplyScalar(0.5).add(V(0.03, -0.1, 0));
    this.set('ua1', s1, e1); this.set('fa1', e1, n1); this.set('ua2', s2, e2); this.set('fa2', e2, n2);
    const hd = chest.clone().add(V(0.05, 0.3, -0.03)); this.set('neck', chest, hd); this.head.position.copy(hd); this.head.rotation.set(0, p.look || -0.15, -p.lean * 0.2);
  }
}

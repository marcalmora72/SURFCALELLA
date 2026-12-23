// Bucle del joc: entrada, física, obstacles, càmera i zones.
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio || 1, 1.75);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1500);
scene.fog = new THREE.Fog('#fff', FOG_NEAR, FOG_FAR);
const hemi = new THREE.HemisphereLight('#fff', '#888', 0.6), sun = new THREE.DirectionalLight('#fff', 1);
scene.add(hemi, sun, sun.target);
const ocean = makeOcean(), sky = makeSky(), wake = makeWake(), spray = makeSpray(), rain = makeRain();
scene.add(ocean, sky, wake.mesh, spray.mesh, rain.mesh);
const coast = new Coast(scene), gulls = makeGulls(scene), clouds = makeClouds(scene), surfer = new Surfer();
scene.add(surfer.root);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#04202e', transparent: true, opacity: 0.4, depthWrite: false }));
scene.add(shadow);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Partida desada (només en aquest navegador) ----
const SAVE_KEY = 'garbinada-1';
const save = { shells: 0, best: 0, bestDist: 0, surfers: ['mar'], boards: ['suro'], surfer: 'mar', board: 'suro', muted: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { /* sense emmagatzematge: es juga igual */ }
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* idem */ } };
const boardOf = id => BOARDS.find(b => b.id === id) || BOARDS[0], surferOf = id => SURFERS.find(s => s.id === id) || SURFERS[0];

// ---- Entrada ----
const input = { x: 0, y: 0, jump: false, jumpHit: false, boost: false }, keys = {}, stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'jump', ShiftLeft: 'boost', ShiftRight: 'boost' };
const touchBtn = { jump: false, boost: false };
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat) return ui.toggleMute();
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) return G.state === 'play' ? pause() : G.state === 'pause' ? resume() : ui.back();
  const k = KEYMAP[e.code]; if (!k || G.state !== 'play') return;
  e.preventDefault(); if (k === 'jump' && !keys.jump) input.jumpHit = true; keys[k] = true;
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
canvas.addEventListener('pointerdown', e => {
  if (G.state !== 'play' || stick.id !== null) return;
  stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.x = stick.y = 0;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* punter sintètic */ }
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return; const R = 52;
  let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0;
  // Si el dit s'allunya, el centre el segueix: així girar a l'altra banda és immediat.
  if (Math.abs(dx) > R) { stick.x0 += dx - Math.sign(dx) * R; dx = Math.sign(dx) * R; }
  if (Math.abs(dy) > R) { stick.y0 += dy - Math.sign(dy) * R; dy = Math.sign(dy) * R; }
  stick.x = dx / R; stick.y = dy / R;
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } });
for (const [id, k] of [['bJump', 'jump'], ['bBoost', 'boost']]) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); touchBtn[k] = true; if (k === 'jump') input.jumpHit = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch { /* idem */ } });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { touchBtn[k] = false; el.classList.remove('on'); });
}
function clearInput() { for (const k in keys) keys[k] = false; touchBtn.jump = touchBtn.boost = input.jumpHit = false; stick.id = null; stick.x = stick.y = 0; }
function readInput() {
  const dead = v => Math.abs(v) < 0.16 ? 0 : v;
  input.x = clamp((keys.r ? 1 : 0) - (keys.l ? 1 : 0) + dead(stick.x), -1, 1);
  input.y = clamp((keys.u ? 1 : 0) - (keys.d ? 1 : 0) - dead(stick.y) * (Math.abs(stick.y) > 0.45 ? 1 : 0), -1, 1);
  input.jump = !!keys.jump || touchBtn.jump; input.boost = !!keys.boost || touchBtn.boost;
}

// ---- Estat ----
const G = { state: 'menu', t: 0 }, combo = new Combo(TUNING.comboTime), props = [], pools = {};
const P = {};
function resetPlayer() {
  Object.assign(P, { x: 0, y: 1, z: 0, vx: 0, vy: 0, speed: TUNING.speedStart, air: false, trick: false, airTime: 0, spin: 0, flip: 0, spinDir: 0, flipDir: 0, grab: 0, lastSurf: null, surfV: 0, coyote: 0, yaw: 0, roll: 0, pitch: 0, inv: 0, fall: 0, squash: 0 });
}
resetPlayer();
function dressUp(s = save.surfer, b = save.board) { surfer.dress(surferOf(s), boardOf(b)); }

function clearProps() { while (props.length) drop(props.length - 1); }
function drop(i) { const o = props[i]; o.m.visible = false; (pools[o.type] ??= []).push(o.m); props.splice(i, 1); }
function put(type, x, dist, lift = 0) {
  const pool = pools[type] ??= []; const m = pool.length ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0] : makeProp(type);
  if (!m.parent) scene.add(m); m.visible = true; m.rotation.set(0, 0, 0); m.scale.setScalar(1);
  props.push({ type, m, x, base: x, z: -dist, lift, ph: Math.random() * 6, spec: SPEC[type], passed: false, hit: false, turn: type === 'rock' ? Math.random() * 6 : ['boat', 'patin', 'container', 'lampboat'].includes(type) ? rnd(-0.15, 0.15) : 0 });
}

// Cada fila deixa sempre un carril lliure, i el carril lliure només es mou d'un en un.
const LANES = [-21, -14, -7, 0, 7, 14, 21];
function spawnRow() {
  const d = G.nextRow, zone = ZONES[zoneAt(d, TUNING, ZONES.length).index], hard = clamp(d / 5000, 0, 1);
  G.row++; G.safe = clamp(G.safe + pick([-1, 0, 1]), 0, 6);
  if (G.row % 6 === 0) {
    put('ramp', LANES[G.safe], d);
    for (let i = 0; i < 7; i++) put('shell', LANES[G.safe], d + 8 + i * 5.2, 2.6 + Math.sin((i + 0.6) / 7.2 * Math.PI) * 4);
    const w = LANES.filter((_, i) => Math.abs(i - G.safe) > 0); for (let i = 0; i < 2; i++) put(pick(zone.obstacles), w.splice(Math.floor(Math.random() * w.length), 1)[0], d + 12);
    G.nextRow += 62; return;
  }
  const free = LANES.map((_, i) => i).filter(i => i !== G.safe), n = 1 + (Math.random() < 0.45 + hard * 0.5 ? 1 : 0) + (Math.random() < hard * 0.8 ? 1 : 0) + (d > 400 && Math.random() < 0.3 ? 1 : 0);
  // Sovint un obstacle queda al costat del carril lliure: convida a fregar-lo.
  for (let i = 0; i < n; i++) {
    let k = Math.floor(Math.random() * free.length);
    if (i === 0 && Math.random() < 0.6) { const j = free.indexOf(G.safe + pick([-1, 1])); if (j >= 0) k = j; }
    put(pick(zone.obstacles), LANES[free.splice(k, 1)[0]], d + rnd(-3, 3));
  }
  if (G.row % 23 === 11) put('heart', LANES[G.safe], d);
  else if (Math.random() < 0.5) for (let i = 0; i < 4; i++) put('shell', LANES[G.safe], d - 6 + i * 4, 1.1);
  G.nextRow += lerp(TUNING.rowGapStart, TUNING.rowGapMin, hard);
}

function newGame() {
  clearProps(); resetPlayer(); wake.reset(); coast.reset(); combo.clear(); clearInput();
  Object.assign(G, { state: 'play', score: 0, dist: 0, lives: TUNING.lives, energy: boardOf(save.board).energy ?? TUNING.energyStart, shells: 0, nextRow: 135, row: 0, safe: 3, zone: -1, run: 0, tricks: 0, over: 0, shellRun: 0, flash: 3, hintAt: 0 });
  sound.start(); ui.show('play'); canvas.focus();
}
function toMenu() { clearProps(); resetPlayer(); wake.reset(); coast.reset(); clearInput(); G.state = 'menu'; G.dist = 0; G.zone = -1; dressUp(); ui.show('menu'); }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; clearInput(); ui.show('pause'); }
function resume() { G.state = 'play'; ui.show('play'); canvas.focus(); }
addEventListener('blur', pause); document.addEventListener('visibilitychange', () => document.hidden && pause());

function addTrick(points, name, step = 1) { combo.add(points, step); ui.pop(name, points); }
function crash() {
  if (P.inv > 0 || P.fall > 0) return;
  G.lives--; combo.clear(); P.fall = 1.05; P.inv = 1.05 + TUNING.invulnerable; P.speed *= 0.35; P.trick = false; P.shake = 0.5;
  sound.crash(); spray.burst(46, P.x, P.y + 0.5, P.z, -P.speed * 0.4, 8, env.uFoam.value, 0.42); ui.hurt();
  if (G.lives <= 0) G.over = 1.4;
}
function launch(v, trick) { P.air = true; P.vy = v; P.airTime = 0; P.trick = trick; P.spin = P.flip = P.grab = P.spinDir = P.flipDir = 0; }

function stepPlayer(dt) {
  const B = boardOf(save.board), T = TUNING, playing = G.state === 'play';
  let ix = input.x, iy = input.y;
  if (!playing) { ix = Math.sin(G.t * 0.55) * 0.35 - P.x * 0.05; iy = 0; }
  if (P.fall > 0) { ix = iy = 0; }
  // Velocitat
  const boosting = playing && input.boost && G.energy > 0 && P.fall <= 0;
  if (boosting && !P.boosting) sound.boost(); P.boosting = boosting;
  if (boosting) G.energy = Math.max(0, G.energy - T.boostDrain * dt);
  let target = (playing ? Math.min(T.speedMax, T.speedStart + G.dist * T.speedPerMeter) : 17) * B.speed + (boosting ? T.boostSpeed : 0);
  if (!P.air) target *= 1 + iy * (iy > 0 ? 0.12 : 0.3); if (P.fall > 0) target = 7;
  P.speed += (target - P.speed) * Math.min(1, dt * (P.fall > 0 ? 3 : 1.7));
  const steering = !(P.air && P.trick);
  if (steering) P.vx += (ix * T.steerSpeed * B.turn - P.vx) * Math.min(1, dt * T.steerResponse * (P.air ? 0.35 : 1));
  else P.vx *= 1 - dt * 0.5;
  P.x += P.vx * dt; if (Math.abs(P.x) > T.halfWidth) { P.x = Math.sign(P.x) * T.halfWidth; P.vx = 0; }
  P.z -= P.speed * dt; if (playing) G.dist = -P.z;
  // Superfície i velocitat vertical que dona l'onada
  const surf = swell(P.x, P.z); const sv = P.lastSurf === null ? 0 : (surf - P.lastSurf) / dt, acc = (sv - P.surfV) / dt; P.lastSurf = surf;
  P.coyote -= dt;
  if (!P.air) {
    P.y = surf; P.vy = sv;
    if (acc < -T.stickAccel && P.surfV > 2.2 && P.fall <= 0 && playing) { launch(P.surfV * 0.9, false); P.coyote = T.coyote; }
  }
  if (playing && input.jumpHit && P.fall <= 0 && (!P.air || (!P.trick && P.coyote > 0))) {
    const crest = crestness(P.x, P.z) > 0.8, v = (T.jump + (crest ? T.crestBonus : 0) + Math.max(0, P.vy) * 0.45) * B.air;
    launch(v, true); sound.jump(); spray.burst(14, P.x, P.y + 0.2, P.z, -P.speed * 0.7, 4, env.uFoam.value);
    if (crest) { ui.pop('Cresta perfecta', T.points.crest); combo.add(T.points.crest, 0.5); }
    ui.did('jump');
  }
  if (P.air) {
    P.airTime += dt; P.vy -= T.gravity * dt; P.y += P.vy * dt;
    if (P.trick) {
      const TAU = Math.PI * 2;
      if (ix && P.airTime > 0.08) { P.spin -= ix * T.spinRate * dt; P.spinDir = -Math.sign(ix); }
      else { const g = nearestTurn(P.spin + P.spinDir * 0.7, Math.PI); P.spin += clamp(g - P.spin, -T.alignRate * dt, T.alignRate * dt); }
      if (iy && P.airTime > 0.08) { P.flip -= iy * T.flipRate * dt; P.flipDir = -Math.sign(iy); }
      else { const g = nearestTurn(P.flip + P.flipDir * 1.2, TAU); P.flip += clamp(g - P.flip, -T.alignRate * dt, T.alignRate * dt); }
      if (input.jump && P.airTime > 0.25) P.grab += dt;
    }
    if (P.y <= surf && P.vy < sv) {
      const hard = clamp((sv - P.vy) / 18, 0, 1); P.air = false; P.y = surf; P.squash = 0.25 + hard * 0.7;
      spray.burst(8 + Math.round(hard * 26), P.x, P.y + 0.1, P.z, -P.speed * 0.6, 3 + hard * 4, env.uFoam.value); sound.land(hard);
      if (P.trick && playing) {
        const r = judgeLanding(P.spin, P.flip, P.grab, T);
        if (!r.ok) crash();
        else if (!r.clean) { P.speed *= 0.6; combo.clear(); ui.pop('Aterratge torçat', 0); }
        else if (r.points) { addTrick(r.points, r.names.join(' + '), r.names.length); G.tricks++; G.energy = Math.min(1, G.energy + r.points / 1800); sound.trick(); ui.did('trick'); }
      }
      P.spin = Math.atan2(Math.sin(P.spin), Math.cos(P.spin)); P.flip = 0; P.trick = false;
    }
  }
  P.surfV = sv; input.jumpHit = false;
  if (!P.air) { P.spin *= Math.max(0, 1 - dt * 9); P.grab = 0; }
  if (P.fall > 0) P.fall -= dt; if (P.inv > 0) P.inv -= dt; P.squash *= Math.max(0, 1 - dt * 5);
}

function stepProps(dt) {
  for (let i = props.length - 1; i >= 0; i--) {
    const o = props[i], s = o.spec, dz = o.z - P.z;
    if (dz > 16) { drop(i); continue; }
    if (s.drift) o.x = o.base + Math.sin(G.t * 0.7 + o.ph) * s.drift;
    const dx = Math.abs(o.x - P.x), inside = dx < s.hx + 0.42 && Math.abs(dz) < s.hz + 0.8;
    const base = s.still ? sea.amp * 0.18 : swell(o.x, o.z), h = P.y - base;
    if (o.type === 'shell' || o.type === 'heart') {
      if (dx < s.hx && Math.abs(dz) < 1.4 && Math.abs(h + 0.9 - o.lift) < s.top) {
        if (o.type === 'heart') { G.lives = Math.min(TUNING.lives, G.lives + 1); sound.heart(); ui.pop('Una vida més', 0); }
        else { G.shells++; G.score += TUNING.points.shell; G.shellRun = G.t - G.shellAt < 0.7 ? G.shellRun + 1 : 0; G.shellAt = G.t; G.energy = Math.min(1, G.energy + 0.012); combo.touch(0.4); sound.shell(G.shellRun); }
        spray.burst(6, o.x, base + o.lift, o.z, -P.speed * 0.8, 3, o.type === 'heart' ? '#ff3b4e' : '#ffd24a', 0.2); drop(i);
      }
      continue;
    }
    if (o.type === 'ramp') {
      if (inside && !o.hit && P.fall <= 0 && h < 1.8) { o.hit = true; P.y += 1.4; launch(TUNING.rampJump * boardOf(save.board).air, true); sound.jump(); ui.did('jump'); }
      continue;
    }
    if (inside && h < s.top && P.inv <= 0 && !o.hit) { o.hit = true; crash(); }
    if (!o.passed && dz > s.hz + 0.8) {
      o.passed = true; const gap = dx - s.hx - 0.42;
      if (o.hit || P.inv > 0) continue;
      if (gap < 0) addTrick(TUNING.points.over, 'Per sobre', 1); else if (gap < 1.5 && !P.air) addTrick(TUNING.points.near, 'Fregada', 0.5);
      G.energy = Math.min(1, G.energy + (gap < 1.5 ? 0.05 : 0));
    }
  }
}

function step(dt) {
  G.t += dt; sea.time += dt; readInput(); stepPlayer(dt);
  if (G.state !== 'play') return;
  G.run += dt; while (G.nextRow < G.dist + TUNING.spawnAhead) spawnRow();
  stepProps(dt); G.score += P.speed * dt * (P.fall > 0 ? 0 : 1);
  const banked = combo.tick(dt, P.air); if (banked) { G.score += banked; ui.bank(banked); sound.bank(); }
  if (G.over > 0 && (G.over -= dt) <= 0) finish();
}
function finish() {
  G.state = 'over'; G.score = Math.round(G.score); const record = G.score > save.best;
  save.best = Math.max(save.best, G.score); save.bestDist = Math.max(save.bestDist, Math.round(G.dist)); save.shells += G.shells; store(); ui.over(record);
}

// ---- Aspecte segons la zona ----
const ZC = ZONES.map(z => { const o = {}; for (const k of ['top', 'hor', 'deep', 'mid', 'crest', 'foam', 'light', 'sky', 'ground', 'orb']) o[k] = new THREE.Color(z[k]); return o; });
let flash = 0, nextFlash = 3, rainNow = 0, glowNow = 0;
function applyZone(dt) {
  const z = zoneAt(G.dist || 0, TUNING, ZONES.length), a = ZONES[z.index], b = ZONES[z.next], m = smooth(z.mix), A = ZC[z.index], B = ZC[z.next];
  const mixC = (t, k) => t.copy(A[k]).lerp(B[k], m), mixN = k => lerp(a[k], b[k], m);
  mixC(env.uTop.value, 'top'); mixC(env.uHor.value, 'hor'); mixC(env.uDeep.value, 'deep'); mixC(env.uMid.value, 'mid'); mixC(env.uCrest.value, 'crest'); mixC(env.uFoam.value, 'foam'); mixC(env.uOrb.value, 'orb');
  mixC(sun.color, 'light'); mixC(hemi.color, 'sky'); mixC(hemi.groundColor, 'ground'); scene.fog.color.copy(env.uHor.value);
  sea.amp = mixN('amp'); rainNow = mixN('rain'); glowNow = mixN('glow'); env.uStars.value = mixN('stars'); env.uGlow.value = glowNow;
  env.uSun.value.set(0.34, mixN('sunY'), -1).normalize();
  if (rainNow > 0.6 && (nextFlash -= dt) < 0) { flash = calm ? 0.15 : 0.8; nextFlash = rnd(4, 9); setTimeout(() => G.state === 'play' && sound.thunder(), 500); }
  flash *= Math.exp(-dt * 5); env.uFlash.value = flash; sun.intensity = mixN('lightI') + flash; hemi.intensity = mixN('hemiI') + flash * 0.6;
  clouds.mat.color.copy(env.uHor.value).lerp(env.uTop.value, rainNow * 0.45 + glowNow * 0.55); if (!rainNow) clouds.mat.color.lerp(new THREE.Color('#fff'), 0.55 * (1 - glowNow));
  if (G.state === 'play' && G.zone !== z.index) { const first = G.zone < 0; G.zone = z.index; ui.zone(a, z.lap); if (!first) sound.zone(); }
}

// ---- Dibuix ----
const cam = { x: 0, y: 5, z: 10, fov: 62, ox: 0, oy: 0, k: 1 }; let W = 1, H = 1;
function resize() {
  W = innerWidth; H = innerHeight; renderer.setPixelRatio(pixelRatio); renderer.setSize(W, H, false); camera.aspect = W / H;
  spray.mesh.material.uniforms.uScale.value = H * pixelRatio * 0.9;
}
addEventListener('resize', resize);

function draw(dt) {
  applyZone(dt); env.uTime.value = sea.time; env.uAmp.value = sea.amp;
  const playing = G.state !== 'menu', cell = ocean.userData.cell;
  ocean.position.z = Math.round(P.z / cell) * cell;
  // Surfista
  const r = surfer.root, e = 0.8, sx = (swell(P.x + e, P.z) - swell(P.x - e, P.z)) / (2 * e), sz = (swell(P.x, P.z + e) - swell(P.x, P.z - e)) / (2 * e);
  const f = Math.min(1, dt * 11);
  P.pitch += ((P.air ? clamp(P.vy * 0.025, -0.3, 0.35) : -Math.atan(sz)) - P.pitch) * f;
  P.roll += ((P.air ? 0 : Math.atan(sx)) - P.vx * 0.03 - P.roll) * f; P.yaw += (-P.vx * 0.032 - P.yaw) * f;
  r.position.set(P.x, P.y + 0.16 - (P.fall > 0 ? Math.sin(clamp(P.fall, 0, 1) * Math.PI) * 0.7 : 0), P.z); r.rotation.set(P.pitch, P.yaw, P.roll); r.scale.setScalar(1.3);
  surfer.pivot.rotation.set(P.flip + (P.fall > 0 ? P.fall * 7 : 0), P.spin, P.fall > 0 ? Math.sin(P.fall * 6) * 0.8 : 0);
  const ps = surfer.pose, grab = P.air && P.trick && P.grab > 0 && input.jump ? 1 : 0;
  ps.grab += (grab - ps.grab) * f; ps.air += ((P.air ? 1 : 0) - ps.air) * f; ps.fall = P.fall > 0 ? 1 : 0; ps.lean = clamp(P.vx / 17, -1, 1);
  ps.crouch += ((P.air ? (Math.abs(P.flip) > 0.3 ? 0.95 : 0.4) : 0.32 + Math.abs(ps.lean) * 0.22 + P.squash + (P.boosting ? 0.35 : 0)) - ps.crouch) * f;
  ps.look = playing ? 0 : -1.75; surfer.animate(G.t); r.visible = !(P.inv > 0 && P.fall <= 0 && Math.sin(G.t * 24) > 0.35);
  shadow.position.set(P.x, swell(P.x, P.z) + 0.24, P.z); const hgt = P.y - shadow.position.y; shadow.visible = P.air && hgt > 0.3; shadow.scale.setScalar(clamp(1.35 - hgt * 0.06, 0.6, 1.3)); shadow.rotation.set(-Math.atan(sz), 0, Math.atan(sx));
  wake.update(P.x, P.z + 1.2, !P.air && P.fall <= 0);
  if (!P.air && P.fall <= 0 && dt) {
    const n = Math.abs(P.vx) / 17 + (P.boosting ? 0.9 : 0.2);
    for (let i = 0; i < 2; i++) if (Math.random() < n) spray.emit(P.x + rnd(-0.3, 0.3), P.y + 0.15, P.z + 1.3, -P.vx * 0.35 + rnd(-1.4, 1.4), rnd(2, 4.5), -P.speed * 0.55, rnd(0.08, 0.2), rnd(0.3, 0.6), env.uFoam.value);
  }
  if (P.trick && P.air && (Math.abs(P.spin) > 1 || Math.abs(P.flip) > 1) && Math.random() < 0.6) spray.emit(P.x, P.y + 1, P.z, rnd(-1, 1), rnd(-1, 1), -P.speed * 0.8, 0.16, 0.4, '#ffd24a');
  spray.update(dt);
  // Obstacles
  for (const o of props) {
    const s = o.spec, m = o.m, y = s.still ? sea.amp * 0.18 - 0.3 : swell(o.x, o.z);
    m.visible = o.z - P.z < 4.5; // darrere el surfista taparia la càmera
    m.position.set(o.x, y + o.lift, o.z); m.rotation.y = s.spin ? G.t * s.spin : o.lift ? G.t * 3 : o.turn;
    if (!s.still && !o.lift) { m.rotation.x = -Math.atan((swell(o.x, o.z + 1.5) - swell(o.x, o.z - 1.5)) / 3) * (s.spin ? 0 : 0.8); m.rotation.z = Math.sin(G.t * 1.6 + o.ph) * (s.spin ? 0.05 : 0.07); }
    if (o.type === 'jelly') m.scale.y = 1 + Math.sin(G.t * 3 + o.ph) * 0.18;
  }
  coast.update(P.z, glowNow, G.t); gulls(P.z, G.t);
  // Càmera
  P.shake = Math.max(0, (P.shake || 0) - dt); const sh = calm ? 0 : P.shake * 0.9, portrait = H > W;
  let tx, ty, tz, lx, ly, lz, fov, ox = 0, oy = 0;
  if (playing) {
    tx = P.x * 0.86; ty = Math.max(P.y * 0.72 + 4.6, swell(P.x * 0.86, P.z + 9.5) + 2.6); tz = 9.6; lx = P.x * 0.93; ly = P.y * 0.6 + 1.2; lz = -13;
    const hf = 0.9; fov = portrait ? clamp(2 * Math.atan(Math.tan(hf / 2) / camera.aspect) * 57.3, 62, 80) : 60; if (!calm) fov += clamp((P.speed - 28) * 0.5, 0, 13);
  } else {
    const a = Math.sin(G.t * 0.17) * 0.16 + 0.72; tx = P.x + Math.sin(a) * 6.4; tz = Math.cos(a) * 6.4; ty = P.y * 0.5 + 2.5; lx = P.x; ly = P.y * 0.8 + 1.15; lz = 0; fov = portrait ? 58 : 46;
    ox = portrait ? 0 : -0.2; oy = portrait ? (document.body.dataset.screen === 'shop' ? 0.27 : 0.2) : 0; if (portrait && oy > 0.2) fov = 70;
  }
  const cf = cam.snap ? 1 : Math.min(1, dt * 7); cam.snap = false;
  cam.x += (tx - cam.x) * cf; cam.y += (ty - cam.y) * cf; cam.z += (tz - cam.z) * cf; cam.fov += (fov - cam.fov) * Math.min(1, cf * 0.6); cam.ox += (ox - cam.ox) * cf; cam.oy += (oy - cam.oy) * cf;
  camera.fov = cam.fov; camera.position.set(cam.x + rnd(-sh, sh), cam.y + rnd(-sh, sh), P.z + cam.z); camera.lookAt(lx, ly, P.z + lz); camera.rotation.z -= playing ? P.vx * 0.0022 : 0;
  camera.setViewOffset(W, H, cam.ox * W, cam.oy * H, W, H); camera.updateProjectionMatrix();
  env.uEye.value.copy(camera.position); sky.position.set(0, 0, 0); clouds.update(camera.position); rain.update(dt, camera.position, rainNow, P.speed);
  sun.position.copy(camera.position).addScaledVector(env.uSun.value, 100).add(new THREE.Vector3(playing ? 30 : 60, 30, 130)); sun.target.position.copy(camera.position);
  sun.target.updateMatrixWorld(); renderer.render(scene, camera);
  sound.update(G.state === 'play', P.speed, P.air, rainNow, crestness(P.x, P.z)); ui.hud();
}

// Pas fix de 1/120 s perquè la física sigui igual a tots els dispositius.
let last = 0, acc = 0, slow = 0; const DT = 1 / 120;
function frame(now) {
  if (!G.manual) requestAnimationFrame(frame);
  const raw = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (G.state !== 'pause') { acc += raw; while (acc >= DT) { step(DT); acc -= DT; } }
  draw(G.state === 'pause' ? 0 : raw);
  // Si l'aparell va just, baixa la resolució abans que els fotogrames.
  slow = raw > 0.024 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 70 && pixelRatio > 0.7) { pixelRatio = Math.max(0.7, pixelRatio * 0.78); slow = 0; resize(); }
}

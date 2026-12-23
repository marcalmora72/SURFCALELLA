// Regles pures (sense dibuix): es poden provar soles amb `node tests/rules.test.js`.
const nearestTurn = (angle, unit) => Math.round(angle / unit) * unit;

// Valora un salt en tocar l'aigua. Retorna { ok, clean, points, names }.
function judgeLanding(spin, flip, grab, T) {
  const TAU = Math.PI * 2, flipErr = Math.abs(flip - nearestTurn(flip, TAU)), spinErr = Math.abs(spin - nearestTurn(spin, Math.PI));
  // Només es cau si s'arriba gairebé de cap; si falta poc, l'aterratge és torçat.
  if (flipErr > T.flipCrash) return { ok: false, clean: false, points: 0, names: [] };
  const clean = spinErr <= T.spinTolerance && flipErr <= T.flipTolerance, names = []; let points = 0;
  const halves = Math.abs(Math.round(spin / Math.PI)), flips = Math.abs(Math.round(flip / TAU));
  if (flips) { points += T.points.flip * flips * (1 + 0.5 * (flips - 1)); names.push((flips > 1 ? ['', '', 'Doble mortal', 'Triple mortal'][Math.min(flips, 3)] : 'Mortal') + (flip > 0 ? ' enrere' : ' endavant')); }
  if (halves) { points += T.points.half * halves * (1 + 0.15 * (halves - 1)); names.push('Gir de ' + halves * 180); }
  if (grab > 0.25) { points += Math.round(T.points.grabPerSecond * grab / 10) * 10; names.push('Agafada'); }
  return { ok: true, clean, points: clean ? Math.round(points / 10) * 10 : 0, names };
}

// Zona actual i barreja amb la següent segons la distància.
function zoneAt(dist, T, n) {
  const i = Math.floor(dist / T.zoneLength), into = dist - i * T.zoneLength, left = T.zoneLength - into;
  return { index: i % n, lap: Math.floor(i / n), next: (i + 1) % n, mix: left < T.zoneBlend ? 1 - left / T.zoneBlend : 0 };
}

class Combo {
  constructor(time) { this.time = time; this.clear(); }
  clear() { this.points = 0; this.mult = 0; this.left = 0; }
  add(points, step = 1) { this.points += points; this.mult = Math.min(this.mult + step, 12); this.left = this.time; }
  touch(s) { if (this.mult) this.left = Math.min(this.time, this.left + s); }
  // Retorna els punts cobrats quan s'acaba el temps; si no, 0.
  tick(dt, hold) { if (!this.mult || hold) return 0; this.left -= dt; return this.left > 0 ? 0 : this.bank(); }
  bank() { const v = Math.round(this.points * Math.max(1, Math.floor(this.mult))); this.clear(); return v; }
}
if (typeof module !== 'undefined') module.exports = { judgeLanding, zoneAt, Combo, nearestTurn };

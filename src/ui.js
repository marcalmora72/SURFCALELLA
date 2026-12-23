// Pantalles, marcador i botiga.
const ui = (() => {
  const $ = id => document.getElementById(id), nf = n => Math.round(n).toLocaleString('ca-ES');
  const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C3 14 1 10 1 6.500A5.500 5.500 0 0 1 12 4a5.500 5.500 0 0 1 11 2.500C23 10 21 14 12 21Z"/></svg>';
  const touch = matchMedia('(pointer: coarse)').matches; let tab = 'surfers', prev = 'menu', zoneTimer, bankTimer, look = {};
  document.body.classList.toggle('touch', touch);
  const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };

  function show(name) {
    for (const s of ['menu', 'shop', 'help', 'pause', 'over']) $(s).hidden = s !== name;
    $('hud').hidden = !['play', 'pause'].includes(name); $('pads').hidden = name !== 'play';
    document.body.dataset.screen = name; if (name === 'menu') { set('best', save.best ? `Rècord: ${nf(save.best)} punts` : ''); set('menuShells', nf(save.shells)); }
    if (name === 'play') { $('pops').replaceChildren(); hint(); } const f = document.querySelector(`#${name} .main`); f && f.focus({ preventScroll: true });
  }
  // Consells curts que desapareixen quan el jugador ja ho ha fet.
  const done = {};
  function hint() {
    const h = $('hint'); const t = !done.jump ? (touch ? 'Arrossega el dit per girar. Salta amb el botó.' : 'Gira amb les fletxes. Salta amb l’espai.') : !done.trick ? (touch ? 'A l’aire, arrossega el dit: costats per girar, avall o amunt per fer un mortal.' : 'A l’aire: fletxes dels costats per girar, amunt o avall per fer un mortal.') : '';
    h.textContent = t; h.hidden = !t;
  }

  const surferPic = s => {
    const hat = { ponytail: `<path d="M14 30a18 18 0 0 1 36 0q-6-9-18-9t-18 9Z" fill="${s.hair}"/><path d="M48 24q12 6 7 22-8-6-9-16Z" fill="${s.hair}"/>`, barretina: '<path d="M14 27q2-19 20-19 20 0 22 18-6-4-9-6l3 7Z" fill="#d8232a"/><circle cx="56" cy="27" r="4" fill="#d8232a"/><path d="M14 26h36v5H14Z" fill="#1c1c1c"/>', cap: '<path d="M14 30a18 19 0 0 1 36 0Z" fill="#ff86b0"/><circle cx="24" cy="18" r="3.500" fill="#fff"/><circle cx="34" cy="14" r="3.500" fill="#ffe36b"/><circle cx="43" cy="21" r="3.500" fill="#fff"/>', helmet: '' }[s.hat];
    const face = s.hat === 'helmet' ? '<circle cx="32" cy="32" r="20" fill="#c98a3c"/><circle cx="32" cy="32" r="11" fill="#ffd58a"/><circle cx="32" cy="32" r="8" fill="#17424f"/><path d="M27 29q2-4 6-4" stroke="#bff3ff" stroke-width="2" fill="none"/>' : `<circle cx="32" cy="33" r="17" fill="${s.skin}"/><circle cx="26" cy="34" r="2" fill="#1b1b22"/><circle cx="38" cy="34" r="2" fill="#1b1b22"/><path d="M26 41q6 5 12 0" stroke="#1b1b22" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 64q2-16 24-16t24 16Z" fill="${s.suit}"/>${face}${hat}</svg>`;
  };
  const boardPic = b => `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(32 32 32)"><path d="M32 2q12 16 10 36-1 14-6 22l-4-4-4 4q-5-8-6-22Q20 18 32 2Z" fill="${b.a}" stroke="${b.b}" stroke-width="1.500"/><path d="M31 9h2v46h-2Z" fill="${b.b}"/><path d="M22 24h20v5H22ZM23 43h18v4H23Z" fill="${b.b}"/></g></svg>`;
  const bar = (n, v) => `<span class="stat">${n}<i><b style="width:${clamp(((v - 0.9) / 0.4) * 100, 8, 100)}%"></b></i></span>`;

  function shop() {
    look = { surfers: save.surfer, boards: save.board, ...look }; const list = tab === 'surfers' ? SURFERS : BOARDS, cur = tab === 'surfers' ? save.surfer : save.board;
    set('shopShells', nf(save.shells)); for (const t of ['surfers', 'boards']) $('tab-' + t).setAttribute('aria-pressed', t === tab);
    $('items').innerHTML = list.map(o => {
      const own = save[tab].includes(o.id), on = o.id === cur, can = save.shells >= o.price;
      const act = on ? '<span class="state">En ús</span>' : own ? '<span class="state use">Tria</span>' : `<span class="state ${can ? 'buy' : 'no'}">${can ? 'Compra' : `En falten ${nf(o.price - save.shells)}`}</span>`;
      return `<button class="item" id="it-${o.id}" data-id="${o.id}" aria-pressed="${look[tab] === o.id}">${tab === 'surfers' ? surferPic(o) : boardPic(o)}<span class="txt"><strong>${o.name}</strong><small>${o.note}</small>${tab === 'boards' ? `<span class="stats">${bar('Velocitat', o.speed)}${bar('Gir', o.turn)}${bar('Salt', o.air)}</span>` : ''}</span><span class="end">${own ? '' : `<em>${nf(o.price)} petxines</em>`}${act}</span></button>`;
    }).join('');
  }
  $('items').addEventListener('click', e => {
    const b = e.target.closest('.item'); if (!b) return; const id = b.dataset.id, list = tab === 'surfers' ? SURFERS : BOARDS, o = list.find(x => x.id === id), key = tab === 'surfers' ? 'surfer' : 'board';
    // El primer toc ensenya l'article; només el botó de comprar gasta petxines.
    look[tab] = id;
    if (save[tab].includes(id)) save[key] = id;
    else if (e.target.closest('.buy')) { save.shells -= o.price; save[tab].push(id); save[key] = id; sound.start(); sound.bank(); }
    store(); shop(); dressUp(look.surfers, look.boards); $('it-' + id).focus({ preventScroll: true });
  });
  for (const t of ['surfers', 'boards']) $('tab-' + t).onclick = () => { tab = t; shop(); };
  const openShop = () => { prev = G.state === 'over' ? 'over' : 'menu'; if (prev === 'over') toMenu(); look = {}; shop(); show('shop'); };
  const back = () => { if (!$('shop').hidden || !$('help').hidden) { look = {}; dressUp(); show('menu'); } };
  const toggleMute = () => { save.muted = !save.muted; store(); mute(); };
  function mute() { sound.mute(save.muted); for (const b of document.querySelectorAll('.mute')) { b.setAttribute('aria-pressed', save.muted); b.setAttribute('aria-label', save.muted ? 'Activa el so' : 'Silencia el so'); } }

  for (const [id, fn] of Object.entries({ play: newGame, again: newGame, openShop, overShop: openShop, closeShop: back, openHelp: () => show('help'), closeHelp: back, pauseBtn: pause, resume, quit: toMenu, overMenu: toMenu })) $(id).onclick = fn;
  for (const b of document.querySelectorAll('.mute')) b.onclick = toggleMute; mute();

  return {
    show, back, toggleMute,
    did(k) { if (!done[k]) { done[k] = true; hint(); } },
    pop(name, pts) {
      const d = document.createElement('div'); d.textContent = pts ? `${name}  +${nf(pts)}` : name; if (pts >= 300) d.className = 'big';
      $('pops').prepend(d); while ($('pops').children.length > 3) $('pops').lastChild.remove(); setTimeout(() => d.remove(), 1500);
    },
    bank(v) { const b = $('bank'); b.textContent = '+' + nf(v); b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(bankTimer); bankTimer = setTimeout(() => b.hidden = true, 1300); },
    zone(z, lap) { const e = $('zone'); set('zoneName', z.name + (lap ? ` · volta ${lap + 1}` : '')); set('zoneNote', z.note); e.hidden = false; clearTimeout(zoneTimer); zoneTimer = setTimeout(() => e.hidden = true, 2900); },
    hurt() { const e = $('hurt'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); },
    hud() {
      if (G.state !== 'play') return;
      set('score', nf(G.score)); set('dist', nf(G.dist) + ' m'); set('shells', nf(G.shells));
      if (look.l !== G.lives) { look.l = G.lives; $('lives').innerHTML = Array.from({ length: TUNING.lives }, (_, i) => `<span class="${i < G.lives ? '' : 'off'}">${HEART}</span>`).join(''); $('lives').setAttribute('aria-label', `${G.lives} vides`); }
      $('energy').style.transform = `scaleX(${G.energy.toFixed(3)})`; $('bBoost').classList.toggle('empty', G.energy < 0.05);
      const c = $('combo'); c.hidden = !combo.mult; if (combo.mult) { set('comboPts', nf(combo.points)); set('comboMult', '×' + Math.max(1, Math.floor(combo.mult))); $('comboBar').style.transform = `scaleX(${clamp(combo.left / TUNING.comboTime, 0, 1)})`; }
    },
    over(record) {
      set('overTitle', record ? 'Nou rècord!' : 'Fi de la garbinada'); set('oScore', nf(G.score)); set('oDist', nf(G.dist) + ' m'); set('oTricks', nf(G.tricks)); set('oShells', '+' + nf(G.shells));
      const next = [...SURFERS.map(o => ['surfers', o]), ...BOARDS.map(o => ['boards', o])].filter(([k, o]) => !save[k].includes(o.id)).sort((a, b) => a[1].price - b[1].price)[0];
      set('oNext', !next ? `Tens ${nf(save.shells)} petxines i ja ho has desbloquejat tot.` : save.shells >= next[1].price ? `Tens ${nf(save.shells)} petxines: ja pots desbloquejar ${next[1].name}.` : `Tens ${nf(save.shells)} petxines. Per a ${next[1].name} te'n falten ${nf(next[1].price - save.shells)}.`);
      set('oBest', `Rècord: ${nf(save.best)} punts`); show('over');
    }
  };
})();

resize(); dressUp(); cam.snap = true; ui.show('menu'); document.getElementById('loading').remove();
requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });

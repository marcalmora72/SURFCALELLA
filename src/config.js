// Tots els valors ajustables del joc són aquí.
const TUNING = {
  lives: 3,
  speedStart: 25, speedMax: 43, speedPerMeter: 1 / 260, boostSpeed: 14,
  steerSpeed: 17, steerResponse: 7, halfWidth: 24,
  gravity: 21, stickAccel: 36,
  jump: 10.4, crestBonus: 3.4, rampJump: 15.5, coyote: 0.22,
  spinRate: 7.6, flipRate: 6.6, alignRate: 11,
  flipTolerance: 1.3, flipCrash: 2.1, spinTolerance: 1.0,
  comboTime: 3.4, energyStart: 0.35, boostDrain: 0.3,
  invulnerable: 2.3, zoneLength: 1000, zoneBlend: 140,
  rowGapStart: 40, rowGapMin: 27, spawnAhead: 300,
  points: { half: 120, flip: 400, grabPerSecond: 260, near: 60, over: 140, shell: 25, crest: 50 }
};

// Onada principal: ha de coincidir amb el GLSL d'ocean.js.
const WAVE = { k: 0.1083, w: 0.87 };

const ZONES = [
  { id: 'cala', name: 'La cala', note: 'Mar plana, barques i patins de vela',
    amp: 1.55, rain: 0, stars: 0, glow: 0, sunY: 0.34,
    top: '#1f8fd0', hor: '#ffe6bd', deep: '#07648f', mid: '#12a3b4', crest: '#9defe0', foam: '#ffffff',
    light: '#fff1d2', lightI: 0.95, sky: '#bfe8ff', ground: '#4c8f93', hemiI: 0.62, orb: '#fff6dc',
    obstacles: ['rock', 'buoy', 'buoy', 'boat', 'patin'] },
  { id: 'tempesta', name: 'La tempesta', note: 'Onades grosses: aprofita-les per volar',
    amp: 2.75, rain: 1, stars: 0, glow: 0, sunY: 0.5,
    top: '#27343f', hor: '#93a19d', deep: '#12303a', mid: '#2c6066', crest: '#a9c6bf', foam: '#e9f2ee',
    light: '#dfe9e6', lightI: 0.55, sky: '#a9bcc0', ground: '#2b4a4c', hemiI: 0.62, orb: '#b9c4c0',
    obstacles: ['rock', 'container', 'barrel', 'barrel', 'spout'] },
  { id: 'nit', name: "La nit de l'encesa", note: 'Barques amb fanal i meduses que brillen',
    amp: 1.95, rain: 0, stars: 1, glow: 1, sunY: 0.42,
    top: '#070b26', hor: '#3a3f86', deep: '#060d2e', mid: '#12336f', crest: '#35dccf', foam: '#7ffcec',
    light: '#a9b8ff', lightI: 0.6, sky: '#5a68c4', ground: '#0f1c4a', hemiI: 0.6, orb: '#f4f1dc',
    obstacles: ['rock', 'lampboat', 'jelly', 'jelly', 'buoy'] }
];

const SURFERS = [
  { id: 'mar', name: 'Mar', note: 'Ha après a nedar abans que a caminar', price: 0,
    skin: '#e0a071', suit: '#f0533a', suit2: '#fff3df', hair: '#3a2118', hat: 'ponytail' },
  { id: 'biel', name: 'Biel', note: 'No es treu la barretina ni per dormir', price: 120,
    skin: '#f0bd94', suit: '#1f4f8f', suit2: '#f6c445', hair: '#8a4b22', hat: 'barretina' },
  { id: 'remei', name: 'Iaia Remei', note: 'Setanta-vuit anys i cap por', price: 260,
    skin: '#eeb996', suit: '#7b3fa0', suit2: '#ffd0e0', hair: '#f2f2f2', hat: 'cap' },
  { id: 'bus', name: 'Capità Bus', note: 'Va baixar el 1911 i ara ha pujat', price: 450,
    skin: '#c98a3c', suit: '#c9b48a', suit2: '#7d5a2c', hair: '#c98a3c', hat: 'helmet' }
];

// Multiplicadors sobre TUNING: speed (velocitat), turn (gir), air (salt).
const BOARDS = [
  { id: 'suro', name: 'Suro', note: 'La de sempre, equilibrada', price: 0, a: '#f4d9a6', b: '#f0533a', speed: 1, turn: 1, air: 1 },
  { id: 'llaut', name: 'Llaüt', note: 'Gira com vol', price: 80, a: '#ffffff', b: '#1d6fb8', speed: 0.97, turn: 1.28, air: 1 },
  { id: 'dentol', name: 'Déntol', note: 'La més ràpida', price: 180, a: '#ff8fa0', b: '#8d2748', speed: 1.13, turn: 1, air: 0.98 },
  { id: 'fanal', name: 'Fanal', note: "Comença amb l'energia plena", price: 300, a: '#ffe36b', b: '#1b2a63', speed: 1.02, turn: 1.08, air: 1.03, energy: 1 },
  { id: 'tramuntana', name: 'Tramuntana', note: "S'enlaira més que cap altra", price: 420, a: '#bff3ff', b: '#0b7f8c', speed: 1.05, turn: 1.05, air: 1.2 }
];

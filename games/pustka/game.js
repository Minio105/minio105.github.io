'use strict';

/* ============================================================
   PUSTKA 2.0 — mroczna platformówka inspirowana Hollow Knight
   Wszystkie zasoby (grafika, animacje, muzyka) proceduralne.
   ============================================================ */

const $ = id => document.getElementById(id);
const CV = $('game'), CTX = CV.getContext('2d');
const VIEW_W = 960, VIEW_H = 540, STAGE = $('stage');

function resize() {
  const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  CV.style.width = (VIEW_W * s) + 'px'; CV.style.height = (VIEW_H * s) + 'px';
  STAGE.style.width = (VIEW_W * s) + 'px'; STAGE.style.height = (VIEW_H * s) + 'px';
}
window.addEventListener('resize', resize); resize();

/* ---------- narzędzia ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const posMod = (v, m) => ((v % m) + m) % m;
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function hexA(hex, a) {
  const h = (hex || '#ffffff').replace('#', '');
  return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a + ')';
}
function roundRectPath(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  CTX.beginPath(); CTX.moveTo(x + r, y);
  CTX.lineTo(x + w - r, y); CTX.quadraticCurveTo(x + w, y, x + w, y + r);
  CTX.lineTo(x + w, y + h - r); CTX.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  CTX.lineTo(x + r, y + h); CTX.quadraticCurveTo(x, y + h, x, y + h - r);
  CTX.lineTo(x, y + r); CTX.quadraticCurveTo(x, y, x + r, y); CTX.closePath();
}

/* ---------- wejście ---------- */
const KEYMAP = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'], attack: ['KeyJ', 'KeyZ'],
  spell: ['KeyK', 'KeyX'], dash: ['KeyL', 'KeyC', 'ShiftLeft'],
  focus: ['ArrowDown', 'KeyS'], interact: ['KeyE', 'Enter'],
  inventory: ['Tab', 'KeyI'], pause: ['Escape'], map: ['KeyM']
};
const keys = {}, pressed = {};
let inputMode = 'keyboard';
function updateInputHints() {
  const pad = inputMode === 'pad';
  const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  set('hintDialog', pad ? 'Y / A – dalej' : 'E / Enter – dalej');
  set('hintDeath', pad ? 'Y / A – wstań' : 'E – wstań');
  set('hintShop', pad ? 'B / Start – zamknij' : 'E / Esc – zamknij');
  set('hintPause', pad ? 'Start / B – wróć' : 'Esc – wróć');
  set('hintInventory', pad ? 'A / Select – amulet · Select – zamknij' : 'Kliknij amulet lub pamiątkę · Tab – zamknij');
}
window.addEventListener('keydown', e => {
  initAudio();
  if (inputMode !== 'keyboard') { inputMode = 'keyboard'; updateInputHints(); }
  if (!keys[e.code]) pressed[e.code] = true;
  keys[e.code] = true;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
/* Gamepad API — stan pada i mapowanie przycisków */
let padState = {}, padPressed = {}, padPrev = {}, padAxisX = 0, padAxisY = 0;
const PAD_ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'spell', 'interact', 'focus', 'dash', 'inventory', 'pause'];
function pollPad() {
  const list = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  for (const g of list) if (g && g.connected) { gp = g; break; }
  if (!gp) { padState = {}; padPressed = {}; padAxisX = 0; padAxisY = 0; return; }
  const b = i => {
    const btn = gp.buttons[i];
    if (!btn) return false;
    return btn.pressed || ((i === 6 || i === 7) && btn.value > .4);
  };
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  padAxisX = Math.abs(ax) > .16 ? ax : 0;
  padAxisY = Math.abs(ay) > .35 ? ay : 0;
  const s = {
    left: ax < -.35 || b(14), right: ax > .35 || b(15),
    up: ay < -.5 || b(12), down: ay > .5 || b(13),
    jump: b(0), attack: b(1), spell: b(2), interact: b(3),
    focus: b(4) || b(6) || ay > .5, dash: b(5) || b(7),
    inventory: b(8), pause: b(9)
  };
  if (PAD_ACTIONS.some(a => s[a]) || Math.abs(ax) > .16 || Math.abs(ay) > .35) initAudio();
  if (inputMode !== 'pad' && (PAD_ACTIONS.some(a => s[a]) || Math.abs(ax) > .16 || Math.abs(ay) > .35)) {
    inputMode = 'pad'; updateInputHints();
  }
  for (const a of PAD_ACTIONS) padPressed[a] = !!s[a] && !padPrev[a];
  padPrev = s; padState = s;
}
const down = a => KEYMAP[a].some(k => keys[k]) || !!padState[a];
const hit = a => KEYMAP[a].some(k => pressed[k]) || !!padPressed[a];
function clearPressed() {
  for (const k in pressed) delete pressed[k];
  for (const k in padPressed) delete padPressed[k];
}
window.addEventListener('gamepadconnected', e => {
  try { toast('Pad podłączony: ' + e.gamepad.id.slice(0, 26), 2.5); } catch (err) { }
});
window.addEventListener('gamepaddisconnected', () => {
  padState = {}; padPressed = {}; padPrev = {};
});
window.addEventListener('pointerdown', () => initAudio());
document.addEventListener('click', e => {
  if (e.target && e.target.tagName === 'BUTTON') sfx('select');
});

/* ---------- dźwięk: muzyka + efekty ---------- */
const SET_KEY = 'pustka_settings_v1';
const settings = Object.assign({ music: 55, sfx: 70, shake: true, particles: true, musicOn: true, difficulty: 1 }, (() => {
  try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { return {}; }
})());
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) { } }

let AC = null;
const SND = { master: null, musicBus: null, sfxBus: null, drone: [], theme: '', next: 0, step: 0, noise: null };
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  SND.master = AC.createGain(); SND.master.gain.value = 0.9; SND.master.connect(AC.destination);
  SND.musicBus = AC.createGain(); SND.musicBus.gain.value = settings.music / 100 * 0.55; SND.musicBus.connect(SND.master);
  SND.sfxBus = AC.createGain(); SND.sfxBus.gain.value = settings.sfx / 100 * 0.8; SND.sfxBus.connect(SND.master);
  const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  SND.noise = buf;
}
function applyVolumes() {
  if (!AC) return;
  SND.musicBus.gain.setTargetAtTime(settings.music / 100 * 0.55, AC.currentTime, .1);
  SND.sfxBus.gain.setTargetAtTime(settings.sfx / 100 * 0.8, AC.currentTime, .1);
}
let CUR_PAN = 0;
function destFor(bus) {
  const b = bus || SND.sfxBus;
  if (b === SND.sfxBus && Math.abs(CUR_PAN) > .01 && AC.createStereoPanner) {
    const p = AC.createStereoPanner(); p.pan.value = clamp(CUR_PAN, -1, 1); p.connect(b); return p;
  }
  return b;
}
function tone(f, d, type, vol, slide, bus) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, AC.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, f + slide), AC.currentTime + d);
  g.gain.setValueAtTime(0.0001, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(vol || .05, AC.currentTime + Math.min(.02, d * .2));
  g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
  o.connect(g); g.connect(destFor(bus)); o.start(); o.stop(AC.currentTime + d + .02);
}
function noiseHit(d, vol, freq, bus) {
  if (!AC || !SND.noise) return;
  const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  src.buffer = SND.noise; f.type = 'bandpass'; f.frequency.value = freq || 900; f.Q.value = 1.2;
  g.gain.setValueAtTime(vol || .05, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d);
  src.connect(f); f.connect(g); g.connect(destFor(bus)); src.start(); src.stop(AC.currentTime + d);
}
function sfxAt(n, worldX) {
  const p = G && G.player;
  sfx(n, p ? clamp((worldX - (p.x + p.w / 2)) / 320, -1, 1) : 0);
}
function sfx(n, pan) {
  if (!AC) return;
  CUR_PAN = pan || 0;
  switch (n) {
    case 'slash': noiseHit(.13, .07, 1500); tone(540, .11, 'triangle', .045, -330); break;
    case 'jump': tone(300, .14, 'sine', .05, 260); break;
    case 'double': tone(460, .18, 'triangle', .045, 320); noiseHit(.12, .03, 600); break;
    case 'dash': noiseHit(.22, .06, 480); tone(170, .22, 'sawtooth', .04, -80); break;
    case 'charge': tone(120, .5, 'sawtooth', .035, 260); break;
    case 'crystal': tone(180, .55, 'sawtooth', .07, 700); noiseHit(.4, .06, 2200); break;
    case 'parry': tone(880, .22, 'triangle', .06, 500); noiseHit(.16, .05, 3200); break;
    case 'hit': noiseHit(.1, .07, 700); tone(150, .1, 'square', .05, -60); break;
    case 'hurt': tone(220, .3, 'sawtooth', .07, -160); noiseHit(.25, .05, 320); break;
    case 'pickup': tone(760, .12, 'sine', .05, 320); tone(1140, .16, 'sine', .03, 180); break;
    case 'spell': tone(420, .3, 'triangle', .05, 480); noiseHit(.22, .035, 1400); break;
    case 'heal': tone(540, .4, 'sine', .05, 260); tone(810, .45, 'sine', .025, 200); break;
    case 'save': tone(400, .5, 'sine', .04, 180); tone(600, .6, 'sine', .025, 160); break;
    case 'boss': tone(85, .8, 'sawtooth', .07, -35); noiseHit(.6, .05, 220); break;
    case 'die': tone(240, 1.1, 'sine', .07, -200); noiseHit(.8, .04, 300); break;
    case 'door': tone(340, .22, 'sine', .045, -150); break;
    case 'lore': tone(620, .7, 'sine', .035, 120); break;
    case 'step': noiseHit(.055, .028, 240); tone(95, .06, 'sine', .018, -20); break;
    case 'land': noiseHit(.16, .05, 170); tone(80, .18, 'sine', .045, -35); break;
    case 'wall': noiseHit(.1, .016, 1100); break;
    case 'menu': tone(680, .06, 'triangle', .022, 40); break;
    case 'select': tone(520, .1, 'sine', .035, 180); tone(780, .14, 'sine', .02, 120); break;
    case 'back': tone(420, .12, 'sine', .03, -140); break;
    case 'enemyDie': noiseHit(.18, .045, 480); tone(190, .22, 'triangle', .03, -120); break;
    case 'combo3': tone(620, .1, 'triangle', .045, 220); tone(930, .18, 'sine', .03, 260); noiseHit(.12, .04, 1800); break;
    case 'stun': tone(1050, .22, 'triangle', .045, -380); noiseHit(.14, .035, 2600); break;
    case 'phase': tone(70, .9, 'sawtooth', .07, 60); tone(105, .8, 'square', .035, -40); noiseHit(.7, .05, 380); break;
    case 'spike': noiseHit(.18, .05, 3400); tone(1300, .1, 'sine', .025, -600); break;
    case 'geo': tone(880, .09, 'sine', .035, 260); tone(1320, .12, 'sine', .022, 180); break;
    case 'empty': tone(150, .12, 'square', .03, -40); noiseHit(.08, .02, 300); break;
    case 'chargeReady': tone(720, .12, 'sine', .035, 260); tone(1080, .16, 'sine', .022, 200); break;
    case 'spellHit': tone(700, .14, 'sine', .03, 420); noiseHit(.12, .025, 1900); break;
    case 'test':
      [392, 523, 659, 784, 659, 523, 392].forEach((f, i) => setTimeout(() => tone(f, .28, i % 2 ? 'triangle' : 'sine', .045, 0), i * 140));
      break;
  }
  CUR_PAN = 0;
}
function setMusic(theme) {
  if (!AC || SND.theme === theme) return;
  SND.theme = theme;
  const now = AC.currentTime;
  for (const o of SND.drone) {
    try { o.g.gain.setTargetAtTime(0.0001, now, .35); o.osc.stop(now + 1.6); } catch (e) { }
  }
  SND.drone = [];
  const th = THEMES[theme]; if (!th) return;
  for (let i = 0; i < 2; i++) {
    const osc = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
    osc.type = i ? 'triangle' : 'sine'; osc.frequency.value = th.root * (i ? 1.5 : 1);
    osc.detune.value = i ? 7 : -6; f.type = 'lowpass'; f.frequency.value = 420 + i * 180;
    g.gain.setValueAtTime(0.0001, now); g.gain.setTargetAtTime(i ? .022 : .035, now, 1.2);
    osc.connect(f); f.connect(g); g.connect(SND.musicBus); osc.start();
    SND.drone.push({ osc, g });
  }
  SND.next = now + .3; SND.step = 0;
}
function musicTick() {
  if (!AC || !settings.musicOn || !SND.theme || SND.music <= 0) return;
  const now = AC.currentTime;
  if (now < SND.next) return;
  const th = THEMES[SND.theme];
  const step = SND.step % 16;
  const combat = !!(G.boss && G.boss.active && !G.boss.dead) || !!(G.wave && G.wave.active && !G.wave.done);
  const mel = [0, 2, 4, 2, 5, 4, 2, 1, 0, 3, 4, 5, 4, 2, 1, 0];
  const note = th.root * Math.pow(2, th.scale[mel[step]] / 12) * 2;
  /* melodia */
  if (step % 2 === 0 || combat) tone(note, combat ? .5 : .8, step % 4 === 0 ? 'triangle' : 'sine', combat ? .032 : .026, 0, SND.musicBus);
  /* harmonia */
  if (step % 4 === 2) tone(th.root * Math.pow(2, th.scale[(mel[step] + 2) % 6] / 12), .7, 'sine', .016, 0, SND.musicBus);
  /* bas */
  if (step % 8 === 0) tone(th.root / 2, 1.3, 'triangle', .034, 0, SND.musicBus);
  if (step === 8) tone(th.root * .75, 1.1, 'sine', .022, 0, SND.musicBus);
  /* perkusja */
  if (step % 4 === 0) { noiseHit(.16, .022, 120, SND.musicBus); tone(60, .16, 'sine', .03, -20, SND.musicBus); }
  if (step % 2 === 1) noiseHit(.055, combat ? .016 : .009, 3400, SND.musicBus);
  if (combat && step % 4 === 2) noiseHit(.1, .02, 900, SND.musicBus);
  SND.next = now + (th.tempo || .44) * (combat ? .82 : 1);
  SND.step++;
}

/* ---------- zapis ---------- */
const SAVE_KEY = 'pustka_save_v2';
function defSave() {
  return {
    maxHp: 5, shards: 0, geo: 0, nail: 1, spell: 1,
    abilities: { dash: true, doubleJump: true, crystalDash: false },
    notches: 2, charmsOwned: ['soulCatcher'], charmsEquipped: ['soulCatcher'],
    collected: {}, defeated: {}, lore: {},
    bench: { room: 'crossroads', x: 190, y: 600 },
    shade: null, endings: 0, deaths: 0, kills: 0, combos: 0, bestCombo: 0,
    quests: { spiders: 0, spiderDone: false, loreDone: false, shadeDone: false, shadeRewarded: false },
    achievements: [], rushBest: 0, noHitBosses: []
  };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return defSave();
    const d = defSave(), o = JSON.parse(raw), s = Object.assign(d, o);
    s.abilities = Object.assign(d.abilities, o.abilities || {});
    s.abilities.doubleJump = true; s.abilities.dash = true;
    s.collected = o.collected || {}; s.defeated = o.defeated || {}; s.lore = o.lore || {};
    s.quests = Object.assign(d.quests, o.quests || {});
    s.achievements = o.achievements || []; s.noHitBosses = o.noHitBosses || [];
    s.charmsOwned = o.charmsOwned || ['soulCatcher']; s.charmsEquipped = o.charmsEquipped || [];
    s.bench = o.bench || d.bench; s.nail = clamp(s.nail || 1, 1, 4); s.spell = clamp(s.spell || 1, 1, 3);
    return s;
  } catch (e) { return defSave(); }
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { } }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function hasCharm(c) { return G.save.charmsEquipped.includes(c); }
function maxHp() { return G.save.maxHp + (hasCharm('fragileHeart') ? 1 : 0) + (hasCharm('hiveblood') ? 2 : 0); }
const NAIL_DMG = [0, 13, 19, 27, 36], NAIL_REACH = [0, 38, 47, 58, 68];

const CHARMS = {
  soulCatcher: { name: 'Łowca Dusz', cost: 1, desc: '+55% dusz za trafienia.' },
  longNail: { name: 'Długi Pazur', cost: 2, desc: '+40% zasięgu ataku.' },
  quickSlash: { name: 'Szybkie Cięcie', cost: 2, desc: 'Szybszy atak pazurem.' },
  fragileHeart: { name: 'Kruche Serce', cost: 2, desc: '+1 maska życia.' },
  thorns: { name: 'Ciernie', cost: 1, desc: 'Rani napastnika przy trafieniu.' },
  sharpShadow: { name: 'Ostry Cień', cost: 2, desc: 'Unik zadaje obrażenia.' },
  gatheringSwarm: { name: 'Zbierający Rój', cost: 1, desc: 'Przyciąga geo z dużej odległości.' },
  compass: { name: 'Kompas', cost: 1, desc: 'Oznacza nieznane lokacje i skarby na mapie.' },
  quickFocus: { name: 'Szybkie Leczenie', cost: 2, desc: 'Dwukrotnie szybsze leczenie.' },
  heavyBlow: { name: 'Ciężki Cios', cost: 2, desc: '+60% obrażeń pazurem, wolniejszy atak.' },
  soulFont: { name: 'Źródło Dusz', cost: 2, desc: 'Powoli odnawia duszę w walce.' },
  hiveblood: { name: 'Krew Ulu', cost: 3, desc: '+2 maski i powolna regeneracja.' },
  amberHeart: { name: 'Bursztynowe Serce', cost: 2, desc: '+1 maska, większa odporność na odrzucenie.' },
  heavyHands: { name: 'Ciężkie Dłonie', cost: 2, desc: 'Ciężki atak ładuje się dwukrotnie szybciej.' },
  soulEcho: { name: 'Dusze Echa', cost: 2, desc: 'Pogo i uniki dają więcej dusz.' },
  lastStand: { name: 'Ostatnia Linia', cost: 3, desc: 'Gdy zostanie 1 maska, zadajesz +50% obrażeń.' }
};
const SHOP_ITEMS = [
  { id: 'thorns', type: 'charm', price: 90 }, { id: 'longNail', type: 'charm', price: 120 },
  { id: 'quickSlash', type: 'charm', price: 150 }, { id: 'sharpShadow', type: 'charm', price: 180 },
  { id: 'gatheringSwarm', type: 'charm', price: 100 }, { id: 'quickFocus', type: 'charm', price: 140 },
  { id: 'heavyBlow', type: 'charm', price: 200 }, { id: 'soulFont', type: 'charm', price: 210 },
  { id: 'hiveblood', type: 'charm', price: 280 }, { id: 'compass', type: 'charm', price: 70 },
  { id: 'fragileHeart', type: 'charm', price: 220 }, { id: 'notch', type: 'notch', price: 160 },
  { id: 'mask', type: 'mask', price: 240 }, { id: 'nail', type: 'nail', price: 320 },
  { id: 'amberHeart', type: 'charm', price: 260 }, { id: 'heavyHands', type: 'charm', price: 240 },
  { id: 'soulEcho', type: 'charm', price: 230 }, { id: 'lastStand', type: 'charm', price: 300 }
];
const LORE = {
  crossroads: 'Tablica z popielatego kamienia: „Pazur to jedyne, co zostało po pierwszym Strażniku.”',
  greenpath: 'Zwiędły liść: „Korzenie pamiętają każdy krok. Nawet twój.”',
  fungal: 'Świecący grzyb: „Rośnie w ciemności, lecz nie boi się światła.”',
  city: 'Poplamiony list: „Deszcz nie ustanie. To nie deszcz — to płacz miasta.”',
  basin: 'Wyryty napis: „Tu nawet cienie mają swoje cienie.”',
  gardens: 'Szept w gałęziach: „Królowa czekała dłużej niż pustka.”',
  crystal: 'Pęknięty kryształ: „Dźwięk zamrożony w kamieniu wciąż drży.”',
  hive: 'Plaster miodu: „Miód pamięta imiona tych, którzy zginęli.”',
  deepnest: 'Pajęcza nić: „Każda nitka prowadzi w dół. Żadna nie prowadzi z powrotem.”',
  watchtower: 'Zardzewiały miecz: „Strażnik przysięgał, że nie opuści posterunku. Dotrzymał.”',
  ruins: 'Pęknięta tablica: „Królestwo zbudowano na kościach. A potem zapomniano o kościach.”',
  crown: 'Pusta korona: „Nie nosi jej nikt. A jednak wciąż ciąży.”'
};

/* ---------- motywy ---------- */
const THEMES = {
  crossroads: { sky: ['#091216', '#17262a'], far: '#1b2b30', mid: '#24373a', ground: '#3b4a42', shadow: '#10191a', edge: '#71836a', accent: '#9fc7a6', dust: '#a8c1ab', root: 130.81, scale: [0, 3, 5, 7, 10, 12], tempo: .46, fx: 'dust' },
  greenpath: { sky: ['#08160f', '#143022'], far: '#173b2b', mid: '#205239', ground: '#355b3c', shadow: '#0b1b13', edge: '#71a063', accent: '#a7d48b', dust: '#b9dea2', root: 146.83, scale: [0, 2, 5, 7, 9, 12], tempo: .5, fx: 'firefly' },
  fungal: { sky: ['#120d1a', '#29182d'], far: '#2d1c38', mid: '#412647', ground: '#4a3550', shadow: '#160f1c', edge: '#b0724d', accent: '#e0a06a', dust: '#e6b483', root: 116.54, scale: [0, 3, 6, 7, 10, 12], tempo: .5, fx: 'spore' },
  city: { sky: ['#09101a', '#1a2738'], far: '#1d2b3d', mid: '#2a3b4e', ground: '#3c4a59', shadow: '#0f1620', edge: '#8296a8', accent: '#a9c9d8', dust: '#c8dbe6', root: 98, scale: [0, 3, 5, 7, 10, 12], tempo: .52, fx: 'rain' },
  basin: { sky: ['#04070b', '#0d151e'], far: '#101a25', mid: '#182635', ground: '#2a3540', shadow: '#04060a', edge: '#5b7484', accent: '#7fa8bb', dust: '#8fb0c2', root: 87.31, scale: [0, 3, 5, 6, 10, 12], tempo: .6, fx: 'fog' },
  gardens: { sky: ['#11170e', '#2b301c'], far: '#30351f', mid: '#46462a', ground: '#5a5736', shadow: '#14160d', edge: '#b6ad70', accent: '#e6d995', dust: '#efe2ad', root: 164.81, scale: [0, 4, 5, 7, 11, 12], tempo: .48, fx: 'petal' },
  crystal: { sky: ['#07131a', '#0d2b38'], far: '#123344', mid: '#1b4a5c', ground: '#2d5b68', shadow: '#071219', edge: '#8fdbe4', accent: '#b4f2f4', dust: '#bff5f5', root: 174.61, scale: [0, 2, 5, 7, 9, 12], tempo: .38, fx: 'shard' },
  hive: { sky: ['#171005', '#33240a'], far: '#3b2a0d', mid: '#553c12', ground: '#6b4c19', shadow: '#150e04', edge: '#e0b45f', accent: '#ffdf94', dust: '#ffe2a0', root: 110, scale: [0, 4, 5, 7, 11, 12], tempo: .36, fx: 'honey' },
  deepnest: { sky: ['#06080b', '#121016'], far: '#17131c', mid: '#241a26', ground: '#33283a', shadow: '#040507', edge: '#8a6f9c', accent: '#c3a0d8', dust: '#d0b6e0', root: 82.41, scale: [0, 1, 3, 6, 8, 12], tempo: .58, fx: 'fog' },
  watchtower: { sky: ['#0a0f14', '#1b2530'], far: '#202c38', mid: '#2e3d4b', ground: '#46545f', shadow: '#0b1015', edge: '#9fb0bb', accent: '#c7d8e0', dust: '#d6e4ea', root: 123.47, scale: [0, 3, 5, 7, 10, 12], tempo: .42, fx: 'rain' },
  ruins: { sky: ['#0d0d0c', '#24211b'], far: '#2a2620', mid: '#3b352a', ground: '#514838', shadow: '#0c0b09', edge: '#b8a37c', accent: '#d9c496', dust: '#e2cfa4', root: 92.5, scale: [0, 2, 5, 7, 9, 12], tempo: .55, fx: 'dust' },
  crown: { sky: ['#05060b', '#101226'], far: '#15183a', mid: '#1f2450', ground: '#2c3161', shadow: '#03040a', edge: '#a69ae0', accent: '#d7c9ff', dust: '#e6dcff', root: 73.42, scale: [0, 1, 5, 6, 10, 12], tempo: .62, fx: 'shard' }
};
const MAP_POS = {
  crystal: [0, 0], deepnest: [1, 0], watchtower: [3, 0],
  greenpath: [0, 1], crossroads: [1, 1], city: [2, 1], ruins: [4, 1],
  fungal: [1, 2], basin: [2, 2], gardens: [3, 2], hive: [4, 2], crown: [5, 2]
};
const MAP_LINKS = [
  ['crossroads', 'greenpath'], ['crossroads', 'city'], ['crossroads', 'fungal'],
  ['fungal', 'crystal'], ['crystal', 'city'], ['fungal', 'deepnest'], ['deepnest', 'basin'],
  ['city', 'basin'], ['city', 'watchtower'], ['city', 'gardens'], ['greenpath', 'ruins'],
  ['basin', 'gardens'], ['basin', 'hive'], ['gardens', 'hive'], ['hive', 'crown']
];

const RUSH_LIST = [
  { room: 'greenpath', x: 1800, y: 700 }, { room: 'fungal', x: 700, y: 700 },
  { room: 'city', x: 2020, y: 540 }, { room: 'basin', x: 1940, y: 700 },
  { room: 'gardens', x: 1340, y: 540 }, { room: 'deepnest', x: 1800, y: 700 },
  { room: 'watchtower', x: 1360, y: 1000 }, { room: 'ruins', x: 1940, y: 540 },
  { room: 'hive', x: 1450, y: 540 }, { room: 'crown', x: 1800, y: 700 }
];

/* ---------- poziomy ---------- */
const R = (x, y, w, h) => ({ x, y, w, h });
const D = (x, y, w, h, to, sx, sy, label) => ({ x, y, w, h, to, sx, sy, label });
const E = (t, x, y) => ({ t, x, y });
const I = (id, t, x, y) => ({ id, t, x, y });
const N = (kind, x, y, name) => ({ kind, x, y, name });

const ROOMS = {
  crossroads: {
    id: 'crossroads', name: 'Zapomniane Skrzyżowanie', theme: 'crossroads', w: 2600, h: 720,
    solids: [R(0, 600, 980, 120), R(1080, 600, 760, 120), R(1960, 600, 640, 120),
      R(260, 470, 200, 22), R(560, 380, 180, 22), R(1120, 480, 200, 22),
      R(1180, 410, 120, 20), R(1520, 390, 220, 22), R(2080, 460, 180, 22), R(2260, 340, 200, 22)],
    spikes: [],
    doors: [D(-14, 470, 60, 130, 'greenpath', 2310, 720, 'Zielona Ścieżka'),
      D(2554, 470, 60, 130, 'city', 60, 540, 'Miasto Łez'),
      D(1290, 360, 110, 50, 'fungal', 120, 720, 'Grzybowe Pustkowie')],
    benches: [{ x: 175, y: 600 }],
    npcs: [N('guide', 95, 600, 'Samotny Wędrowiec'), N('shop', 830, 600, 'Grzybniak')],
    enemies: [E('crawler', 400, 570), E('crawler', 1310, 570), E('crawler', 2140, 570), E('flyer', 730, 300), E('flyer', 1700, 260)],
    pickups: [I('g1', 'geo', 620, 345), I('c1', 'longNail', 1600, 350), I('m1', 'mask', 2330, 300), I('l1', 'lore', 1450, 350)]
  },
  greenpath: {
    id: 'greenpath', name: 'Zielona Ścieżka', theme: 'greenpath', w: 2400, h: 900,
    solids: [R(0, 780, 700, 120), R(800, 780, 800, 120), R(1720, 780, 680, 120),
      R(180, 620, 180, 22), R(420, 500, 160, 22), R(700, 640, 180, 22),
      R(900, 560, 160, 22), R(1120, 660, 180, 22), R(1320, 520, 180, 22),
      R(1520, 620, 180, 22), R(1800, 620, 200, 22), R(2060, 500, 180, 22)],
    spikes: [R(700, 855, 100, 25), R(1600, 855, 120, 25)],
    doors: [D(-14, 650, 60, 130, 'crossroads', 2540, 540, 'Skrzyżowanie'),
      D(2354, 650, 60, 130, 'crossroads', 60, 540, 'Skrzyżowanie'),
      D(100, 420, 110, 60, 'ruins', 2400, 660, 'Ruiny Królestwa')],
    benches: [{ x: 120, y: 780 }],
    npcs: [N('guide2', 560, 500, 'Głos w mchu')],
    enemies: [E('crawler', 300, 750), E('crawler', 1000, 750), E('crawler', 1820, 750),
      E('flyer', 520, 380), E('flyer', 1380, 400), E('shooter', 1180, 630), E('elite', 1450, 750)],
    pickups: [I('m1', 'mask', 1140, 620), I('g1', 'geo', 470, 460), I('g2', 'geo', 2110, 460), I('l1', 'lore', 1350, 480)],
    boss: { t: 'mossKnight', x: 2160, y: 690, arena: 1750 }
  },
  fungal: {
    id: 'fungal', name: 'Grzybowe Pustkowie', theme: 'fungal', w: 2200, h: 900,
    solids: [R(0, 780, 500, 120), R(620, 780, 520, 120), R(1260, 780, 940, 120),
      R(482, 540, 60, 240), R(1158, 500, 60, 280),
      R(300, 600, 160, 22), R(700, 600, 160, 22), R(900, 440, 160, 22),
      R(1300, 620, 180, 22), R(1560, 480, 180, 22), R(1820, 620, 180, 22), R(2040, 460, 160, 22)],
    spikes: [R(500, 855, 120, 25), R(1140, 855, 120, 25)],
    doors: [D(120, 700, 110, 80, 'crossroads', 1350, 420, 'Skrzyżowanie'),
      D(2154, 640, 60, 130, 'deepnest', 60, 720, 'Głębokie Gniazdo'),
      D(2070, 380, 110, 60, 'crystal', 60, 720, 'Szczyt Kryształu')],
    benches: [{ x: 180, y: 780 }],
    npcs: [N('guide3', 1660, 440, 'Grzybniak')],
    enemies: [E('crawler', 330, 750), E('crawler', 840, 750), E('crawler', 1480, 750),
      E('shooter', 960, 400), E('flyer', 1900, 520), E('spider', 1700, 750)],
    pickups: [I('c1', 'thorns', 1620, 440), I('g1', 'geo', 940, 400), I('l1', 'lore', 700, 560)],
    boss: { t: 'mantisLord', x: 1000, y: 690, arena: 640 }
  },
  crystal: {
    id: 'crystal', name: 'Szczyt Kryształu', theme: 'crystal', w: 2200, h: 900,
    solids: [R(0, 780, 600, 120), R(740, 780, 660, 120), R(1520, 780, 680, 120),
      R(180, 620, 160, 22), R(420, 480, 160, 22), R(650, 600, 160, 22),
      R(820, 500, 180, 22), R(1080, 620, 180, 22), R(1300, 480, 180, 22),
      R(1560, 600, 180, 22), R(1800, 460, 180, 22)],
    spikes: [R(600, 855, 140, 25), R(1400, 855, 120, 25)],
    doors: [D(-14, 650, 60, 130, 'fungal', 2140, 720, 'Grzybowe Pustkowie'),
      D(2154, 650, 60, 130, 'city', 2380, 540, 'Miasto Łez')],
    benches: [{ x: 110, y: 780 }],
    npcs: [N('guide6', 1700, 600, 'Kryształowy Szept')],
    enemies: [E('spider', 300, 750), E('spider', 900, 750), E('shooter', 500, 440), E('flyer', 1600, 420)],
    pickups: [I('a1', 'crystalHeart', 1080, 580), I('g1', 'geo', 430, 440), I('l1', 'lore', 1800, 420)]
  },
  city: {
    id: 'city', name: 'Miasto Łez', theme: 'city', w: 2600, h: 720,
    solids: [R(0, 600, 1200, 120), R(1320, 600, 1280, 120),
      R(240, 450, 180, 22), R(500, 360, 180, 22), R(820, 460, 200, 22),
      R(1360, 450, 200, 22), R(1700, 350, 180, 22), R(2000, 460, 200, 22), R(2300, 350, 180, 22)],
    spikes: [],
    doors: [D(-14, 470, 60, 130, 'crossroads', 2540, 540, 'Skrzyżowanie'),
      D(1080, 510, 110, 90, 'basin', 1240, 700, 'Antyczna Czeluść'),
      D(2554, 470, 60, 130, 'gardens', 60, 540, 'Ogrody Królowej'),
      D(2380, 470, 90, 130, 'crystal', 2140, 720, 'Szczyt Kryształu'),
      D(260, 360, 90, 90, 'watchtower', 200, 1040, 'Wieża Strażników')],
    benches: [{ x: 160, y: 600 }],
    npcs: [N('guide4', 880, 460, 'Zmęczony Strażnik')],
    enemies: [E('crawler', 420, 570), E('crawler', 1520, 570), E('crawler', 2080, 570),
      E('shooter', 560, 320), E('shooter', 1760, 310), E('flyer', 1000, 260)],
    pickups: [I('c1', 'sharpShadow', 1760, 310), I('m1', 'mask', 2370, 310), I('l1', 'lore', 900, 420)],
    boss: { t: 'sentinel', x: 2320, y: 540, arena: 1980 }
  },
  basin: {
    id: 'basin', name: 'Antyczna Czeluść', theme: 'basin', w: 2400, h: 900,
    solids: [R(0, 780, 900, 120), R(1040, 780, 700, 120), R(1880, 780, 520, 120),
      R(200, 600, 180, 22), R(520, 480, 180, 22), R(880, 620, 180, 22),
      R(1100, 520, 180, 22), R(1420, 620, 180, 22), R(1700, 480, 180, 22), R(2000, 600, 180, 22)],
    spikes: [R(900, 855, 140, 25), R(1740, 855, 140, 25)],
    doors: [D(-14, 650, 60, 130, 'fungal', 2140, 720, 'Grzybowe Pustkowie'),
      D(1150, 450, 100, 70, 'city', 1130, 540, 'Miasto Łez'),
      D(2354, 650, 60, 130, 'hive', 120, 540, 'Złote Ul')],
    benches: [{ x: 110, y: 780 }],
    npcs: [N('guide5', 560, 440, 'Szept')],
    enemies: [E('crawler', 320, 750), E('crawler', 1300, 750), E('crawler', 2050, 750),
      E('shooter', 560, 440), E('flyer', 1600, 440), E('armored', 1480, 750)],
    pickups: [I('c1', 'gatheringSwarm', 560, 440), I('m1', 'mask', 1140, 480), I('n1', 'notch', 1740, 440), I('l1', 'lore', 2050, 560)],
    boss: { t: 'shadeLord', x: 2160, y: 690, arena: 1900 }
  },
  gardens: {
    id: 'gardens', name: 'Ogrody Królowej', theme: 'gardens', w: 2200, h: 720,
    solids: [R(0, 600, 1000, 120), R(1140, 600, 1060, 120),
      R(240, 450, 180, 22), R(520, 360, 180, 22), R(800, 460, 180, 22),
      R(1300, 460, 200, 22), R(1600, 350, 180, 22), R(1880, 460, 180, 22)],
    spikes: [],
    doors: [D(-14, 470, 60, 130, 'city', 2540, 540, 'Miasto Łez'),
      D(60, 540, 110, 60, 'basin', 2320, 720, 'Antyczna Czeluść'),
      D(2100, 470, 90, 130, 'hive', 60, 540, 'Złote Ul')],
    benches: [{ x: 150, y: 600 }],
    npcs: [N('queen', 940, 460, 'Stara Królowa')],
    enemies: [E('crawler', 400, 570), E('crawler', 1480, 570), E('flyer', 780, 280)],
    pickups: [I('c1', 'compass', 1640, 310), I('g1', 'geo', 1950, 420), I('l1', 'lore', 620, 320)],
    boss: { t: 'voidKing', x: 1900, y: 520, arena: 1300 }
  },
  hive: {
    id: 'hive', name: 'Złote Ul', theme: 'hive', w: 2200, h: 720,
    solids: [R(0, 600, 900, 120), R(1060, 600, 1140, 120),
      R(220, 450, 180, 22), R(500, 360, 180, 22), R(780, 460, 180, 22),
      R(1200, 450, 200, 22), R(1500, 350, 180, 22), R(1800, 460, 180, 22)],
    spikes: [R(900, 755, 160, 25)],
    doors: [D(-14, 470, 60, 130, 'gardens', 2160, 540, 'Ogrody Królowej'),
      D(90, 540, 110, 60, 'basin', 2320, 720, 'Antyczna Czeluść')],
    benches: [{ x: 150, y: 600 }],
    npcs: [N('guide7', 640, 320, 'Strażniczka Ulu')],
    enemies: [E('bee', 400, 360), E('bee', 1300, 300), E('crawler', 700, 570), E('crawler', 1550, 570), E('armored', 1150, 570)],
    pickups: [I('n3', 'nail', 1560, 310), I('c1', 'hiveblood', 620, 320), I('l1', 'lore', 1900, 420)],
    boss: { t: 'radiance', x: 1900, y: 500, arena: 1400, secret: true },
    doors2: [D(2154, 470, 60, 130, 'crown', 60, 720, 'Korona Pustki')]
  },
  deepnest: {
    id: 'deepnest', name: 'Głębokie Gniazdo', theme: 'deepnest', w: 2400, h: 900,
    solids: [R(0, 780, 760, 120), R(900, 780, 700, 120), R(1740, 780, 660, 120),
      R(160, 620, 180, 22), R(420, 500, 160, 22), R(760, 640, 160, 22),
      R(980, 520, 180, 22), R(1240, 640, 180, 22), R(1460, 500, 180, 22),
      R(1800, 620, 200, 22), R(2060, 480, 180, 22)],
    spikes: [R(760, 855, 140, 25), R(1600, 855, 140, 25)],
    doors: [D(-14, 650, 60, 130, 'fungal', 2140, 720, 'Grzybowe Pustkowie'),
      D(2354, 650, 60, 130, 'basin', 60, 720, 'Antyczna Czeluść')],
    benches: [{ x: 110, y: 780 }],
    npcs: [N('guide8', 520, 460, 'Głos w Nici')],
    enemies: [E('spider', 300, 750), E('spider', 1100, 750), E('spider', 1900, 750),
      E('armored', 1450, 750), E('flyer', 700, 400), E('bee', 1600, 420), E('elite', 1250, 750)],
    pickups: [I('m1', 'mask', 420, 460), I('c1', 'soulEcho', 2060, 440), I('l1', 'lore', 1240, 600)],
    boss: { t: 'broodMother', x: 2160, y: 690, arena: 1760 }
  },
  watchtower: {
    id: 'watchtower', name: 'Wieża Strażników', theme: 'watchtower', w: 2000, h: 1200,
    solids: [R(0, 1080, 700, 120), R(820, 1080, 1180, 120),
      R(140, 900, 180, 22), R(380, 760, 180, 22), R(620, 620, 180, 22),
      R(860, 880, 180, 22), R(1100, 720, 180, 22), R(1340, 560, 180, 22),
      R(1580, 820, 180, 22), R(1780, 640, 180, 22), R(1540, 400, 180, 22)],
    spikes: [R(700, 1155, 120, 25)],
    doors: [D(200, 1010, 110, 70, 'city', 300, 540, 'Miasto Łez'),
      D(1540, 360, 110, 60, 'ruins', 2400, 660, 'Ruiny Królestwa')],
    benches: [{ x: 120, y: 1080 }],
    npcs: [N('guide9', 620, 580, 'Strażnik Wieży')],
    enemies: [E('shooter', 400, 720), E('shooter', 1120, 680), E('flyer', 800, 500),
      E('armored', 300, 1040), E('crawler', 1500, 1040)],
    pickups: [I('n2', 'notch', 1340, 520), I('c1', 'heavyHands', 1780, 600), I('l1', 'lore', 1580, 360)],
    boss: { t: 'greatSentinel', x: 1700, y: 1000, arena: 1320 }
  },
  ruins: {
    id: 'ruins', name: 'Ruiny Królestwa', theme: 'ruins', w: 2600, h: 720,
    solids: [R(0, 600, 1100, 120), R(1260, 600, 1340, 120),
      R(200, 450, 180, 22), R(480, 360, 180, 22), R(760, 460, 200, 22),
      R(1320, 450, 200, 22), R(1620, 350, 180, 22), R(1900, 460, 200, 22), R(2280, 350, 180, 22)],
    spikes: [],
    doors: [D(-14, 470, 60, 130, 'greenpath', 130, 740, 'Zielona Ścieżka'),
      D(2540, 470, 60, 130, 'crossroads', 60, 540, 'Skrzyżowanie'),
      D(2280, 310, 110, 60, 'watchtower', 1540, 360, 'Wieża Strażników')],
    benches: [{ x: 150, y: 600 }],
    npcs: [N('guide10', 880, 420, 'Mówiąca Ruina')],
    enemies: [E('crawler', 400, 570), E('crawler', 1500, 570), E('crawler', 2100, 570),
      E('shooter', 540, 320), E('shooter', 1700, 310), E('armored', 900, 570), E('flyer', 1100, 260), E('elite', 1800, 570)],
    pickups: [I('c1', 'lastStand', 2000, 420), I('m1', 'mask', 2280, 310), I('l1', 'lore', 800, 420)],
    boss: { t: 'ancientWarden', x: 2300, y: 540, arena: 1900 }
  },
  crown: {
    id: 'crown', name: 'Korona Pustki', theme: 'crown', w: 2400, h: 900,
    solids: [R(0, 780, 900, 120), R(1080, 780, 1320, 120),
      R(180, 620, 180, 22), R(440, 480, 180, 22), R(700, 620, 180, 22),
      R(1120, 560, 180, 22), R(1380, 440, 180, 22), R(1640, 600, 180, 22), R(1900, 460, 180, 22)],
    spikes: [R(900, 855, 180, 25)],
    doors: [D(-14, 650, 60, 130, 'hive', 2140, 540, 'Złote Ul')],
    benches: [{ x: 110, y: 780 }],
    npcs: [],
    enemies: [E('shade', 600, 750), E('shade', 1500, 750), E('armored', 1900, 750), E('flyer', 1300, 420), E('elite', 1650, 750)],
    pickups: [I('l1', 'lore', 1380, 400), I('m1', 'mask', 1900, 420)],
    boss: { t: 'voidCrown', x: 2150, y: 690, arena: 1750 },
    waves: { arena: 940, groups: [['shade', 'shade'], ['armored', 'flyer', 'shade']] }
  }
};

/* ---------- istoty ---------- */
const ETYPE = {
  crawler: { w: 28, h: 22, hp: 14, speed: 70, dmg: 1, geo: 5, soul: 7 },
  spider: { w: 30, h: 20, hp: 16, speed: 125, dmg: 1, geo: 7, soul: 8 },
  bee: { w: 24, h: 22, hp: 12, speed: 130, dmg: 1, geo: 7, soul: 8 },
  flyer: { w: 26, h: 24, hp: 12, speed: 90, dmg: 1, geo: 6, soul: 7 },
  shooter: { w: 26, h: 30, hp: 18, speed: 0, dmg: 1, geo: 9, soul: 9 },
  armored: { w: 36, h: 34, hp: 38, speed: 55, dmg: 2, geo: 14, soul: 12 },
  elite: { w: 34, h: 30, hp: 72, speed: 120, dmg: 2, geo: 55, soul: 20, elite: true },
  shade: { w: 26, h: 38, hp: 34, speed: 145, dmg: 1, geo: 0, soul: 14 },
  mossKnight: { w: 50, h: 60, hp: 170, speed: 110, dmg: 2, geo: 90, soul: 0, boss: true, name: 'Strażnik Mchu' },
  mantisLord: { w: 46, h: 66, hp: 230, speed: 190, dmg: 2, geo: 120, soul: 0, boss: true, name: 'Modliszka Władczyni' },
  sentinel: { w: 44, h: 62, hp: 210, speed: 150, dmg: 2, geo: 110, soul: 0, boss: true, name: 'Sentynel' },
  shadeLord: { w: 48, h: 58, hp: 200, speed: 160, dmg: 2, geo: 130, soul: 0, boss: true, name: 'Władca Cienia' },
  voidKing: { w: 60, h: 74, hp: 340, speed: 180, dmg: 2, geo: 250, soul: 0, boss: true, name: 'Król Pustki' },
  radiance: { w: 66, h: 80, hp: 420, speed: 210, dmg: 2, geo: 400, soul: 0, boss: true, name: 'Radiance' },
  broodMother: { w: 64, h: 68, hp: 300, speed: 120, dmg: 2, geo: 180, soul: 0, boss: true, name: 'Matka Miętu' },
  greatSentinel: { w: 50, h: 72, hp: 340, speed: 180, dmg: 2, geo: 200, soul: 0, boss: true, name: 'Wielki Strażnik' },
  ancientWarden: { w: 58, h: 70, hp: 380, speed: 145, dmg: 2, geo: 220, soul: 0, boss: true, name: 'Prastary Strażnik' },
  voidCrown: { w: 70, h: 86, hp: 560, speed: 220, dmg: 3, geo: 600, soul: 0, boss: true, name: 'Pusta Korona' }
};
const BOSS_INTRO = {
  mossKnight: ['Coś porusza się w mchu...', 'Strażnik Mchu: Nie przejdziesz dalej, mała duszo.'],
  mantisLord: ['Ostrza przecinają powietrze.', 'Modliszka Władczyni: Zatańcz, jeśli chcesz przejść.'],
  sentinel: ['Stalowe spojrzenie odwraca się w twoją stronę.', 'Sentynel: Obca. Zatrzymaj się.'],
  shadeLord: ['Cień, który zapomniał, kim był.', 'Władca Cienia: ...moje...'],
  voidKing: ['Powietrze zgęstniało.', 'Król Pustki: Nawet światło nie śmie tu zostać.'],
  radiance: ['Ul milknie.', 'Radiance: „Wreszcie. Światło wraca po swoje.”'],
  broodMother: ['Nici drżą w ciemności.', 'Matka Miętu: „Wszyscy tu wracają. Nawet ty.”'],
  greatSentinel: ['Wieża przypomina sobie swój rozkaz.', 'Wielki Strażnik: „Nikt nie przechodzi bez rozkazu.”'],
  ancientWarden: ['Kamienie mówią jednym głosem.', 'Prastary Strażnik: „Królestwo pamięta. Królestwo karze.”'],
  voidCrown: ['Korona unosi się nad pustką.', 'Pusta Korona: „Przyjmij mnie. Zostań pustką.”']
};

/* ---------- stan ---------- */
const G = {
  state: 'title', time: 0, room: null, roomId: '', player: null,
  enemies: [], drops: [], particles: [], projectiles: [], tempHazards: [], rings: [],
  boss: null, camera: { x: 0, y: 0 }, shake: 0, hitstop: 0,
  save: loadSave(), visited: {}, bossIntro: {}, interact: null,
  dialog: null, toast: null, trail: [], deadAt: 0, settingsFrom: 'title',
  mode: 'normal', rush: null, mapOpen: false, bossHitsTaken: 0
};

function buildDeco(room) {
  const rnd = mulberry32(hashStr(room.id));
  const th = THEMES[room.theme];
  const layers = [{ f: .12, items: [], color: th.far }, { f: .32, items: [], color: th.mid }];
  for (const L of layers) {
    const count = Math.ceil(room.w / 150);
    for (let i = 0; i < count; i++) L.items.push({ x: rnd() * room.w, y: 140 + rnd() * 350, w: 90 + rnd() * 250, h: 120 + rnd() * 270, s: rnd() * 1000 });
  }
  room._bg = layers; room._deco = []; room._lights = [];
  for (let i = 0; i < Math.ceil(room.w / 100); i++) room._deco.push({ x: rnd() * room.w, y: 110 + rnd() * 580, s: .6 + rnd() * 1.4 });
  for (let i = 0; i < Math.ceil(room.w / 620); i++) room._lights.push({ x: rnd() * room.w, y: 240 + rnd() * Math.max(120, room.h - 420), r: 110 + rnd() * 80, ph: rnd() * 6 });
}
function makePlayer(x, y) {
  const cape = [];
  for (let i = 0; i < 6; i++) cape.push({ x, y: y + 20, vx: 0, vy: 0 });
  return {
    x, y, w: 22, h: 38, vx: 0, vy: 0, facing: 1, cape,
    hp: maxHp(), soul: 30, onGround: false, anim: 0, squash: 0,
    attackTimer: 0, attackCd: 0, attackHits: new Set(),
    spellCd: 0, dashTimer: 0, dashCd: 0, dashDamage: false,
    crystalCharge: 0, crystalReady: false, crystalActive: false,
    jumpBuf: 0, coyote: 0, usedDouble: false, invuln: 0,
    hurtCd: 0, focusTimer: 0, controlLock: 0, fallCd: 0,
    trailT: 0, healTick: 0, regenTick: 0, lastGroundY: y,
    combo: 0, comboTimer: 0, charge: 0, chargeReady: false,
    pogo: false, heavy: false, upper: false, perfectCd: 0, stepT: 0, wallSfxT: 0,
    spam: 0, spamTimer: 0, winded: 0, counter: 0, dashTap: false
  };
}
function spawnEnemy(t, x, y, extra) {
  const d = ETYPE[t];
  const diff = Number.isFinite(settings.difficulty) ? settings.difficulty : 1;
  const hpMul = [0.78, 1, 1.32][diff], dmgMul = [1, 1, 1.5][diff];
  const hp = Math.max(1, Math.round(d.hp * hpMul));
  const e = Object.assign({}, d, {
    t, x, y, w: d.w, h: d.h, hp, maxHp: hp,
    dmg: Math.max(1, Math.round((d.dmg || 1) * dmgMul)), vx: 0, vy: 0,
    stun: 0, stunMeter: 0,
    dir: -1, st: 'idle', tm: 0, tm2: 0, cd: .7 + Math.random(), hurt: 0,
    iframes: 0, dead: false, active: !d.boss, phase2: false, fired: false,
    turnCd: 0, anim: Math.random() * 10, baseY: y, hitWallX: false, onGround: false,
    telegraph: 0
  });
  return Object.assign(e, extra || {});
}
function initRoom(id, spawn) {
  if (!ROOMS[id]) { id = 'crossroads'; spawn = { x: 190, y: 540 }; }
  const room = ROOMS[id];
  G.roomId = id; G.room = room; G.visited[id] = true;
  if (!room._bg) buildDeco(room);
  G.solids = room.solids.slice(); G.doors = (room.doors || []).concat(room.doors2 || []); G.enemies = [];
  (room.enemies || []).forEach(d => G.enemies.push(spawnEnemy(d.t, d.x, d.y)));
  G.boss = null;
  const bd = room.boss;
  const secretOk = !!bd && (!bd.secret || (G.save.defeated['gardens:boss'] && !G.save.defeated[id + ':boss']));
  if (bd && secretOk) {
    G.boss = spawnEnemy(bd.t, bd.x, bd.y, { arenaLeft: bd.arena, active: false, key: id + ':boss', secret: !!bd.secret });
    G.enemies.push(G.boss);
  }
  G.pickups = (room.pickups || []).filter(p => {
    if (p.t === 'lore') return !G.save.lore[id];
    return !G.save.collected[id + ':' + p.id];
  });
  G.drops = []; G.projectiles = []; G.particles = []; G.tempHazards = []; G.rings = []; G.trail = [];
  G.wave = room.waves && !G.save.defeated[id + ':waves'] ? { data: room.waves, group: 0, active: false, done: false } : null;
  if (!G.player) G.player = makePlayer(spawn.x, spawn.y);
  else {
    const p = G.player;
    p.x = spawn.x; p.y = spawn.y; p.vx = 0; p.vy = 0;
    p.hp = clamp(p.hp, 1, maxHp()); p.attackTimer = 0; p.dashTimer = 0; p.focusTimer = 0;
    p.crystalCharge = 0; p.crystalReady = false; p.crystalActive = false;
  }
  if (G.save.shade && G.save.shade.room === id) {
    const sh = G.save.shade;
    G.enemies.push(spawnEnemy('shade', sh.x, sh.y, { isShade: true, hp: 34, active: true, geoValue: sh.geo }));
  }
  G.camera.x = clamp(G.player.x + G.player.w / 2 - VIEW_W / 2, 0, Math.max(0, room.w - VIEW_W));
  G.camera.y = clamp(G.player.y + G.player.h / 2 - VIEW_H / 2, 0, Math.max(0, room.h - VIEW_H));
  G.interact = null;
  setMusic(room.theme);
}

/* ---------- fizyka ---------- */
function solidAt(x, y) {
  for (const s of G.solids) if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) return s;
  return null;
}
function moveEntity(e, dt) {
  e.hitWallX = false;
  e.x += e.vx * dt;
  for (const s of G.solids) if (overlap(e, s)) {
    if (e.vx > 0) e.x = s.x - e.w; else if (e.vx < 0) e.x = s.x + s.w;
    e.vx = 0; e.hitWallX = true;
  }
  e.y += e.vy * dt; e.onGround = false;
  for (const s of G.solids) if (overlap(e, s)) {
    if (e.vy > 0) { e.y = s.y - e.h; e.onGround = true; } else if (e.vy < 0) e.y = s.y + s.h;
    e.vy = 0;
  }
  /* twarde granice lokacji — nic nie wyjdzie poza mapę */
  const maxX = (G.room ? G.room.w : 9999) - e.w;
  if (e.x < 0) { e.x = 0; if (e.vx < 0) e.vx = 0; e.hitWallX = true; }
  else if (e.x > maxX) { e.x = maxX; if (e.vx > 0) e.vx = 0; e.hitWallX = true; }
  if (e.y < -160) { e.y = -160; if (e.vy < 0) e.vy = 0; }
  if (G.room && e.y + e.h > G.room.h) { e.y = G.room.h - e.h; e.vy = 0; e.onGround = true; }
}
function wallDir(e) {
  if (solidAt(e.x - 3, e.y + 8) || solidAt(e.x - 3, e.y + e.h - 8)) return -1;
  if (solidAt(e.x + e.w + 3, e.y + 8) || solidAt(e.x + e.w + 3, e.y + e.h - 8)) return 1;
  return 0;
}
const GRAV = 1850, MAXFALL = 900, MAXSPEED = 240, ACCEL = 3200, FRICTION = 2950, JUMPVEL = -575;

/* ---------- cząstki ---------- */
function part(x, y, vx, vy, life, color, size, kind, grav) {
  if (!settings.particles && G.particles.length > 90) return;
  if (G.particles.length > 520) G.particles.shift();
  G.particles.push({ x, y, vx, vy, life, max: life, color, size: size || 2, kind: kind || 'dot', grav: grav || 0, rot: Math.random() * 6 });
}
function burst(x, y, n, color, spd, life, kind) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = spd * (.25 + Math.random() * .8);
    part(x, y, Math.cos(a) * s, Math.sin(a) * s, life || .55, color, 1 + Math.random() * 2.8, kind || 'dot', kind === 'petal' ? 60 : 190);
  }
}
function ring(x, y, color, max) { G.rings.push({ x, y, r: 4, max: max || 60, life: .35, color }); }
function updateParticles(dt) {
  const p = G.player;
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const q = G.particles[i]; q.life -= dt;
    if (q.kind === 'soul' && p) {
      const dx = p.x + p.w / 2 - q.x, dy = p.y + p.h / 2 - q.y, d = Math.max(1, Math.hypot(dx, dy));
      q.vx = lerp(q.vx, dx / d * 340, dt * 6); q.vy = lerp(q.vy, dy / d * 340, dt * 6);
    }
    if (q.kind === 'petal') q.vx += Math.sin(G.time * 2 + q.rot) * 40 * dt;
    q.vy += (q.grav || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 3;
    if (q.life <= 0) G.particles.splice(i, 1);
  }
  for (let i = G.rings.length - 1; i >= 0; i--) {
    const r = G.rings[i]; r.life -= dt; r.r += (r.max - r.r) * Math.min(1, dt * 9);
    if (r.life <= 0) G.rings.splice(i, 1);
  }
}
function updateCape(p, dt) {
  const th = THEMES[G.room.theme];
  for (let i = 0; i < p.cape.length; i++) {
    const c = p.cape[i], prev = i === 0 ? { x: p.x + p.w / 2 - p.facing * 3, y: p.y + 10 } : p.cape[i - 1];
    const dx = prev.x - c.x, dy = prev.y - c.y, d = Math.max(1, Math.hypot(dx, dy));
    const target = i === 0 ? 9 : 8;
    c.vx += (dx / d * Math.min(d, target) - (c.x - prev.x) * 0) * 14 * dt - p.vx * .35 * dt;
    c.vy += (dy / d * Math.min(d, target)) * 14 * dt + 520 * dt;
    c.vx *= .86; c.vy *= .86;
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (i > 1 && c.y > p.y + p.h + 8) { c.y = p.y + p.h + 8; c.vy *= -.2; }
  }
}

/* ---------- gracz ---------- */
function startAttack(p, kind) {
  const fast = hasCharm('quickSlash') ? .72 : 1;
  const slowAtk = hasCharm('heavyBlow') ? 1.22 : 1;
  p.attackHits = new Set();
  p.heavy = false; p.pogo = false; p.upper = false;
  const spamPenalty = 1 + p.spam * .22;
  if (kind === 'heavy') {
    p.attackTimer = .42 * fast; p.attackCd = .55 * fast * spamPenalty; p.heavy = true;
    ring(p.x + 11, p.y + 19, '#f0d68b', 58);
    burst(p.x + p.w / 2, p.y + p.h / 2, 14, '#f0d68b', 180, .5);
    sfx('crystal');
  } else if (kind === 'pogo') {
    p.attackTimer = .24 * fast; p.attackCd = .27 * fast * spamPenalty;
    p.pogo = true; p.combo = 0; sfx('slash');
  } else if (kind === 'upper') {
    p.attackTimer = .26 * fast; p.attackCd = .36 * fast * spamPenalty;
    p.upper = true; p.combo = 0;
    p.vy = Math.min(p.vy, -250);
    ring(p.x + p.w / 2, p.y - 8, '#bfe6d2', 46); sfx('double');
  } else {
    p.combo = p.comboTimer > 0 ? (p.combo + 1) % 3 : 0;
    p.comboTimer = .55;
    p.attackTimer = [.23, .21, .34][p.combo] * fast * slowAtk;
    p.attackCd = [.28, .26, .44][p.combo] * fast * slowAtk * spamPenalty;
    sfx('slash');
  }
}
function doDash(p, crystal) {
  p.dashTimer = crystal ? .34 : .2; p.dashCd = crystal ? .95 : .74;
  p.vx = p.facing * (crystal ? 940 : 660); p.vy = 0;
  p.invuln = Math.max(p.invuln, crystal ? .55 : .28);
  p.dashDamage = hasCharm('sharpShadow'); p.crystalActive = !!crystal;
  p.spam = 0; p.spamTimer = 0; p.winded = 0; p.counter = crystal ? 3.5 : 3.2;
  p.attackTimer = 0; p.dashTap = false;
  if (crystal) {
    burst(p.x + p.w / 2, p.y + p.h / 2, 26, '#a8f0f2', 240, .6);
    ring(p.x, p.y + 20, '#b7f4f5', 90); sfx('crystal');
  } else sfx('dash');
}
function updatePlayer(dt) {
  const p = G.player;
  p.anim += dt; p.squash = lerp(p.squash, 0, Math.min(1, dt * 9));
  p.invuln = Math.max(0, p.invuln - dt); p.hurtCd = Math.max(0, p.hurtCd - dt);
  p.attackCd = Math.max(0, p.attackCd - dt); p.spellCd = Math.max(0, p.spellCd - dt);
  p.dashCd = Math.max(0, p.dashCd - dt); p.controlLock = Math.max(0, p.controlLock - dt);
  p.fallCd = Math.max(0, p.fallCd - dt);
  p.winded = Math.max(0, p.winded - dt);
  p.counter = Math.max(0, p.counter - dt);
  p.spamTimer = Math.max(0, p.spamTimer - dt);
  if (p.spamTimer === 0) p.spam = 0;
  if (p.attackTimer > 0) p.attackTimer -= dt;
  const wasGround = p.onGround;
  const locked = p.controlLock > 0;
  const slow = hasCharm('heavyBlow') ? 1.22 : 1;

  if (!locked) {
    p.comboTimer = Math.max(0, p.comboTimer - dt);
    p.perfectCd = Math.max(0, p.perfectCd - dt);
    if (down('attack') && p.attackTimer <= 0 && p.attackCd <= 0 && !p.pogo) {
      p.charge += dt * (hasCharm('heavyHands') ? 2 : 1);
      if (p.charge > .55 && !p.chargeReady) { p.chargeReady = true; ring(p.x + 11, p.y + 19, '#e8c46b', 40); sfx('chargeReady'); }
    }
    if (!down('attack') && p.charge > 0) {
      if (p.chargeReady && p.attackCd <= 0) startAttack(p, 'heavy');
      p.charge = 0; p.chargeReady = false;
    }
    if (hit('attack') && p.attackCd <= 0 && p.dashTimer <= 0 && !p.chargeReady) {
      if (p.winded > 0) { sfx('empty'); toast('Zmęczona — zrób unik!', 1); }
      else {
        p.spam = p.spamTimer > 0 ? p.spam + 1 : 0;
        if (p.spam >= 4) {
          p.winded = 1.0; p.spam = 0; p.spamTimer = 0;
          sfx('empty'); ring(p.x + 11, p.y + 19, '#8a7f6b', 40);
          toast('Zmęczona — zrób unik!', 1.3);
        } else {
          p.spamTimer = .85;
          const kind = down('focus') && !p.onGround ? 'pogo' : down('jump') ? 'upper' : 'light';
          startAttack(p, kind);
        }
      }
    }
    if (hit('spell') && p.spellCd <= 0 && p.soul >= 33 && p.dashTimer <= 0) {
      if (down('focus') && G.save.spell >= 2) {
        p.soul -= 33; p.spellCd = .6; p.invuln = Math.max(p.invuln, .45);
        ring(p.x + p.w / 2, p.y + p.h / 2, '#b9a4e0', 110);
        burst(p.x + p.w / 2, p.y + p.h / 2, 28, '#c6b2e8', 260, .7);
        for (const e of G.enemies) if (!e.dead && dist(e.x, e.y, p.x, p.y) < 110) damageEnemy(e, 30, 0);
        sfx('spell');
      } else {
        p.soul -= 33; p.spellCd = .34;
        const big = G.save.spell >= 2;
        G.projectiles.push({
          x: p.x + (p.facing > 0 ? p.w : -20), y: p.y + 6, w: big ? 26 : 20, h: big ? 24 : 18,
          vx: p.facing * 540, vy: 0, life: 1.2, dmg: big ? 32 : 24, owner: 'player',
          type: big ? 'spiritBig' : 'spirit', pierce: big ? 5 : 3
        });
        burst(p.x + p.w / 2, p.y + 16, 14, '#a7e6d8', 160, .45); sfx('spell');
      }
    }
    /* unik / kryształowy unik */
    const dashPressed = hit('dash'), dashHeld = down('dash');
    const canDash = G.save.abilities.dash && p.dashCd <= 0 && p.dashTimer <= 0;
    if (p.crystalReady && !dashHeld && canDash) {
      p.crystalReady = false; p.crystalCharge = 0; doDash(p, true);
    } else if (G.save.abilities.crystalDash && dashHeld && p.onGround && canDash) {
      if (dashPressed) p.dashTap = true;
      p.crystalCharge += dt;
      if (p.crystalCharge > .38 && !p.crystalReady) { p.crystalReady = true; p.dashTap = false; sfx('chargeReady'); ring(p.x + p.w / 2, p.y + p.h / 2, '#9cecf0', 46); }
      if (p.crystalReady && Math.random() < dt * 30) part(p.x + (Math.random() - .5) * 26, p.y + p.h, (Math.random() - .5) * 60, -90, .4, '#b7f4f5', 2, 'dot', -40);
    } else if (!dashHeld && p.crystalReady) {
      p.crystalReady = false; p.crystalCharge = 0; p.dashTap = false;
    } else if (dashPressed && canDash) {
      p.crystalCharge = 0; p.crystalReady = false; doDash(p, false);
    } else if (!dashHeld && p.dashTap && canDash) {
      p.crystalCharge = 0; p.crystalReady = false; doDash(p, false);
    } else if (!dashHeld) p.crystalCharge = Math.max(0, p.crystalCharge - dt * 2);

    /* koncentracja / leczenie */
    const healTime = hasCharm('quickFocus') ? .38 : .76;
    if (down('focus') && p.onGround && p.soul >= 33 && p.hp < maxHp() && p.dashTimer <= 0 && !p.crystalReady) {
      p.focusTimer += dt; p.healTick -= dt;
      if (p.healTick <= 0) {
        p.healTick = .06;
        part(p.x + p.w / 2 + (Math.random() - .5) * 26, p.y + p.h, (Math.random() - .5) * 30, -70, .7, '#9ce0c8', 2, 'soul', -40);
      }
      if (p.focusTimer >= healTime) {
        p.focusTimer = 0; p.soul -= 33; p.hp = Math.min(maxHp(), p.hp + 1);
        burst(p.x + p.w / 2, p.y + p.h / 2, 18, '#b6f0d3', 140, .7); ring(p.x + 11, p.y + 19, '#a8e8cd', 40); sfx('heal');
      }
    } else p.focusTimer = 0;

    if (hasCharm('soulFont') && p.soul < 100 && !p.onGround) {
      p.regenTick += dt;
      if (p.regenTick > 1.6) { p.regenTick = 0; p.soul = Math.min(100, p.soul + 2); }
    }
    if (hasCharm('hiveblood') && p.hp < maxHp()) {
      p.regenTick += dt;
      if (p.regenTick > 4.5) { p.regenTick = 0; p.hp++; part(p.x + 11, p.y + 19, 0, -30, .7, '#f0d68b', 3, 'soul', 0); }
    }

    const digitalAx = (down('right') ? 1 : 0) - (down('left') ? 1 : 0);
    const ax = Math.abs(padAxisX) > .18 ? padAxisX : digitalAx;
    if (p.dashTimer > 0) { p.vx = p.facing * (p.crystalActive ? 940 : 650); p.vy = 0; p.trailT -= dt;
      if (p.trailT <= 0) { p.trailT = .025; G.trail.push({ x: p.x, y: p.y, life: .26, facing: p.facing, crystal: p.crystalActive }); }
    } else if (p.crystalReady) { p.vx *= .7; }
    else {
      if (Math.abs(ax) > .01) { p.vx += ax * ACCEL * dt; if (Math.abs(ax) > .15) p.facing = Math.sign(ax); }
      else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), FRICTION * dt);
      p.vx = clamp(p.vx, -MAXSPEED, MAXSPEED);
    }

    if (hit('jump')) p.jumpBuf = .13;
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    p.coyote = p.onGround ? .1 : Math.max(0, p.coyote - dt);
    const wd = wallDir(p);
    if (p.jumpBuf > 0 && p.dashTimer <= 0 && !p.crystalReady) {
      if (p.coyote > 0) {
        p.vy = JUMPVEL; p.coyote = 0; p.jumpBuf = 0; p.usedDouble = false; p.squash = -.35;
        burst(p.x + p.w / 2, p.y + p.h, 8, '#a9bfae', 100, .35); sfx('jump');
      } else if (wd !== 0 && !p.onGround) {
        p.vy = JUMPVEL; p.vx = -wd * 320; p.facing = -wd; p.jumpBuf = 0; p.usedDouble = false;
        burst(p.x + (wd < 0 ? 0 : p.w), p.y + p.h / 2, 9, '#a9bfae', 110, .35); sfx('jump');
      } else if (G.save.abilities.doubleJump && !p.usedDouble) {
        p.vy = JUMPVEL * .92; p.usedDouble = true; p.jumpBuf = 0; p.squash = -.3;
        burst(p.x + p.w / 2, p.y + p.h / 2, 16, '#b9e7d5', 160, .5); ring(p.x + 11, p.y + 19, '#a8e8d0', 48); sfx('double');
      }
    }
    if (p.vy < 0 && !down('jump') && p.dashTimer <= 0) p.vy += GRAV * 1.5 * dt;
    if (!p.onGround && wd !== 0 && ax === wd && p.vy > 0 && p.dashTimer <= 0) {
      p.vy = Math.min(p.vy, 130);
      if (Math.random() < dt * 20) part(p.x + (wd < 0 ? 0 : p.w), p.y + Math.random() * p.h, 0, 40, .35, '#8ba394', 2);
      p.wallSfxT -= dt;
      if (p.wallSfxT <= 0) { p.wallSfxT = .22; sfxAt('wall', p.x); }
    }
  }
  if (p.dashTimer <= 0) p.vy = Math.min(p.vy + GRAV * dt, MAXFALL);
  if (p.dashTimer > 0) { p.dashTimer -= dt; if (p.dashTimer <= 0) p.crystalActive = false; }
  const oldX = p.x, oldY = p.y, fallSpeed = p.vy;
  moveEntity(p, dt);
  if (p.onGround && !wasGround) {
    p.squash = .45; p.usedDouble = false; p.coyote = .1;
    burst(p.x + p.w / 2, p.y + p.h, 10, '#9fb4a5', 90, .35);
    if (fallSpeed > 260) { sfxAt('land', p.x); if (settings.shake && fallSpeed > 520) G.shake = Math.max(G.shake, .12); }
    if (oldY + p.h < p.y + p.h - 4) G.shake = Math.max(G.shake, .12);
  }
  if (p.onGround) {
    p.lastGroundY = p.y;
    p.stepT -= dt;
    if (Math.abs(p.vx) > 85 && p.stepT <= 0 && p.dashTimer <= 0) {
      p.stepT = .17 + Math.random() * .05; sfxAt('step', p.x);
    }
  }
  updateCape(p, dt);

  let reach = (hasCharm('longNail') ? 54 : 0) + NAIL_REACH[G.save.nail] + (p.crystalActive ? 14 : 0);
  let activeEnd = (hasCharm('quickSlash') ? .15 : .2) * slow;
  if (p.heavy) { reach *= 1.35; activeEnd = .28; }
  else if (p.upper) { activeEnd = .22; }
  else if (p.pogo) { reach *= .9; activeEnd = .2; }
  else if (p.combo === 2) { reach *= 1.18; activeEnd = .27; }
  if (p.attackTimer > 0 && p.attackTimer < activeEnd) {
    const hb = p.pogo
      ? { x: p.x - 6, y: p.y + p.h - 6, w: p.w + 12, h: 36 }
      : p.upper
        ? { x: p.x - 6, y: p.y - 48, w: p.w + 12, h: 46 }
        : { x: p.facing > 0 ? p.x + p.w - 2 : p.x - reach + 2, y: p.y - 3, w: reach, h: p.h + 8 };
    for (const e of G.enemies) {
      if (e.dead || p.attackHits.has(e)) continue;
      if (overlap(hb, e)) {
        p.attackHits.add(e);
        let dmg = NAIL_DMG[G.save.nail];
        if (hasCharm('heavyBlow')) dmg *= 1.6;
        if (p.heavy) dmg *= 2.4;
        else if (p.upper) dmg *= 1.35;
        else if (p.pogo) dmg *= .85;
        else dmg *= [1, 1.15, 1.8][p.combo] / (1 + p.spam * .3);
        if (p.counter > 0) dmg *= 2;
        if (hasCharm('lastStand') && p.hp === 1) dmg *= 1.5;
        if (e.t === 'armored' && !p.heavy && p.counter <= 0) dmg *= .45;
        /* wróg w windupie ma pancerz — zwykłe uderzenie odbija się i kontruje */
        const guarded = e.telegraph > 0 && !p.heavy && !p.pogo && !p.upper && p.counter <= 0;
        if (guarded) dmg *= .35;
        const dealt = Math.max(1, Math.round(dmg));
        damageEnemy(e, dealt, p.facing * (p.heavy ? 340 : 195));
        if (p.upper && !e.dead) e.vy = -280;
        if (p.counter > 0) ring(e.x + e.w / 2, e.y + e.h / 2, '#a8f0f2', 40);
        if (guarded && !e.dead && p.invuln <= 0) hurtPlayer(1, p.x < e.x ? -1 : 1, e);
        p.soul = Math.min(100, p.soul + (hasCharm('soulCatcher') ? 11 : 7) + (p.pogo && hasCharm('soulEcho') ? 8 : 0));
        G.save.combos++;
        if (G.save.combos > G.save.bestCombo) G.save.bestCombo = G.save.combos;
        if (p.combo === 2) sfx('combo3');
        if (p.pogo) {
          p.vy = -430; p.usedDouble = false; p.attackTimer = 0; p.jumpBuf = 0;
          burst(p.x + p.w / 2, p.y + p.h, 14, '#cfe8d8', 180, .5);
          ring(p.x + 11, p.y + p.h, '#cfe8d8', 48); sfx('double');
        }
      }
    }
  }
  if (p.dashTimer > 0) {
    for (const e of G.enemies) {
      if (e.dead || e.dashHit === G.time) continue;
      const dangerous = p.crystalActive || p.dashDamage;
      if (dangerous && overlap(p, e)) { e.dashHit = G.time; damageEnemy(e, p.crystalActive ? 22 : 12, p.facing * 230); }
    }
  }
  for (let i = G.trail.length - 1; i >= 0; i--) { G.trail[i].life -= dt; if (G.trail[i].life <= 0) G.trail.splice(i, 1); }
  if (p.y + p.h >= G.room.h) {
    if (p.fallCd <= 0) {
      p.fallCd = 1.2; hurtPlayer(1, 0, null, true);
      burst(p.x + p.w / 2, G.room.h - 6, 18, '#a9bfae', 150, .5);
      p.x = G.save.bench.x; p.y = G.save.bench.y - 50; p.vx = 0; p.vy = 0;
      toast('Wróciłaś do ostatniej ławki', 1.8);
    } else {
      p.y = G.room.h - p.h; p.vy = 0; p.onGround = true;
    }
  }
  void oldX;
}

/* ---------- obrażenia ---------- */
function hurtPlayer(dmg, dir, src, ignoreInvuln) {
  const p = G.player;
  if (!p || G.state !== 'playing') return;
  if (!ignoreInvuln && p.invuln > 0 && p.dashTimer > 0 && p.perfectCd <= 0) {
    p.perfectCd = .6; p.soul = Math.min(100, p.soul + 14); p.counter = 4.0;
    p.spam = 0; p.spamTimer = 0; p.winded = 0; G.hitstop = Math.max(G.hitstop, .13);
    ring(p.x + 11, p.y + 19, '#a8f0f2', 74); burst(p.x + 11, p.y + 19, 18, '#a8f0f2', 200, .5);
    sfx('parry'); toast('Doskonały unik +14 duszy', 1.2); return;
  }
  if (!ignoreInvuln && (p.invuln > 0 || p.hurtCd > 0)) return;
  G.save.combos = 0;
  if (G.boss && G.boss.active && !G.boss.dead) G.bossHitsTaken++;
  p.hp -= dmg; p.invuln = 1.05; p.hurtCd = .55; p.controlLock = .22; p.focusTimer = 0; p.crystalReady = false;
  p.vx = (dir || (p.facing > 0 ? -1 : 1)) * 320; p.vy = -270;
  if (settings.shake) G.shake = Math.max(G.shake, .38);
  G.hitstop = Math.max(G.hitstop, .06);
  burst(p.x + p.w / 2, p.y + p.h / 2, 16, '#d7dfd2', 200, .5);
  ring(p.x + 11, p.y + 19, '#d7dfd2', 44); sfx('hurt');
  if (hasCharm('thorns') && src && !src.dead) damageEnemy(src, 7, (dir || 1) * -130);
  if (p.hp <= 0) die();
}
function damageEnemy(e, dmg, kb) {
  if (e.dead || e.iframes > 0) return;
  const stunMul = e.stunned > 0 ? 1.5 : 1;
  e.hp -= dmg * stunMul; e.iframes = .13; e.hurt = .15; e.vx += kb;
  e.stunMeter = (e.stunMeter || 0) + dmg;
  const limit = e.boss ? 75 : 24;
  if (!e.dead && e.stunMeter >= limit && e.stun <= 0) {
    e.stun = e.boss ? 1.1 : .75; e.stunMeter = 0; e.st = 'stunned'; e.telegraph = 0;
    burst(e.x + e.w / 2, e.y + e.h / 2, 20, '#f0d68b', 190, .6);
    ring(e.x + e.w / 2, e.y + e.h / 2, '#f0d68b', 70);
    sfxAt('stun', e.x); toast('Ogłuszony!', .9);
  }
  G.hitstop = Math.max(G.hitstop, e.boss ? .05 : .035);
  burst(e.x + e.w / 2, e.y + e.h / 2, 8, '#d6e2d5', 170, .38);
  ring(e.x + e.w / 2, e.y + e.h / 2, '#dce8dc', e.boss ? 70 : 28); sfx('hit');
  if (e.boss && !e.phase2 && e.hp <= e.maxHp * .5 && e.hp > 0) {
    e.phase2 = true; if (settings.shake) G.shake = .6;
    burst(e.x + e.w / 2, e.y + e.h / 2, 38, '#e15f6d', 280, .9);
    ring(e.x + e.w / 2, e.y + e.h / 2, '#e15f6d', 150); sfx('phase'); toast('Wróg zmienia taktykę!', 1.8);
  }
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; G.save.kills++;
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  burst(cx, cy, e.boss ? 70 : 20, e.boss ? '#e7c98d' : '#a9c4b2', e.boss ? 350 : 200, e.boss ? 1.3 : .65);
  ring(cx, cy, '#f0e0b0', e.boss ? 200 : 48);
  if (settings.shake) G.shake = Math.max(G.shake, e.boss ? .9 : .12);
  if (e.boss && G.mode === 'rush' && G.rush) {
    sfx('boss'); G.hitstop = Math.max(G.hitstop, .16);
    G.rush.index++;
    if (G.rush.index >= RUSH_LIST.length) finishRush(true);
    else { toast('Boss ' + G.rush.index + '/' + RUSH_LIST.length + ' pokonany!', 2); G.rush.nextAt = G.time + 2.2; }
    return;
  }
  if (e.isShade) {
    G.save.shade = null; G.save.quests.shadeDone = true;
    G.save.geo += Math.round(e.geoValue || 0); persist();
    toast('Odzyskano utracone geo', 2); sfx('pickup');
  } else {
    if (e.t === 'spider') G.save.quests.spiders++;
    if (!e.boss) sfxAt('enemyDie', cx);
    const n = e.boss ? 16 : 2;
    for (let i = 0; i < n; i++) G.drops.push({
      x: cx + (Math.random() - .5) * e.w, y: cy, vx: (Math.random() - .5) * 210,
      vy: -90 - Math.random() * 170, val: Math.ceil(e.geo / n), t: Math.random() * 6, life: 16
    });
    if (e.soul) {
      for (let i = 0; i < Math.min(9, 2 + e.soul / 3); i++) part(cx, cy, (Math.random() - .5) * 190, -Math.random() * 130, 1, '#9ce3d0', 2.5, 'soul', 0);
      G.player.soul = Math.min(100, G.player.soul + e.soul);
    }
  }
  if (e.boss) {
    G.save.defeated[e.key] = true;
    unlockAchievement('firstBoss', 'Pierwszy krok w ciemność');
    if (G.bossHitsTaken === 0 && !G.save.noHitBosses.includes(e.t)) {
      G.save.noHitBosses.push(e.t); G.save.geo += 100;
      toast('Boss bez obrażeń! +100 geo', 3); unlockAchievement('noHit', 'Nieugięta');
    }
    persist(); sfx('boss'); G.hitstop = Math.max(G.hitstop, .16);
    if (G.state === 'playing') {
      const reward = {
        mossKnight: () => { G.save.nail = Math.max(2, G.save.nail); openDialog('', ['Strażnik Mchu nieruchomieje.', 'Z jego pancerza wyciągasz ostrze — pazur poziomu II.', 'Pamiętaj: unik (L) otwiera kontrę i przerywa zmęczenie.'], () => toast('Pazur poziom II', 3)); },
        mantisLord: () => { G.save.nail = Math.max(2, G.save.nail); openDialog('', ['Ostrza opadają.', 'Modliszka oddaje ci swój pazur — ostrzejszy niż twój.'], () => toast('Pazur ulepszony: poziom II', 3)); },
        sentinel: () => { G.save.notches++; openDialog('', ['Sentynel upada.', 'Z jego uprzęży wyciągasz dodatkowy slot na amulet.', 'Pamiętaj: uderzenia w powietrzu i uniki otwierają kontrę.'], () => toast('Dodatkowy slot amuletu', 3)); },
        shadeLord: () => { G.save.spell = 2; openDialog('', ['Cień rozprasza się w popiół.', 'Twoje zaklęcie staje się potężniejsze. Przytrzymaj S + K w powietrzu.'], () => toast('Zaklęcie ulepszone', 3)); },
        voidKing: () => openDialog('Król Pustki', ['...korona... pęka...', 'Światło, którego nikt nie pamiętał, wraca do ogrodów.'], () => endGame(false)),
        radiance: () => openDialog('Radiance', ['„Myślałaś, że światło cię ocali?”', '„Światło jest głodne. A ty jesteś pierwszym kęsem.”', '...potem zapada cisza.'], () => endGame(true)),
        broodMother: () => { G.save.nail = Math.max(4, G.save.nail); openDialog('', ['Matka Miętu zapada się w niciach.', 'Jej pancerz staje się twoim ostrzem — pazur poziomu IV.'], () => toast('Pazur poziom IV', 3)); },
        greatSentinel: () => { G.save.notches++; openDialog('', ['Wielki Strażnik składa broń.', 'Z jego uprzęży wyjmujesz amulet i dodatkowy slot.'], () => toast('Slot amuletu i nowy amulet', 3)); },
        ancientWarden: () => { G.save.spell = 3; openDialog('', ['Prastary Strażnik milknie.', 'Z jego pieczęci uczysz się trzeciego zaklęcia: Przebłysku.'], () => toast('Zaklęcie poziom III', 3)); },
        voidCrown: () => openDialog('Pusta Korona', ['„Nie... jestem... pusta...”', 'Korona pęka. Pustka wreszcie oddaje oddech.'], () => endGame('crown'))
      };
      if (reward[e.t]) { reward[e.t](); persist(); }
    }
  }
}
function die() {
  if (G.state === 'dead') return;
  const p = G.player;
  if (G.mode === 'rush' && G.rush) {
    burst(p.x + p.w / 2, p.y + p.h / 2, 46, '#d9dfd5', 280, 1.2); sfx('die');
    finishRush(false); return;
  }
  G.save.shade = { room: G.roomId, x: p.x, y: p.y, geo: G.save.geo };
  G.save.geo = 0; G.save.deaths++; persist();
  G.state = 'dead'; G.deadAt = G.time;
  burst(p.x + p.w / 2, p.y + p.h / 2, 46, '#d9dfd5', 280, 1.2);
  ring(p.x + 11, p.y + 19, '#d9dfd5', 140); sfx('die');
  $('death').classList.remove('hidden');
}
function respawn() {
  $('death').classList.add('hidden');
  const p = G.player;
  p.hp = maxHp(); p.soul = 0; p.vx = 0; p.vy = 0; p.invuln = 1.6; p.controlLock = .3;
  initRoom(G.save.bench.room, { x: G.save.bench.x, y: G.save.bench.y - 46 });
  G.state = 'playing';
}

/* ---------- wrogowie ---------- */
function enemyShoot(e, vx, vy, type, dmg, life) {
  G.projectiles.push({ x: e.x + e.w / 2 - 5, y: e.y + e.h / 2 - 5, w: 10, h: 10, vx, vy, life: life || 2.2, dmg: dmg || 1, owner: 'enemy', type: type || 'orb' });
}
function wave(e, dir, speed, dmg) {
  G.projectiles.push({ x: e.x + e.w / 2, y: e.y + e.h - 14, w: 28, h: 14, vx: dir * speed, vy: 0, life: 1.5, dmg: dmg || 1, owner: 'enemy', type: 'wave' });
}
function updateEnemies(dt) {
  const p = G.player;
  for (let i = G.enemies.length - 1; i >= 0; i--) {
    const e = G.enemies[i];
    if (e.dead) { G.enemies.splice(i, 1); continue; }
    e.iframes = Math.max(0, e.iframes - dt); e.hurt = Math.max(0, e.hurt - dt);
    e.stun = Math.max(0, (e.stun || 0) - dt);
    e.stunMeter = Math.max(0, (e.stunMeter || 0) - dt * 3);
    e.telegraph = Math.max(0, e.telegraph - dt);
    e.tm += dt; e.cd -= dt; e.anim += dt;
    if (e.stun > 0) {
      e.vx *= .82;
      if (e.t === 'flyer' || e.t === 'bee') {
        e.vy *= .82; e.x += e.vx * dt; e.y += e.vy * dt;
        e.x = clamp(e.x, 0, G.room.w - e.w); e.y = clamp(e.y, 12, G.room.h - e.h - 8);
      } else {
        e.vy = Math.min(e.vy + GRAV * dt, MAXFALL); moveEntity(e, dt);
      }
      if (overlap(p, e)) hurtPlayer(e.dmg || 1, p.x < e.x ? -1 : 1, e);
      continue;
    }
    if (e.boss && !e.active && p.x + p.w > e.arenaLeft && G.state === 'playing') {
      e.active = true; G.bossHitsTaken = 0; if (settings.shake) G.shake = .5; sfx('boss');
      if (!G.bossIntro[G.roomId]) {
        G.bossIntro[G.roomId] = true;
        openDialog(e.name.toUpperCase(), BOSS_INTRO[e.t] || ['...'], null);
      }
    }
    if (!e.active && e.boss) continue;
    switch (e.t) {
      case 'crawler': case 'spider': case 'elite': {
        e.vx = e.dir * e.speed;
        const ahead = solidAt(e.x + (e.dir > 0 ? e.w + 6 : -6), e.y + e.h + 8);
        if ((e.hitWallX || !ahead) && (e.turnCd || 0) <= 0) { e.dir *= -1; e.turnCd = .25; }
        e.turnCd = Math.max(0, e.turnCd - dt);
        e.vy = Math.min(e.vy + GRAV * dt, MAXFALL); moveEntity(e, dt);
        if ((e.t === 'spider' || e.t === 'elite') && e.onGround && e.cd <= 0) {
          e.vy = e.t === 'elite' ? -470 : -380; e.vx = e.dir * (e.t === 'elite' ? 260 : 170);
          e.cd = e.t === 'elite' ? 1.8 : 2.2;
        }
        break;
      }
      case 'flyer': case 'bee': {
        const bee = e.t === 'bee';
        const dx = (p.x + p.w / 2) - (e.x + e.w / 2), dy = (p.y + p.h / 2) - (e.y + e.h / 2);
        const d = Math.max(1, Math.hypot(dx, dy));
        if (e.st === 'dive') {
          const sp = bee ? 450 : 350;
          e.vx = lerp(e.vx, dx / d * sp, Math.min(1, dt * 7));
          e.vy = lerp(e.vy, dy / d * sp, Math.min(1, dt * 7));
          e.x += e.vx * dt; e.y += e.vy * dt; e.tm2 += dt;
          if (e.tm2 > (bee ? .8 : 1.15) || d < 26 || e.y > G.room.h - 70) {
            e.st = 'hover'; e.tm = 0; e.baseY = clamp(e.y, 70, G.room.h - 130);
            e.vx = 0; e.vy = 0; e.cd = bee ? 1.5 : 2.1;
          }
        } else {
          e.x += Math.sin(e.anim * .9) * (bee ? 46 : 26) * dt + clamp(dx, -70, 70) * dt * (bee ? .8 : .5);
          e.y = e.baseY + Math.sin(e.anim * (bee ? 3.2 : 2.2)) * (bee ? 28 : 20);
          if (d < (bee ? 400 : 330) && e.cd <= 0) {
            e.st = 'dive'; e.tm2 = 0; e.cd = bee ? 2.2 : 3.0;
            e.vx = dx / d * 180; e.vy = dy / d * 180;
          }
        }
        e.x = clamp(e.x, 0, G.room.w - e.w);
        e.y = clamp(e.y, 12, G.room.h - e.h - 8);
        break;
      }
      case 'shooter': {
        e.y = e.baseY + Math.sin(e.anim * 1.6) * 5;
        if (e.cd <= 0 && dist(e.x, e.y, p.x, p.y) < 530) {
          const dx = p.x + p.w / 2 - (e.x + e.w / 2), dy = p.y + p.h / 2 - (e.y + e.h / 2), d = Math.max(1, Math.hypot(dx, dy));
          enemyShoot(e, dx / d * 235, dy / d * 235, 'orb', 1, 2.5); e.cd = 2.1;
        }
        break;
      }
      case 'armored': {
        e.vx = e.dir * e.speed;
        if (e.hitWallX) e.dir *= -1;
        e.vy = Math.min(e.vy + GRAV * dt, MAXFALL); moveEntity(e, dt);
        if (e.cd <= 0 && dist(e.x, e.y, p.x, p.y) < 220) {
          e.telegraph = .45; e.dir = Math.sign(p.x - e.x) || e.dir;
          e.vx = e.dir * 330; e.cd = 2.6;
        }
        break;
      }
      case 'shade': {
        const dx = (p.x + p.w / 2) - (e.x + e.w / 2);
        e.dir = Math.sign(dx) || e.dir; e.vx = e.dir * e.speed;
        e.vy = Math.min(e.vy + GRAV * dt, MAXFALL); moveEntity(e, dt);
        if (e.hitWallX && e.vy > 0) e.vy = -430;
        break;
      }
      default: if (e.boss) bossAI(e, dt, p); break;
    }
    if (overlap(p, e)) hurtPlayer(e.dmg || 1, p.x < e.x ? -1 : 1, e);
  }
}
function bossAI(e, dt, p) {
  const dx = (p.x + p.w / 2) - (e.x + e.w / 2);
  const dir = Math.sign(dx) || e.dir;
  const fast = e.phase2 ? 1.35 : 1;
  e.vy = Math.min(e.vy + GRAV * dt, MAXFALL);
  if (p.x < e.arenaLeft + 10) p.x = e.arenaLeft + 10;
  const go = st => { e.st = st; e.tm = 0; e.fired = false; if (st === 'charge' || st === 'dash' || st === 'lunge' || st === 'crouch' || st === 'slam' || st === 'summon') e.telegraph = .3; };
  const rec = t => { if (e.tm > (t || .55) / fast) go('idle'); };

  switch (e.t) {
    case 'mossKnight':
      if (e.st === 'idle') { e.vx *= .82; if (e.tm > .9 / fast) { e.dir = dir; go(Math.random() < .55 ? 'crouch' : 'charge'); } }
      else if (e.st === 'crouch') { e.vx = 0; if (e.tm > .5 / fast) { e.st = 'leap'; e.tm = 0; e.vy = -540; e.vx = dir * 280 * fast; } }
      else if (e.st === 'leap') { if (e.onGround) { wave(e, -1, 330 * fast); wave(e, 1, 330 * fast); ring(e.x + 25, e.y + 50, '#c9a77f', 130); if (settings.shake) G.shake = .5; go('recover'); } }
      else if (e.st === 'charge') { e.vx = dir * 335 * fast; if (e.tm > 1 / fast || e.hitWallX) { go('recover'); if (settings.shake) G.shake = .25; } }
      else if (e.st === 'recover') { e.vx *= .8; rec(.65); }
      break;
    case 'mantisLord':
      if (e.st === 'idle') { e.vx *= .78; if (e.tm > .55 / fast) { e.dir = dir; go(Math.random() < .5 ? 'dash' : 'volley'); } }
      else if (e.st === 'dash') {
        e.vx = dir * 480 * fast;
        if (e.tm > .45 / fast || e.hitWallX) {
          burst(e.x + e.w / 2, e.y + e.h / 2, 14, '#d8e8dc', 180, .4);
          if (!e.fired) { e.fired = true; wave(e, -1, 360); wave(e, 1, 360); }
          go('recover');
        }
      } else if (e.st === 'volley') {
        e.vx = 0;
        if (e.tm > .3 && !e.fired) {
          e.fired = true;
          for (const s of [-1, 1]) for (let k = 0; k < 3; k++) enemyShoot(e, s * (170 + k * 80), -220 + k * 110, 'blade', 1, 2.2);
        }
        if (e.tm > .8 / fast) go('recover');
      } else if (e.st === 'recover') { e.vx *= .75; rec(.42); }
      break;
    case 'sentinel':
      if (e.st === 'idle') { e.vx *= .85; if (e.tm > .7 / fast) { e.dir = dir; const r = Math.random(); go(r < .45 ? 'dash' : r < .8 ? 'volley' : 'jump'); } }
      else if (e.st === 'dash') { e.vx = dir * 480 * fast; if (e.tm > .55 / fast || e.hitWallX) { go('recover'); if (settings.shake) G.shake = .3; } }
      else if (e.st === 'volley') { e.vx = 0; if (e.tm > .35 / fast && !e.fired) { e.fired = true; for (let i = -1; i <= 1; i++) enemyShoot(e, i * 155 * fast + dir * 120, -60, 'orb', 1, 2.4); } if (e.tm > .8 / fast) go('recover'); }
      else if (e.st === 'jump') { if (e.tm < .1 && e.onGround) { e.vy = -520; e.vx = dir * 180; } if (e.onGround && e.tm > .25) { wave(e, -1, 300); wave(e, 1, 300); go('recover'); } }
      else if (e.st === 'recover') { e.vx *= .8; rec(.55); }
      break;
    case 'shadeLord':
      if (e.st === 'idle') { e.vx *= .8; if (e.tm > .6 / fast) { e.dir = dir; const r = Math.random(); go(r < .4 ? 'lunge' : r < .75 ? 'fan' : 'summon'); } }
      else if (e.st === 'lunge') { e.vx = dir * 450 * fast; if (e.tm > .5 / fast || e.hitWallX) go('recover'); }
      else if (e.st === 'fan') { e.vx = 0; if (e.tm > .3 / fast && !e.fired) { e.fired = true; for (let i = -2; i <= 2; i++) enemyShoot(e, dir * 180 + i * 55, i * 70, 'orb', 1, 2.2); } if (e.tm > .75 / fast) go('recover'); }
      else if (e.st === 'summon') { e.vx = 0; if (e.tm > .45 / fast && !e.fired) { e.fired = true; for (let i = 0; i < 2; i++) { const s = spawnEnemy('shade', clamp(e.x + (i ? 130 : -130), 10, G.room.w - 40), e.y, { active: true, hp: 18 }); G.enemies.push(s); burst(s.x, s.y + 10, 14, '#6f8fa0', 150, .5); } } if (e.tm > .9 / fast) go('recover'); }
      else if (e.st === 'recover') { e.vx *= .8; rec(.5); }
      break;
    case 'voidKing': case 'radiance': {
      const rad = e.t === 'radiance';
      if (e.st === 'idle') { e.vx *= .82; if (e.tm > (e.phase2 ? .4 : .7)) { e.dir = dir; const r = Math.random(); go(r < .3 ? 'dash' : r < .55 ? 'fan' : r < .8 ? 'slam' : 'summon'); } }
      else if (e.st === 'dash') { e.vx = dir * (e.phase2 ? 580 : 440) * fast; if (e.tm > .5 / fast || e.hitWallX) { go('recover'); if (settings.shake) G.shake = .4; } }
      else if (e.st === 'fan') {
        e.vx = 0;
        if (e.tm > .3 / fast && !e.fired) { e.fired = true; const n = e.phase2 ? 7 : 5; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .22; enemyShoot(e, Math.sin(a) * 300 + dir * 90, Math.cos(a) * -190, rad ? 'light' : 'void', 1, 2.6); } }
        if (e.tm > .8 / fast) go('recover');
      } else if (e.st === 'slam') {
        if (e.tm < .12 && e.onGround) { e.vy = -480; e.vx = dir * 120; }
        if (e.onGround && e.tm > .28) { wave(e, -1, 360); wave(e, 1, 360); ring(e.x + e.w / 2, e.y + e.h, '#d9c38d', 170); if (settings.shake) G.shake = .6; go('recover'); }
      } else if (e.st === 'summon') {
        e.vx = 0;
        if (e.tm > .4 && !e.fired) {
          e.fired = true;
          if (rad) {
            for (let k = 0; k < 5; k++) enemyShoot(e, (Math.random() - .5) * 300, -260 - Math.random() * 120, 'light', 1, 3);
          } else {
            for (let i = 0; i < 4; i++) G.tempHazards.push({ x: clamp(p.x - 180 + i * 120, 20, G.room.w - 40), y: e.y + e.h - 6, w: 70, h: 26, life: 1.4 });
          }
          burst(e.x + e.w / 2, e.y, 24, rad ? '#f3e3a6' : '#b48fd0', 210, .8);
        }
        if (e.tm > 1) go('recover');
      } else if (e.st === 'recover') { e.vx *= .78; rec(e.phase2 ? .35 : .55); }
      break;
    }
    case 'broodMother':
      if (e.st === 'idle') { e.vx *= .8; if (e.tm > .7 / fast) { e.dir = dir; const r = Math.random(); go(r < .4 ? 'web' : r < .75 ? 'leap' : 'spawn'); } }
      else if (e.st === 'web') { e.vx = 0; if (e.tm > .35 && !e.fired) { e.fired = true; for (let i = -2; i <= 2; i++) enemyShoot(e, dir * 150 + i * 75, -160 + Math.abs(i) * 45, 'orb', 1, 2.6); } if (e.tm > .8 / fast) go('recover'); }
      else if (e.st === 'leap') { if (e.tm < .1 && e.onGround) { e.vy = -520; e.vx = dir * 230; } if (e.onGround && e.tm > .3) { wave(e, -1, 320); wave(e, 1, 320); ring(e.x + e.w / 2, e.y + e.h, '#c3a0d8', 150); if (settings.shake) G.shake = .5; go('recover'); } }
      else if (e.st === 'spawn') { e.vx = 0; if (e.tm > .5 && !e.fired) { e.fired = true; for (let i = 0; i < 3; i++) { const s = spawnEnemy('spider', clamp(e.x + (i - 1) * 150, 10, G.room.w - 40), e.y, { active: true, hp: 20 }); G.enemies.push(s); burst(s.x, s.y + 10, 14, '#c3a0d8', 160, .5); } } if (e.tm > 1 / fast) go('recover'); }
      else if (e.st === 'recover') { e.vx *= .8; rec(.5); }
      break;
    case 'greatSentinel':
      if (e.st === 'idle') { e.vx *= .8; if (e.tm > .65 / fast) { e.dir = dir; const r = Math.random(); go(r < .4 ? 'dash' : r < .75 ? 'volley' : 'slam'); } }
      else if (e.st === 'dash') { e.vx = dir * 520 * fast; if (e.tm > .55 / fast || e.hitWallX) { go('recover'); if (settings.shake) G.shake = .35; } }
      else if (e.st === 'volley') { e.vx = 0; if (e.tm > .35 && !e.fired) { e.fired = true; for (let i = -2; i <= 2; i++) enemyShoot(e, dir * 120 + i * 90, -180 + Math.abs(i) * 30, 'blade', 1, 2.4); } if (e.tm > .85 / fast) go('recover'); }
      else if (e.st === 'slam') { if (e.tm < .1 && e.onGround) { e.vy = -540; e.vx = dir * 140; } if (e.onGround && e.tm > .3) { wave(e, -1, 380); wave(e, 1, 380); ring(e.x + e.w / 2, e.y + e.h, '#c7d8e0', 180); if (settings.shake) G.shake = .6; go('recover'); } }
      else if (e.st === 'recover') { e.vx *= .78; rec(.45); }
      break;
    case 'ancientWarden':
      if (e.st === 'idle') { e.vx *= .82; if (e.tm > .6 / fast) { e.dir = dir; const r = Math.random(); go(r < .35 ? 'beam' : r < .7 ? 'fan' : 'spikes'); } }
      else if (e.st === 'beam') { e.vx = 0; if (e.tm > .45 && !e.fired) { e.fired = true; for (const s of [-1, 1]) G.projectiles.push({ x: e.x + e.w / 2, y: e.y + 20, w: 22, h: 22, vx: s * 260, vy: 0, life: 2.6, dmg: 1, owner: 'enemy', type: 'void' }); } if (e.tm > 1 / fast) go('recover'); }
      else if (e.st === 'fan') { e.vx = 0; if (e.tm > .35 && !e.fired) { e.fired = true; for (let i = -3; i <= 3; i++) enemyShoot(e, dir * 130 + i * 60, i * 45, 'void', 1, 2.6); } if (e.tm > .85 / fast) go('recover'); }
      else if (e.st === 'spikes') { e.vx = 0; if (e.tm > .45 && !e.fired) { e.fired = true; for (let i = 0; i < 5; i++) G.tempHazards.push({ x: clamp(p.x - 200 + i * 100, 20, G.room.w - 40), y: e.y + e.h - 6, w: 70, h: 26, life: 1.5 }); burst(e.x + e.w / 2, e.y, 22, '#d9c496', 200, .7); } if (e.tm > 1 / fast) go('recover'); }
      else if (e.st === 'recover') { e.vx *= .8; rec(.5); }
      break;
    case 'voidCrown': {
      const rate = e.hp < e.maxHp * .25 ? 1.55 : fast;
      if (e.st === 'idle') { e.vx *= .8; if (e.tm > .6 / rate) { e.dir = dir; const r = Math.random(); go(r < .26 ? 'dash' : r < .5 ? 'fan' : r < .74 ? 'slam' : 'summon'); } }
      else if (e.st === 'dash') { e.vx = dir * 560 * rate; if (e.tm > .5 / rate || e.hitWallX) { go('recover'); if (settings.shake) G.shake = .45; } }
      else if (e.st === 'fan') { e.vx = 0; if (e.tm > .3 / rate && !e.fired) { e.fired = true; const n = e.hp < e.maxHp * .5 ? 9 : 6; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .19; enemyShoot(e, Math.sin(a) * 320 + dir * 70, Math.cos(a) * -200, 'light', 1, 3); } } if (e.tm > .85 / rate) go('recover'); }
      else if (e.st === 'slam') { if (e.tm < .12 && e.onGround) { e.vy = -520; e.vx = dir * 150; } if (e.onGround && e.tm > .3) { wave(e, -1, 400); wave(e, 1, 400); ring(e.x + e.w / 2, e.y + e.h, '#d7c9ff', 200); if (settings.shake) G.shake = .7; go('recover'); } }
      else if (e.st === 'summon') { e.vx = 0; if (e.tm > .45 && !e.fired) { e.fired = true; for (let i = 0; i < 2; i++) { const s = spawnEnemy('shade', clamp(e.x + (i ? 180 : -180), 10, G.room.w - 40), e.y, { active: true, hp: 26 }); G.enemies.push(s); } for (let k = 0; k < 5; k++) G.tempHazards.push({ x: clamp(p.x - 200 + k * 100, 20, G.room.w - 40), y: e.y + e.h - 6, w: 70, h: 26, life: 1.5 }); burst(e.x + e.w / 2, e.y, 30, '#d7c9ff', 240, .9); } if (e.tm > 1.1) go('recover'); }
      else if (e.st === 'recover') { e.vx *= .76; rec(e.hp < e.maxHp * .5 ? .32 : .5); }
      break;
    }
  }
  moveEntity(e, dt);
}

/* ---------- pociski i przedmioty ---------- */
function updateProjectiles(dt) {
  const p = G.player;
  for (let i = G.projectiles.length - 1; i >= 0; i--) {
    const q = G.projectiles[i];
    q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.type === 'wave' && Math.random() < dt * 24) part(q.x, q.y + q.h, 0, 25, .3, '#cfa98d', 2);
    if (q.type === 'light' && Math.random() < dt * 20) part(q.x, q.y, -q.vx * .05, 20, .3, '#f6e8ae', 2);
    let kill = q.life <= 0 || q.x < -60 || q.x > G.room.w + 60 || q.y < -70 || q.y > G.room.h + 70;
    if (!kill && solidAt(q.x + q.w / 2, q.y + q.h / 2) && q.type !== 'light') kill = true;
    if (!kill && q.owner === 'player') {
      for (const e of G.enemies) {
        if (e.dead || e.iframeProj === q) continue;
        if (overlap(q, e)) {
          e.iframeProj = q; damageEnemy(e, q.dmg, Math.sign(q.vx) * 135);
          burst(q.x, q.y, 9, '#9ce3d0', 140, .4); sfxAt('spellHit', q.x);
          if (q.pierce > 0) q.pierce--; else { kill = true; break; }
          if (q.pierce <= 0) { kill = true; break; }
        }
      }
    } else if (!kill && q.owner === 'enemy' && overlap(q, p)) { hurtPlayer(q.dmg, Math.sign(q.vx), null); kill = true; }
    if (kill) G.projectiles.splice(i, 1);
  }
}
function updateDrops(dt) {
  const p = G.player, rad = hasCharm('gatheringSwarm') ? 115 : 36;
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const d = G.drops[i]; d.life -= dt; d.t += dt;
    const dx = p.x + p.w / 2 - d.x, dy = p.y + p.h / 2 - d.y, dd = Math.max(1, Math.hypot(dx, dy));
    if (dd < rad) { d.vx += dx / dd * 1300 * dt; d.vy += dy / dd * 1300 * dt; }
    d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    const g = solidAt(d.x, d.y + 6); if (g) { d.y = g.y - 6; d.vy = 0; d.vx *= .8; }
    if (dd < 16 || d.life <= 0) { if (dd < 16) { G.save.geo += d.val; sfx('geo'); } G.drops.splice(i, 1); }
  }
}
function updatePickups() {
  const p = G.player;
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const it = G.pickups[i];
    if (dist(p.x + p.w / 2, p.y + p.h / 2, it.x, it.y) > 32) continue;
    if (it.t === 'lore') {
      G.save.lore[G.roomId] = true; sfx('lore');
      openDialog('Pamiątka', [LORE[G.roomId] || 'Stary zapis.'], null);
    } else {
      G.save.collected[G.roomId + ':' + it.id] = true;
      if (it.t === 'mask') {
        G.save.shards++;
        if (G.save.shards >= 4) { G.save.shards = 0; G.save.maxHp++; p.hp = maxHp(); toast('Nowa maska!', 2.5); }
        else toast('Odłamek maski ' + G.save.shards + '/4', 2);
      } else if (it.t === 'geo') { G.save.geo += 25; toast('Geo +25', 1.3); }
      else if (it.t === 'notch') { G.save.notches++; toast('Nowy slot amuletu', 2); }
      else if (it.t === 'crystalHeart') { G.save.abilities.crystalDash = true; toast('Kryształowe Serce: przytrzymaj L, potem puść', 3.5); }
      else if (it.t === 'nail') { G.save.nail = 4; toast('Pazur ulepszony: poziom IV', 3); }
      else if (!G.save.charmsOwned.includes(it.t)) { G.save.charmsOwned.push(it.t); toast('Amulet: ' + CHARMS[it.t].name, 2.5); }
      sfx('pickup');
    }
    persist(); burst(it.x, it.y, 18, '#bfe6cf', 140, .65); ring(it.x, it.y, '#cfe8d8', 42);
    G.pickups.splice(i, 1);
  }
}
function checkHazards(dt) {
  const p = G.player, hb = { x: p.x + 4, y: p.y + 6, w: p.w - 8, h: p.h - 8 };
  const all = (G.room.spikes || []).concat(G.tempHazards);
  for (const s of all) if (overlap(hb, s)) { sfx('spike'); hurtPlayer(1, 0, null); break; }
  for (let i = G.tempHazards.length - 1; i >= 0; i--) { G.tempHazards[i].life -= dt; if (G.tempHazards[i].life <= 0) G.tempHazards.splice(i, 1); }
}
function unlockAchievement(id, name) {
  if (G.save.achievements.includes(id)) return;
  G.save.achievements.push(id); persist(); toast('Osiągnięcie: ' + name, 2.6); sfx('lore');
}
function checkProgress() {
  const q = G.save.quests;
  if (!q.spiderDone && q.spiders >= 10) {
    q.spiderDone = true; G.save.geo += 150; persist();
    toast('Zadanie wykonane: Łowca pajęków +150 geo', 3); sfx('save');
  }
  if (!q.loreDone && Object.keys(G.save.lore).length >= 6) {
    q.loreDone = true; G.save.notches++; persist();
    toast('Zadanie wykonane: Pamiątki krainy — nowy slot', 3); sfx('save');
  }
  if (q.shadeDone && !q.shadeRewarded) {
    q.shadeRewarded = true; persist(); toast('Zadanie wykonane: Cień przeszłości +100 geo', 3);
    G.save.geo += 100; sfx('save');
  }
  if (G.save.bestCombo >= 20) unlockAchievement('combo20', 'Mistrz kombo');
  if (G.save.geo >= 1000) unlockAchievement('rich', 'Skarbiec Pustki');
  if (Object.keys(G.save.lore).length >= 12) unlockAchievement('allLore', 'Kronikarz');
  if (Object.keys(G.save.defeated).filter(k => !k.endsWith(':waves')).length >= 10) unlockAchievement('allBosses', 'Pogromca ciemności');
}
function spawnWaveGroup(list) {
  for (let i = 0; i < list.length; i++) {
    const x = clamp(1150 + i * 200, 100, G.room.w - 80);
    const e = spawnEnemy(list[i], x, 720, { active: true, waveSpawn: true });
    G.enemies.push(e);
    burst(x, 730, 20, '#d7c9ff', 190, .7); ring(x, 730, '#d7c9ff', 56);
  }
  sfx('boss');
}
function updateWaves(dt) {
  const w = G.wave;
  if (!w || w.done) return;
  if (!w.active) {
    if (G.player.x + G.player.w > w.data.arena && G.state === 'playing') {
      w.active = true; w.group = 0; spawnWaveGroup(w.data.groups[0]);
      toast('Fala 1/' + w.data.groups.length, 2.2);
    }
    return;
  }
  if (G.enemies.some(e => !e.dead && e.waveSpawn)) return;
  w.group++;
  if (w.group >= w.data.groups.length) {
    w.done = true; G.save.defeated[G.roomId + ':waves'] = true;
    G.save.geo += 150; persist(); sfx('save'); toast('Strefa oczyszczona! +150 geo', 3);
  } else { spawnWaveGroup(w.data.groups[w.group]); toast('Fala ' + (w.group + 1) + '/' + w.data.groups.length, 2.2); }
}
function updateCamera(dt) {
  const p = G.player;
  const tx = clamp(p.x + p.w / 2 - VIEW_W / 2, 0, Math.max(0, G.room.w - VIEW_W));
  const ty = clamp(p.y + p.h / 2 - VIEW_H / 2, 0, Math.max(0, G.room.h - VIEW_H));
  const k = Math.abs(tx - G.camera.x) > 380 ? 1 : Math.min(1, dt * 7);
  G.camera.x = lerp(G.camera.x, tx, k); G.camera.y = lerp(G.camera.y, ty, k);
  G.shake = Math.max(0, G.shake - dt);
}

/* ---------- interakcje ---------- */
function nearestInteract() {
  const p = G.player; if (!p) return null;
  const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
  let best = null, bd = 66;
  const consider = (o, label, kind, hb) => {
    const h = hb || o, d = dist(cx, cy, h.x + (h.w || 22) / 2, h.y + (h.h || 22) / 2);
    if (d < bd) { bd = d; best = { o, label, kind }; }
  };
  for (const b of (G.room.benches || [])) consider(b, 'Odpoczynek i zapis', 'bench', { x: b.x - 20, y: b.y - 22, w: 40, h: 22 });
  for (const n of (G.room.npcs || [])) consider(n, n.kind === 'shop' ? 'Sklep' : 'Rozmowa', 'npc', { x: n.x - 14, y: n.y - 40, w: 28, h: 40 });
  for (const d of G.doors) consider(d, 'Do: ' + d.label, 'door', { x: d.x + d.w / 2, y: d.y + d.h / 2, w: 1, h: 1 });
  return best;
}
function updateInteract() { G.interact = nearestInteract(); if (hit('interact') && G.interact) doInteract(G.interact); }
function doInteract(it) {
  const o = it.o;
  if (it.kind === 'bench') {
    const p = G.player;
    p.hp = maxHp(); p.soul = 100; p.focusTimer = 0;
    G.save.bench = { room: G.roomId, x: o.x, y: o.y }; persist(); sfx('save');
    toast('Postęp zapisany', 2); burst(o.x, o.y - 8, 22, '#bfe6cf', 120, .9); ring(o.x, o.y - 8, '#bfe6cf', 60);
  } else if (it.kind === 'door') {
    if (o.to === 'crown' && !G.save.defeated['hive:boss']) { sfx('empty'); toast('Wrota Pustki otwierają się dopiero po Radiance', 2.4); return; }
    if (G.wave && G.wave.active && !G.wave.done) { sfx('empty'); toast('Fala wrogów — wyjście zamknięte', 1.8); return; }
    if (G.boss && G.boss.active && !G.boss.dead) { sfx('empty'); toast('Wyjście zamknięte przez walkę', 1.8); return; }
    sfx('door'); initRoom(o.to, { x: o.sx, y: o.sy });
  } else if (it.kind === 'npc') {
    if (o.kind === 'shop') openShop();
    else if (o.kind === 'queen') {
      if (G.save.defeated['gardens:boss']) openDialog(o.name, ['Królowa unosi dłoń.', '„Mała duszo. Pustka już nie głoduje.”', '„Pamiętaj: nawet ciemność kiedyś się rodzi.”'], () => endGame(false));
      else openDialog(o.name, ['„Dalej na wschód...”', '„Król Pustki czeka. Nie wracaj bez jego korony.”'], null);
    } else {
      const lines = {
        guide: ['Witaj, mała duszo.', 'Korytarze pamiętają imię, którego nikt już nie nosi.', 'Pazur: J. Skok: Spacja. Unik: L. Zaklęcie: K.', 'Przy ławce odzyskasz ciało, duszę i zapiszesz drogę.'],
        guide2: ['Zielona Ścieżka oddycha.', 'Strażnik na końcu ścieżki skrywa umiejętność uniku.', 'Sukces w walce to cierpliwość, nie siła.'],
        guide3: ['Grzyby rosną tam, gdzie gnije światło.', 'Wspinaj się po ścianach: przytrzymaj kierunek pod skok.', 'Władczyni Modliszek ostrzy swe pazury gdzieś wyżej.'],
        guide4: ['Deszcz nie ustaje od lat.', 'Ci, co noszą stal, nie znają strachu. Znają tylko rozkaz.'],
        guide5: ['...dusze... wracają... do... cienia...', 'Jeśli padniesz, twój cień strzeże geo. Zdobądź je z powrotem.'],
        guide6: ['Kryształ śpiewa, gdy go dotknąć.', 'Przytrzymaj unik na ziemi, a puść, by runąć jak strzała.'],
        guide7: ['Miód jest gęsty od imion.', 'Gdy padnie Król Pustki, w ulu obudzi się coś starszego.'],
        guide8: ['Nie patrz w dół zbyt długo.', 'Matka wije gniazdo pod tobą. Uderz z góry, by ją przebić.'],
        guide9: ['Strażnik salutuje, choć dawno nie ma komu.', 'Wieża prowadzi do ruin. Ruiny prowadzą dalej.'],
        guide10: ['Kamień pamięta tam, gdzie ludzie zapomnieli.', 'Władca ruin nadal trzyma pieczę nad bramą.']
      };
      openDialog(o.name, lines[o.kind] || ['...'], null);
    }
  }
}

/* ---------- UI ---------- */
function toast(text, dur) {
  const el = $('toast'); el.textContent = text; el.classList.remove('hidden');
  G.toast = { t: dur || 2 };
}
function openDialog(name, lines, onDone) {
  G.dialog = { name: name || '', lines, i: 0, chars: 0, lock: .16, onDone };
  $('dialogName').textContent = name || ''; $('dialog').classList.remove('hidden'); $('dialogText').textContent = '';
  G.state = 'dialog';
}
function updateDialog(dt) {
  const d = G.dialog; if (!d) return;
  d.lock = Math.max(0, d.lock - dt);
  d.chars = Math.min(d.lines[d.i].length, d.chars + dt * 60);
  $('dialogText').textContent = d.lines[d.i].slice(0, Math.floor(d.chars));
  if ((hit('interact') || hit('jump')) && d.lock <= 0) {
    if (d.chars < d.lines[d.i].length) d.chars = d.lines[d.i].length;
    else {
      d.i++; d.chars = 0;
      if (d.i >= d.lines.length) {
        $('dialog').classList.add('hidden');
        const cb = d.onDone; G.dialog = null; G.state = 'playing'; if (cb) cb();
      }
    }
  }
}
function closeDialog() {
  $('dialog').classList.add('hidden');
  const cb = G.dialog && G.dialog.onDone; G.dialog = null; G.state = 'playing'; if (cb) cb();
}

/* Nawigacja po menu padami */
const PAD_MENUS = ['title', 'pause', 'settings', 'inventory', 'shop', 'ending', 'death', 'rushEnd', 'map'];
function handlePadMenu() {
  if (!PAD_ACTIONS.some(a => padPressed[a])) return;
  const active = PAD_MENUS.find(id => !$(id).classList.contains('hidden'));
  if (!active) return;
  const root = $(active);
  const els = Array.from(root.querySelectorAll('button:not([disabled]), .pad-select')).filter(e => e.offsetParent !== null);
  if (!els.length) return;
  if (G.padMenuKey !== active || G.padMenuIndex >= els.length) { G.padMenuKey = active; G.padMenuIndex = 0; }
  const prev = G.padMenuIndex;
  if (padPressed.up || padPressed.left) G.padMenuIndex = (G.padMenuIndex - 1 + els.length) % els.length;
  if (padPressed.down || padPressed.right) G.padMenuIndex = (G.padMenuIndex + 1) % els.length;
  if (prev !== G.padMenuIndex) sfx('menu');
  els.forEach((e, i) => e.classList.toggle('pad-focus', i === G.padMenuIndex));
  if (padPressed.jump) { sfx('select'); els[G.padMenuIndex].click(); }
  if (padPressed.attack) {
    sfx('back');
    if (active === 'settings') closeSettings();
    else if (active === 'pause') togglePause();
    else if (active === 'shop') closeShop();
    else if (active === 'inventory') closeInventory();
  }
}
function openShop() { G.state = 'shop'; $('shop').classList.remove('hidden'); renderShop(); }
function renderShop() {
  $('shopGeo').textContent = 'Twoje geo: ' + G.save.geo + '   ·   Pazur poziom ' + G.save.nail;
  const box = $('shopItems'); box.innerHTML = '';
  SHOP_ITEMS.forEach(item => {
    const row = document.createElement('div'); row.className = 'shopitem';
    const c = CHARMS[item.id];
    let name = c ? c.name : item.type === 'notch' ? 'Dodatkowy slot amuletu' : item.type === 'mask' ? 'Odłamek maski (4 = nowa maska)' : 'Ulepszenie pazura (poziom IV)';
    let desc = c ? c.desc : item.type === 'notch' ? 'Pozwala nosić jeden amulet więcej.' : item.type === 'mask' ? 'Zwiększa liczbę masek o 1.' : 'Zwiększa obrażenia i zasięg ataku.';
    const owned = item.type === 'charm' ? G.save.charmsOwned.includes(item.id) : item.type === 'nail' && G.save.nail >= 4;
    row.innerHTML = '<div><div class="info">' + name + '</div><div class="desc">' + desc + '</div></div>';
    const b = document.createElement('button');
    b.textContent = owned ? 'Kupione' : item.price + ' geo';
    b.disabled = owned || G.save.geo < item.price;
    b.onclick = () => {
      if (G.save.geo < item.price) return;
      G.save.geo -= item.price;
      if (item.type === 'charm') { G.save.charmsOwned.push(item.id); toast('Kupiono: ' + name, 2); }
      else if (item.type === 'notch') { G.save.notches++; toast('Nowy slot amuletu', 2); }
      else if (item.type === 'nail') { G.save.nail = 4; toast('Pazur poziom IV', 2.5); }
      else { G.save.shards++; if (G.save.shards >= 4) { G.save.shards = 0; G.save.maxHp++; G.player.hp = maxHp(); toast('Nowa maska!', 2.5); } else toast('Odłamek maski ' + G.save.shards + '/4', 2); }
      persist(); sfx('pickup'); renderShop();
    };
    row.appendChild(b); box.appendChild(row);
  });
}
function closeShop() { $('shop').classList.add('hidden'); G.state = 'playing'; }
function openInventory() { G.state = 'inventory'; $('inventory').classList.remove('hidden'); renderInventory(); }
function renderInventory() {
  const ab = $('invAbilities'); ab.innerHTML = '';
  const add = (txt, on) => { const d = document.createElement('div'); d.className = on ? 'on' : 'off'; d.textContent = (on ? '✦ ' : '○ ') + txt; ab.appendChild(d); };
  add('Pazur poziom ' + G.save.nail + ' (J)', true);
  add('Zaklęcie poziom ' + G.save.spell + (G.save.spell > 1 ? ' + Sztuka Pustki' : '') + (G.save.spell > 2 ? ' + Przebłysk' : '') + ' (K)', true);
  add('Najlepsze kombo: ' + G.save.bestCombo + ' trafień', true);
  add('Leczenie (S)', true);
  add('Unik (L) — ' + (G.save.abilities.dash ? 'poznany' : 'niepoznany'), G.save.abilities.dash);
  add('Podwójny skok — ' + (G.save.abilities.doubleJump ? 'poznany' : 'niepoznany'), G.save.abilities.doubleJump);
  add('Kryształowy unik — ' + (G.save.abilities.crystalDash ? 'poznany' : 'niepoznany'), G.save.abilities.crystalDash);
  $('invNotches').textContent = G.save.charmsEquipped.reduce((s, x) => s + CHARMS[x].cost, 0) + '/' + G.save.notches + ' slotów';
  const cg = $('invCharms'); cg.innerHTML = '';
  Object.keys(CHARMS).forEach(id => {
    const c = CHARMS[id], owned = G.save.charmsOwned.includes(id), eq = hasCharm(id), d = document.createElement('div');
    d.className = 'charm pad-select' + (eq ? ' equipped' : '') + (owned ? '' : ' locked');
    d.innerHTML = '<span class="cc">◈' + c.cost + '</span><span class="cn">' + (owned ? c.name : '???') + '</span><span class="cd">' + (owned ? c.desc : 'Nie znaleziono') + '</span>';
    if (owned) d.onclick = () => {
      if (eq) G.save.charmsEquipped = G.save.charmsEquipped.filter(x => x !== id);
      else if (G.save.charmsEquipped.reduce((s, x) => s + CHARMS[x].cost, 0) + c.cost <= G.save.notches) G.save.charmsEquipped.push(id);
      else { toast('Za mało slotów amuletów', 1.6); return; }
      G.player.hp = Math.min(G.player.hp, maxHp()); persist(); renderInventory(); sfx('pickup');
    };
    cg.appendChild(d);
  });
  $('invStats').innerHTML = '<div>Maski: ' + maxHp() + '</div><div>Odłamki: ' + G.save.shards + '/4</div><div>Geo: ' + G.save.geo + '</div><div>Zabici: ' + G.save.kills + '</div><div>Śmierci: ' + G.save.deaths + '</div><div>Lokacje: ' + Object.keys(G.visited).length + '/12</div><div>Bosowie: ' + Object.keys(G.save.defeated).filter(k => !k.endsWith(':waves')).length + '/10</div><div>Rekord kombo: ' + G.save.bestCombo + '</div>';
  const lo = $('invLore'); lo.innerHTML = '';
  Object.keys(LORE).forEach(id => {
    const d = document.createElement('div');
    d.className = 'lore-item list-item pad-select' + (G.save.lore[id] ? ' read' : '');
    d.textContent = G.save.lore[id] ? '✦ ' + ROOMS[id].name : '○Nieznana pamiątka';
    if (G.save.lore[id]) d.onclick = () => openDialog('Pamiątka', [LORE[id]], null);
    lo.appendChild(d);
  });
  const q = G.save.quests;
  $('invQuests').innerHTML =
    '<div class="' + (q.spiderDone ? 'on' : 'off') + '">✦ Łowca pajęków: ' + Math.min(10, q.spiders) + '/10</div>' +
    '<div class="' + (q.loreDone ? 'on' : 'off') + '">✦ Pamiątki krainy: ' + Math.min(6, Object.keys(G.save.lore).length) + '/6</div>' +
    '<div class="' + (q.shadeDone ? 'on' : 'off') + '">✦ Cień przeszłości: ' + (q.shadeDone ? 'wykonane' : 'nie wykonane') + '</div>';
  const achNames = {
    firstBoss: 'Pierwszy krok w ciemność', noHit: 'Nieugięta', combo20: 'Mistrz kombo',
    rich: 'Skarbiec Pustki', allLore: 'Kronikarz', allBosses: 'Pogromca ciemności', rush: 'Pogromca wyzwań'
  };
  $('invAch').innerHTML = Object.keys(achNames).map(k =>
    '<div class="' + (G.save.achievements.includes(k) ? 'on' : 'off') + '">' +
    (G.save.achievements.includes(k) ? '★ ' : '☆ ') + achNames[k] + '</div>').join('');
}
function closeInventory() { $('inventory').classList.add('hidden'); G.state = 'playing'; }
function openMap() {
  G.state = 'map'; $('map').classList.remove('hidden');
  const grid = $('mapGrid'); grid.innerHTML = '';
  const cells = [];
  for (let y = 0; y <= 3; y++) for (let x = 0; x <= 5; x++) cells.push([x, y]);
  for (const [x, y] of cells) {
    const d = document.createElement('div'); d.className = 'mapcell empty'; grid.appendChild(d);
  }
  for (const id of Object.keys(MAP_POS)) {
    const [x, y] = MAP_POS[id];
    const d = grid.children[y * 6 + x];
    const vis = G.visited[id], boss = G.save.defeated[id + ':boss'];
    d.className = 'mapcell' + (vis ? ' visited' : '') + (G.roomId === id ? ' current' : '') + (boss ? ' boss' : '');
    d.textContent = vis ? ROOMS[id].name : (hasCharm('compass') ? '? ' + id : '???');
    d.onclick = () => {
      if (!vis) { toast('Lokacja nieodkryta', 1.5); return; }
      $('mapInfo').textContent = ROOMS[id].name + ' · ' + (boss ? 'boss pokonany' : G.save.bench.room === id ? 'ławka' : 'niezbadana');
    };
  }
  $('mapInfo').textContent = 'Odkryto ' + Object.keys(G.visited).length + '/12 lokacji · kliknij lokację, by zobaczyć szczegóły';
}
function closeMap() { $('map').classList.add('hidden'); G.state = 'playing'; }
function togglePause(force) {
  if (G.state === 'playing' && force !== false) { G.state = 'pause'; $('pause').classList.remove('hidden'); }
  else if (G.state === 'pause') { $('pause').classList.add('hidden'); G.state = 'playing'; }
}
function openSettings(from) {
  G.settingsFrom = from; $('settings').classList.remove('hidden'); G.state = 'settings';
  $('volMusic').value = settings.music; $('volSfx').value = settings.sfx;
  $('optShake').checked = settings.shake; $('optParticles').checked = settings.particles; $('optMusic').checked = settings.musicOn;
  $('optDifficulty').value = String(settings.difficulty || 1);
}
function closeSettings() {
  $('settings').classList.add('hidden');
  G.state = G.settingsFrom === 'title' ? 'title' : 'pause';
  if (G.state === 'pause') $('pause').classList.remove('hidden');
}
function startBossRush() {
  initAudio(); applyVolumes();
  G.normalSave = JSON.parse(JSON.stringify(G.save));
  G.mode = 'rush'; G.bossIntro = {}; G.visited = {};
  G.save.abilities = { dash: true, doubleJump: true, crystalDash: true };
  G.save.maxHp = 6; G.save.nail = 4; G.save.spell = 3; G.save.notches = 6;
  G.save.charmsOwned = Object.keys(CHARMS);
  G.save.charmsEquipped = ['soulCatcher', 'quickSlash', 'fragileHeart', 'thorns'];
  G.save.defeated = {}; G.save.lore = {}; G.save.collected = {};
  G.rush = { index: 0, time: 0, nextAt: 0, best: G.save.rushBest || 0 };
  $('title').classList.add('hidden');
  loadRushBoss(); toast('BOSS RUSH — 10 bosów pod rząd!', 3);
}
function loadRushBoss() {
  const entry = RUSH_LIST[G.rush.index];
  G.save.defeated = {};
  RUSH_LIST.forEach((e, i) => { if (i !== G.rush.index) G.save.defeated[e.room + ':boss'] = true; });
  initRoom(entry.room, { x: entry.x, y: entry.y - 40 });
  G.player.hp = maxHp(); G.player.soul = 100; G.state = 'playing';
  toast((G.rush.index + 1) + '/' + RUSH_LIST.length + ' — ' + ROOMS[entry.room].name, 2.2);
}
function finishRush(win) {
  const t = G.rush.time;
  if (win && (!G.rush.best || t < G.rush.best)) {
    G.rush.best = t; G.save.rushBest = t;
    unlockAchievement('rush', 'Pogromca wyzwań');
  }
  G.state = 'rushEnd';
  $('rushTitle').textContent = win ? 'Wyzwanie ukończone' : 'Wyzwanie przerwane';
  $('rushResult').textContent = (win ? 'Pokonałaś wszystkich 10 bosów. ' : 'Padłaś w walce. ') +
    'Czas: ' + t.toFixed(1) + ' s' + (win ? ' · Najlepszy: ' + G.rush.best.toFixed(1) + ' s' : '');
  $('rushEnd').classList.remove('hidden');
}
function leaveRush() {
  $('rushEnd').classList.add('hidden');
  if (G.normalSave) {
    const best = G.save.rushBest, ach = G.save.achievements.slice();
    G.save = G.normalSave; G.normalSave = null;
    G.save.rushBest = Math.max(G.save.rushBest || 0, best || 0);
    G.save.achievements = Array.from(new Set(G.save.achievements.concat(ach)));
    persist();
  }
  G.mode = 'normal'; G.rush = null; toTitle();
}
function endGame(kind) {
  const crown = kind === 'crown', trueEnding = kind === true;
  G.save.endings = Math.max(G.save.endings, crown ? 3 : trueEnding ? 2 : 1); persist();
  $('endingTitle').textContent = crown ? 'Pusta Korona' : trueEnding ? 'Prawdziwe światło' : 'Koniec';
  $('endingText').textContent = crown
    ? 'Pusta Korona rozsypuje się w drobny, ciemny pył. Królestwo, które zapomniało własnego imienia, po raz pierwszy słyszy swoje imię z twoich ust. Wszystkie drogi — od Skrzyżowania po Ul — prowadzą teraz do jednego, spokojnego miejsca.'
    : trueEnding
      ? 'Radiance upada, a ul wypełnia się światłem, które już nie rani. Królowa wstaje z tronu i po raz pierwszy od stuleci wypowiada twoje imię. Pustka jest pusta — a ty możesz wreszcie odpocząć.'
      : 'Król Pustki upadł. Korona rozsypała się w popiół, a w ogrodach po raz pierwszy od lat wzeszło światło. Twoja mała, dzielna dusza może już odpocząć.';
  $('ending').classList.remove('hidden'); G.state = 'ending';
}
function toTitle() {
  ['title', 'pause', 'inventory', 'shop', 'dialog', 'death', 'ending', 'settings', 'rushEnd', 'map'].forEach(id => $(id).classList.add('hidden'));
  $('title').classList.remove('hidden'); G.state = 'title';
  if (!G.room) initRoom('crossroads', { x: 200, y: 540 });
  $('btnContinue').disabled = !hasSave(); setMusic('crossroads');
}
function startNew() {
  G.save = defSave(); persist(); G.visited = {}; G.bossIntro = {};
  initRoom('crossroads', { x: 190, y: 540 }); $('title').classList.add('hidden'); G.state = 'playing';
  openDialog('Samotny Wędrowiec', ['Wreszcie ktoś tu przyszedł.', 'Rozpoznaję cię po pazurze i duszy w oczach.', 'Idź. Skrzyżowanie zapamięta twój krok.'], null);
}
function continueGame() {
  G.save = loadSave(); G.visited = {}; G.visited[G.save.bench.room] = true; G.bossIntro = {};
  initRoom(G.save.bench.room, { x: G.save.bench.x, y: G.save.bench.y - 46 });
  $('title').classList.add('hidden'); G.state = 'playing'; toast('Witaj z powrotem', 2);
}

/* ---------- rysowanie ---------- */
function jaggedRect(x, y, w, h, seed, amp) {
  const r = mulberry32(Math.floor(seed)), nx = Math.max(2, Math.ceil(w / 55)), ny = Math.max(1, Math.ceil(h / 45)), pts = [];
  for (let i = 0; i <= nx; i++) pts.push([x + w * i / nx + (r() - .5) * amp, y + (r() - .5) * amp]);
  for (let i = 1; i <= ny; i++) pts.push([x + w + (r() - .5) * amp, y + h * i / ny]);
  for (let i = nx - 1; i >= 0; i--) pts.push([x + w * i / nx + (r() - .5) * amp, y + h + (r() - .5) * amp]);
  for (let i = ny - 1; i >= 1; i--) pts.push([x + (r() - .5) * amp, y + h * i / ny]);
  CTX.beginPath(); CTX.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) CTX.lineTo(pts[i][0], pts[i][1]);
  CTX.closePath();
}
function drawBlob(x, y, w, h, seed, color) {
  const r = mulberry32(Math.floor(seed)), n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = .78 + r() * .42; pts.push([x + Math.cos(a) * w * rr, y + Math.sin(a) * h * rr]); }
  CTX.fillStyle = color; CTX.beginPath(); CTX.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; CTX.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  CTX.closePath(); CTX.fill();
}
function drawBackground() {
  const th = THEMES[G.room.theme], t = G.time;
  const gr = CTX.createLinearGradient(0, 0, 0, VIEW_H);
  gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]);
  CTX.fillStyle = gr; CTX.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const L of G.room._bg) for (const it of L.items) {
    const x = it.x - G.camera.x * L.f;
    if (x < -420 || x > VIEW_W + 420) continue;
    if (th.fx === 'rain' || th.fx === 'fog' || th.fx === 'hive') {
      CTX.globalAlpha = .72; CTX.fillStyle = L.color;
      CTX.fillRect(x, it.y, it.w * .68, it.h); CTX.fillRect(x + it.w * .24, it.y + it.h * .23, it.w * .4, it.h); CTX.globalAlpha = 1;
    } else drawBlob(x, it.y, it.w / 2, it.h / 2, it.s, L.color);
  }
  /* efekty atmosferyczne */
  if (th.fx === 'rain') {
    CTX.strokeStyle = 'rgba(175,200,220,.24)'; CTX.lineWidth = 1; CTX.beginPath();
    for (let i = 0; i < 140; i++) {
      const x = posMod(i * 83 + t * 300, VIEW_W + 40) - 20, y = posMod(i * 151 + t * 760, VIEW_H + 40) - 20;
      CTX.moveTo(x, y); CTX.lineTo(x - 8, y + 24);
    }
    CTX.stroke();
    CTX.fillStyle = 'rgba(160,190,210,.07)'; CTX.fillRect(0, VIEW_H - 40, VIEW_W, 40);
  } else if (th.fx === 'spore') {
    for (let i = 0; i < 38; i++) { const r = mulberry32(i * 91); const x = posMod(r() * VIEW_W + Math.sin(t * .4 + i) * 24, VIEW_W), y = posMod(r() * VIEW_H - t * (12 + r() * 22), VIEW_H); CTX.fillStyle = 'rgba(235,175,125,.3)'; CTX.beginPath(); CTX.arc(x, y, 1 + r() * 2.3, 0, 7); CTX.fill(); }
  } else if (th.fx === 'firefly') {
    for (let i = 0; i < 26; i++) { const r = mulberry32(i * 57); const x = posMod(r() * VIEW_W + Math.sin(t * .6 + i) * 30, VIEW_W), y = posMod(r() * VIEW_H + Math.cos(t * .45 + i) * 22, VIEW_H); CTX.shadowColor = '#c9f09d'; CTX.shadowBlur = 9; CTX.fillStyle = 'rgba(200,240,150,' + (.35 + .35 * Math.sin(t * 3 + i)) + ')'; CTX.beginPath(); CTX.arc(x, y, 1.6, 0, 7); CTX.fill(); CTX.shadowBlur = 0; }
  } else if (th.fx === 'petal') {
    for (let i = 0; i < 30; i++) { const r = mulberry32(i * 71); const x = posMod(r() * VIEW_W + t * 22, VIEW_W), y = posMod(r() * VIEW_H + t * 34, VIEW_H); CTX.fillStyle = 'rgba(240,220,145,.35)'; CTX.beginPath(); CTX.ellipse(x, y, 3, 1.5, t + i, 0, 7); CTX.fill(); }
  } else if (th.fx === 'shard') {
    for (let i = 0; i < 30; i++) { const r = mulberry32(i * 33); const x = posMod(r() * VIEW_W + Math.sin(t + i) * 18, VIEW_W), y = posMod(r() * VIEW_H - t * 16, VIEW_H); CTX.fillStyle = 'rgba(150,235,240,' + (.2 + .25 * Math.sin(t * 2 + i)) + ')'; CTX.beginPath(); CTX.moveTo(x, y - 4); CTX.lineTo(x + 2, y + 4); CTX.lineTo(x - 2, y + 3); CTX.closePath(); CTX.fill(); }
    for (let i = 0; i < 3; i++) { const x = posMod(i * 380 + 100 - G.camera.x * .25, VIEW_W + 300) - 150; const g = CTX.createLinearGradient(x, 0, x + 120, VIEW_H); g.addColorStop(0, 'rgba(150,230,240,0)'); g.addColorStop(.5, 'rgba(150,230,240,.05)'); g.addColorStop(1, 'rgba(150,230,240,0)'); CTX.fillStyle = g; CTX.beginPath(); CTX.moveTo(x, 0); CTX.lineTo(x + 70, 0); CTX.lineTo(x + 190, VIEW_H); CTX.lineTo(x + 120, VIEW_H); CTX.fill(); }
  } else if (th.fx === 'honey') {
    for (let i = 0; i < 34; i++) { const r = mulberry32(i * 41); const x = posMod(r() * VIEW_W + Math.sin(t * .7 + i) * 12, VIEW_W), y = posMod(r() * VIEW_H - t * (9 + r() * 14), VIEW_H); CTX.shadowColor = '#ffd884'; CTX.shadowBlur = 8; CTX.fillStyle = 'rgba(255,215,130,.4)'; CTX.beginPath(); CTX.arc(x, y, 1.5 + r() * 1.6, 0, 7); CTX.fill(); CTX.shadowBlur = 0; }
  } else if (th.fx === 'fog') {
    for (let i = 0; i < 6; i++) { const y = VIEW_H * .42 + i * 58 + Math.sin(t * .25 + i) * 12; CTX.fillStyle = i % 2 ? 'rgba(125,155,170,.04)' : 'rgba(160,180,140,.035)'; CTX.fillRect(0, y, VIEW_W, 44); }
  } else {
    for (let i = 0; i < 24; i++) { const r = mulberry32(i * 17); const x = posMod(r() * VIEW_W + Math.sin(t * .4 + i) * 14, VIEW_W), y = posMod(r() * VIEW_H + Math.cos(t * .3 + i) * 10, VIEW_H); CTX.fillStyle = th.dust; CTX.globalAlpha = .1 + r() * .12; CTX.beginPath(); CTX.arc(x, y, 1 + r() * 1.4, 0, 7); CTX.fill(); }
    CTX.globalAlpha = 1;
  }
  for (const d of G.room._deco) {
    const x = d.x - G.camera.x; if (x < -40 || x > VIEW_W + 40) continue;
    CTX.strokeStyle = th.mid; CTX.globalAlpha = .5; CTX.lineWidth = 2 * d.s; CTX.beginPath();
    CTX.moveTo(x, d.y - 60 * d.s); CTX.quadraticCurveTo(x + 12 * d.s, d.y, x - 6 * d.s, d.y + 60 * d.s); CTX.stroke(); CTX.globalAlpha = 1;
  }
}
function drawSolid(s) {
  const th = THEMES[G.room.theme], seed = s.x * 13 + s.y * 7, r = mulberry32(Math.floor(seed + 4));
  jaggedRect(s.x + 3, s.y + 5, s.w, s.h, seed, 5); CTX.fillStyle = th.shadow; CTX.fill();
  jaggedRect(s.x, s.y, s.w, s.h, seed + 11, 3.5); CTX.fillStyle = th.ground; CTX.fill();
  CTX.strokeStyle = th.edge; CTX.lineWidth = 2.6; CTX.beginPath();
  const n = Math.max(2, Math.ceil(s.w / 45));
  for (let i = 0; i <= n; i++) { const x = s.x + s.w * i / n, y = s.y + (r() - .5) * 3; i === 0 ? CTX.moveTo(x, y) : CTX.lineTo(x, y); }
  CTX.stroke();
  CTX.strokeStyle = 'rgba(0,0,0,.22)'; CTX.lineWidth = 1; CTX.beginPath();
  for (let x = s.x + 10; x < s.x + s.w - 6; x += 26) { CTX.moveTo(x, s.y + 12); CTX.lineTo(x + 8, s.y + 23); }
  CTX.stroke();
  if (s.h < 60) {
    CTX.strokeStyle = th.accent; CTX.globalAlpha = .55; CTX.lineWidth = 1.5; CTX.beginPath();
    for (let x = s.x + 8; x < s.x + s.w - 8; x += 22) if (r() > .45) { CTX.moveTo(x, s.y); CTX.lineTo(x + 3, s.y - 5 - r() * 5); CTX.moveTo(x + 6, s.y); CTX.lineTo(x + 9, s.y - 4 - r() * 4); }
    CTX.stroke(); CTX.globalAlpha = 1;
  }
  if (G.room.theme === 'crystal' && s.h > 60) {
    CTX.fillStyle = 'rgba(150,235,240,.16)';
    for (let x = s.x + 12; x < s.x + s.w - 12; x += 42) { CTX.beginPath(); CTX.moveTo(x, s.y); CTX.lineTo(x + 8, s.y - 26 - Math.sin(x) * 8); CTX.lineTo(x + 15, s.y); CTX.fill(); }
  }
}
function drawSpikes(s, temp) {
  const th = THEMES[G.room.theme], n = Math.max(1, Math.round(s.w / 14));
  CTX.fillStyle = temp ? '#6d557f' : th.shadow; CTX.fillRect(s.x, s.y + s.h * .6, s.w, s.h * .4);
  CTX.fillStyle = temp ? '#c1a2d8' : th.edge; CTX.beginPath();
  for (let i = 0; i < n; i++) { const x = s.x + s.w * i / n, w = s.w / n; CTX.moveTo(x, s.y + s.h); CTX.lineTo(x + w / 2, s.y); CTX.lineTo(x + w, s.y + s.h); }
  CTX.closePath(); CTX.fill();
}
function drawDoor(d) {
  const locked = G.boss && G.boss.active && !G.boss.dead, cx = d.x + d.w / 2, cy = d.y + d.h / 2;
  CTX.save();
  CTX.fillStyle = locked ? '#12181b' : '#0c1517'; CTX.beginPath();
  CTX.moveTo(d.x, d.y + d.h); CTX.lineTo(d.x, d.y + 18);
  CTX.quadraticCurveTo(cx, d.y - 24, d.x + d.w, d.y + 18);
  CTX.lineTo(d.x + d.w, d.y + d.h); CTX.closePath(); CTX.fill();
  if (!locked) {
    const g = CTX.createRadialGradient(cx, cy, 2, cx, cy, d.w * .72);
    g.addColorStop(0, 'rgba(165,220,195,.38)'); g.addColorStop(1, 'rgba(165,220,195,0)');
    CTX.fillStyle = g; CTX.fillRect(d.x - 20, d.y - 20, d.w + 40, d.h + 40);
    CTX.shadowColor = '#bfe6d2'; CTX.shadowBlur = 10; CTX.fillStyle = '#bfe6d2';
    CTX.beginPath(); CTX.arc(cx, cy, 3 + Math.sin(G.time * 3), 0, 7); CTX.fill(); CTX.shadowBlur = 0;
  }
  CTX.strokeStyle = locked ? '#2a3436' : '#789b8b'; CTX.lineWidth = 2; CTX.stroke();
  CTX.fillStyle = locked ? '#5b6b68' : '#a8c5b6'; CTX.font = '11px Georgia, serif'; CTX.textAlign = 'center';
  CTX.fillText(d.label, cx, d.y - 12); CTX.restore();
}
function drawBench(b) {
  const near = G.interact && G.interact.kind === 'bench' && Math.abs(G.interact.o.x - b.x) < 2;
  const g = CTX.createRadialGradient(b.x, b.y - 10, 2, b.x, b.y - 10, 74);
  g.addColorStop(0, near ? 'rgba(170,225,190,.32)' : 'rgba(150,190,170,.14)'); g.addColorStop(1, 'rgba(150,190,170,0)');
  CTX.fillStyle = g; CTX.fillRect(b.x - 74, b.y - 84, 148, 104);
  CTX.fillStyle = '#1a2324'; CTX.fillRect(b.x - 22, b.y - 16, 44, 8);
  CTX.fillStyle = '#54645a'; jaggedRect(b.x - 24, b.y - 20, 48, 8, b.x, 2); CTX.fill();
  CTX.fillStyle = '#2b3834'; CTX.fillRect(b.x - 18, b.y - 10, 5, 12); CTX.fillRect(b.x + 13, b.y - 10, 5, 12);
}
function drawPickups() {
  for (const it of G.pickups) {
    const y = it.y + Math.sin(G.time * 2 + it.x) * 5;
    CTX.save(); CTX.translate(it.x, y);
    const gold = it.t === 'geo' || it.t === 'nail' || it.t === 'crystalHeart';
    const glow = CTX.createRadialGradient(0, 0, 1, 0, 0, 30);
    glow.addColorStop(0, gold ? 'rgba(240,205,110,.5)' : 'rgba(170,225,200,.45)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    CTX.fillStyle = glow; CTX.fillRect(-30, -30, 60, 60);
    if (it.t === 'geo') { CTX.fillStyle = '#e8c46b'; CTX.beginPath(); CTX.arc(0, 0, 6, 0, 7); CTX.fill(); CTX.fillStyle = '#fff0b8'; CTX.beginPath(); CTX.arc(-2, -2, 2, 0, 7); CTX.fill(); }
    else if (it.t === 'mask') { CTX.fillStyle = '#dfe8dc'; CTX.beginPath(); CTX.moveTo(0, -9); CTX.quadraticCurveTo(9, -6, 7, 4); CTX.quadraticCurveTo(0, 11, -7, 4); CTX.quadraticCurveTo(-9, -6, 0, -9); CTX.fill(); CTX.fillStyle = '#1a2524'; CTX.fillRect(-3, -3, 2, 4); CTX.fillRect(2, -3, 2, 4); }
    else if (it.t === 'notch') { CTX.strokeStyle = '#e6eee2'; CTX.lineWidth = 3; CTX.beginPath(); CTX.arc(0, 0, 7, 0, 7); CTX.stroke(); }
    else if (it.t === 'nail') { CTX.strokeStyle = '#f0d98b'; CTX.lineWidth = 3; CTX.beginPath(); CTX.moveTo(0, -12); CTX.lineTo(0, 10); CTX.moveTo(-5, 8); CTX.lineTo(5, 8); CTX.stroke(); }
    else if (it.t === 'crystalHeart') { CTX.fillStyle = '#a9f0f2'; CTX.beginPath(); CTX.moveTo(0, -13); CTX.lineTo(9, 0); CTX.lineTo(0, 13); CTX.lineTo(-9, 0); CTX.closePath(); CTX.fill(); CTX.strokeStyle = '#e2ffff'; CTX.lineWidth = 2; CTX.stroke(); }
    else if (it.t === 'lore') { CTX.fillStyle = '#d8c893'; CTX.beginPath(); CTX.roundRect ? (CTX.beginPath(), CTX.roundRect(-7, -9, 14, 18, 2), CTX.fill()) : CTX.fillRect(-7, -9, 14, 18); CTX.strokeStyle = '#6b6040'; CTX.lineWidth = 1; CTX.strokeRect(-5, -6, 10, 1); CTX.strokeRect(-5, -2, 10, 1); CTX.strokeRect(-5, 2, 10, 1); }
    else { CTX.fillStyle = '#9fd9c0'; CTX.beginPath(); CTX.moveTo(0, -11); CTX.lineTo(8, -2); CTX.lineTo(0, 11); CTX.lineTo(-8, -2); CTX.closePath(); CTX.fill(); CTX.fillStyle = '#e8fff2'; CTX.beginPath(); CTX.arc(0, -2, 2.4, 0, 7); CTX.fill(); }
    CTX.restore();
  }
}
function drawDrops() {
  for (const d of G.drops) {
    CTX.fillStyle = 'rgba(235,195,100,.22)'; CTX.beginPath(); CTX.arc(d.x, d.y, 12, 0, 7); CTX.fill();
    CTX.fillStyle = '#e8c46b'; CTX.beginPath(); CTX.arc(d.x, d.y, 4, 0, 7); CTX.fill();
  }
}
function drawNpc(n) {
  CTX.save(); CTX.translate(n.x, n.y);
  const glow = CTX.createRadialGradient(0, -20, 2, 0, -20, 48);
  glow.addColorStop(0, n.kind === 'shop' ? 'rgba(220,180,130,.22)' : 'rgba(180,215,190,.2)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  CTX.fillStyle = glow; CTX.fillRect(-48, -68, 96, 94);
  if (n.kind === 'shop') {
    CTX.fillStyle = '#5b3d4f'; CTX.beginPath(); CTX.ellipse(0, -33, 24, 11, 0, 0, 7); CTX.fill();
    CTX.fillStyle = '#d9b39a'; CTX.beginPath(); CTX.ellipse(0, -25, 11, 9, 0, 0, 7); CTX.fill();
    CTX.fillStyle = '#2a2027'; CTX.beginPath(); CTX.moveTo(-14, -19); CTX.quadraticCurveTo(0, -26, 14, -19); CTX.lineTo(11, 0); CTX.lineTo(-11, 0); CTX.closePath(); CTX.fill();
    CTX.fillStyle = '#f4e2c0'; CTX.fillRect(-4, -26, 2, 3); CTX.fillRect(2, -26, 2, 3);
  } else {
    const queen = n.kind === 'queen', light = n.kind === 'radiance';
    CTX.fillStyle = light ? '#e8d69b' : '#141d20';
    CTX.beginPath(); CTX.moveTo(-13, 0); CTX.quadraticCurveTo(-16, -32, 0, -40); CTX.quadraticCurveTo(16, -32, 13, 0); CTX.closePath(); CTX.fill();
    CTX.fillStyle = queen ? '#c9b877' : '#b8c9bb'; CTX.beginPath(); CTX.ellipse(0, -32, 8, 10, 0, 0, 7); CTX.fill();
    CTX.fillStyle = '#101718'; CTX.fillRect(-5, -34, 3, 3); CTX.fillRect(2, -34, 3, 3);
    CTX.shadowColor = queen ? '#f0d68b' : '#dff3e6'; CTX.shadowBlur = 7; CTX.fillStyle = '#eafff0';
    CTX.fillRect(-4.5, -33.5, 1.5, 1.5); CTX.fillRect(2.5, -33.5, 1.5, 1.5); CTX.shadowBlur = 0;
  }
  CTX.restore();
}
function drawEnemy(e) {
  if (e.boss) return drawBoss(e);
  CTX.save(); CTX.translate(e.x + e.w / 2, e.y + e.h);
  const flash = e.hurt > 0;
  CTX.globalAlpha = e.iframes > 0 ? .6 : 1;
  if (e.telegraph > 0) { CTX.strokeStyle = 'rgba(230,120,120,.6)'; CTX.lineWidth = 2; CTX.beginPath(); CTX.arc(0, -e.h / 2, e.w * .9, 0, 7); CTX.stroke(); }
  if (e.t === 'flyer' || e.t === 'bee') {
    CTX.translate(0, -14 + Math.sin(e.anim * 8) * 2);
    const bee = e.t === 'bee';
    CTX.fillStyle = flash ? '#fff' : bee ? 'rgba(240,205,120,.65)' : 'rgba(180,205,190,.55)';
    const w = Math.sin(e.anim * (bee ? 30 : 22)) * 10;
    CTX.beginPath(); CTX.ellipse(-13, -4, 13, 5 + w * .2, -.4, 0, 7); CTX.fill();
    CTX.beginPath(); CTX.ellipse(13, -4, 13, 5 + w * .2, .4, 0, 7); CTX.fill();
    CTX.fillStyle = flash ? '#fff' : bee ? '#6b5220' : '#39473f';
    CTX.beginPath(); CTX.ellipse(0, 0, 11, 9, 0, 0, 7); CTX.fill();
    CTX.shadowColor = bee ? '#ffe1a0' : '#d5eccf'; CTX.shadowBlur = 6; CTX.fillStyle = bee ? '#fff0c0' : '#d5eccf';
    CTX.fillRect(-6, -2, 3, 3); CTX.fillRect(3, -2, 3, 3); CTX.shadowBlur = 0;
  } else if (e.t === 'shooter') {
    CTX.fillStyle = flash ? '#fff' : '#1b2629'; CTX.beginPath(); CTX.moveTo(-13, 0); CTX.quadraticCurveTo(-12, -30, 0, -34); CTX.quadraticCurveTo(12, -30, 13, 0); CTX.closePath(); CTX.fill();
    CTX.fillStyle = flash ? '#fff' : '#4e6a62'; CTX.beginPath(); CTX.ellipse(0, -22, 9, 11, 0, 0, 7); CTX.fill();
    CTX.shadowColor = '#e7c97f'; CTX.shadowBlur = 8; CTX.fillStyle = '#e7c97f'; CTX.beginPath(); CTX.arc(0, -23, 3.5, 0, 7); CTX.fill(); CTX.shadowBlur = 0;
  } else if (e.t === 'shade') {
    CTX.fillStyle = flash ? '#fff' : 'rgba(20,28,36,.95)'; CTX.beginPath(); CTX.moveTo(-13, 0); CTX.quadraticCurveTo(-16, -30, 0, -40); CTX.quadraticCurveTo(16, -30, 13, 0); CTX.closePath(); CTX.fill();
    CTX.fillStyle = '#eaf4ef'; CTX.fillRect(-6, -26, 4, 4); CTX.fillRect(2, -26, 4, 4);
  } else if (e.t === 'armored') {
    CTX.fillStyle = flash ? '#fff' : '#3b4149'; CTX.beginPath(); CTX.moveTo(-17, 0); CTX.quadraticCurveTo(-19, -34, 0, -38); CTX.quadraticCurveTo(19, -34, 17, 0); CTX.closePath(); CTX.fill();
    CTX.strokeStyle = '#84939c'; CTX.lineWidth = 2; CTX.beginPath(); CTX.moveTo(-14, -8); CTX.lineTo(14, -8); CTX.moveTo(-12, -18); CTX.lineTo(12, -18); CTX.stroke();
    CTX.fillStyle = '#e0b56d'; CTX.fillRect(-6, -28, 4, 3); CTX.fillRect(2, -28, 4, 3);
  } else {
    const spider = e.t === 'spider', elite = e.t === 'elite';
    CTX.strokeStyle = flash ? '#fff' : elite ? '#7a5a24' : spider ? '#2d2550' : '#1b2423'; CTX.lineWidth = spider || elite ? 2.5 : 2; CTX.beginPath();
    const legs = spider ? 4 : 3;
    for (let i = 0; i < legs; i++) CTX.moveTo((i - (legs - 1) / 2) * 7, -10), CTX.lineTo((i - (legs - 1) / 2) * 10 + Math.sin(e.anim * 12 + i) * 3, 0);
    CTX.stroke();
    CTX.fillStyle = flash ? '#fff' : elite ? '#a97b30' : spider ? '#4a3a6b' : '#3d5749'; CTX.beginPath(); CTX.ellipse(0, -13 + Math.sin(e.anim * 9) * 1.5, spider || elite ? 15 : 13, spider ? 7 : 9, 0, 0, 7); CTX.fill();
    CTX.fillStyle = flash ? '#fff' : elite ? '#6d4d1c' : '#2b3d34'; CTX.beginPath(); CTX.ellipse(e.dir * 8, -16, 7, 6, 0, 0, 7); CTX.fill();
    CTX.shadowColor = elite ? '#ffd884' : 'transparent'; CTX.shadowBlur = elite ? 8 : 0;
    CTX.fillStyle = elite ? '#ffe4a0' : spider ? '#e0b0d8' : '#d7e7c9'; CTX.fillRect(e.dir * 8 - 3, -18, 2, 2); CTX.fillRect(e.dir * 8 + 1, -18, 2, 2); CTX.shadowBlur = 0;
  }
  CTX.globalAlpha = 1; CTX.restore();
}
function drawBoss(e) {
  const th = THEMES[G.room.theme], rad = e.t === 'radiance';
  CTX.save(); CTX.translate(e.x + e.w / 2, e.y + e.h);
  CTX.globalAlpha = e.iframes > 0 ? .62 : 1;
  const flash = e.hurt > 0;
  const col = flash ? '#fff' : rad ? '#c9a95e' : e.t === 'voidKing' ? '#222131' : e.t === 'mantisLord' ? '#3b5c4d' : e.t === 'sentinel' ? '#3a4654' : e.t === 'shadeLord' ? '#1d2a33' : '#2c4a36';
  const edge = e.phase2 ? '#dd6b76' : e.t === 'mantisLord' ? '#b8d6a8' : th.edge;
  if (e.telegraph > 0) { CTX.strokeStyle = 'rgba(235,110,110,' + (.35 + .35 * Math.sin(G.time * 30)) + ')'; CTX.lineWidth = 3; CTX.beginPath(); CTX.arc(0, -e.h / 2, e.w * .95, 0, 7); CTX.stroke(); }
  CTX.fillStyle = 'rgba(0,0,0,.45)'; CTX.beginPath(); CTX.ellipse(0, 2, e.w * .6, 7, 0, 0, 7); CTX.fill();
  CTX.strokeStyle = col; CTX.lineWidth = 4; CTX.beginPath();
  for (let i = -2; i <= 2; i++) CTX.moveTo(i * 9, -e.h * .4), CTX.lineTo(i * 12 + Math.sin(e.anim * 7 + i) * 3, 0);
  CTX.stroke();
  CTX.fillStyle = col; CTX.beginPath();
  CTX.moveTo(-e.w * .45, 0); CTX.quadraticCurveTo(-e.w * .5, -e.h * .85, 0, -e.h); CTX.quadraticCurveTo(e.w * .5, -e.h * .85, e.w * .45, 0); CTX.closePath(); CTX.fill();
  CTX.strokeStyle = edge; CTX.lineWidth = 2; CTX.stroke();
  CTX.strokeStyle = edge; CTX.lineWidth = 3; CTX.beginPath();
  for (let i = -2; i <= 2; i++) { CTX.moveTo(i * 9, -e.h + 4); CTX.lineTo(i * 11, -e.h - 12 - Math.abs(i % 2) * 8); }
  CTX.stroke();
  CTX.shadowColor = rad ? '#ffe9a8' : '#c8e6b6'; CTX.shadowBlur = rad ? 18 : 0;
  CTX.fillStyle = rad ? '#fff4c2' : e.t === 'voidKing' ? '#c48fd8' : e.t === 'sentinel' ? '#e2b56d' : '#c8e6b6';
  CTX.fillRect(-e.w * .22, -e.h * .72, 6, 5); CTX.fillRect(e.w * .22 - 6, -e.h * .72, 6, 5); CTX.shadowBlur = 0;
  if (e.phase2) { CTX.globalAlpha = .5 + Math.sin(G.time * 10) * .2; CTX.fillStyle = '#e35d6c'; CTX.fillRect(-e.w * .22, -e.h * .72, 6, 3); CTX.fillRect(e.w * .22 - 6, -e.h * .72, 6, 3); CTX.globalAlpha = 1; }
  if (e.st === 'crouch' || e.st === 'summon' || e.st === 'volley') { CTX.strokeStyle = 'rgba(220,235,220,.35)'; CTX.lineWidth = 2; CTX.beginPath(); CTX.arc(0, -e.h / 2, e.w * .7 + Math.sin(G.time * 20) * 4, 0, 7); CTX.stroke(); }
  CTX.restore();
}
function drawPlayer(p) {
  for (const t of G.trail) {
    CTX.save(); CTX.globalAlpha = (t.life / .26) * .3; CTX.fillStyle = t.crystal ? '#a8f0f2' : '#8fc9b4';
    CTX.fillRect(t.x, t.y + 4, p.w, p.h - 4); CTX.restore();
  }
  CTX.save(); CTX.translate(p.x + p.w / 2, p.y + p.h);
  CTX.scale(p.facing * (1 + p.squash * .12), 1 - p.squash * .22);
  const inv = p.invuln > 0 && Math.floor(G.time * 22) % 2 === 0;
  CTX.globalAlpha = inv ? .48 : 1;
  const run = Math.min(1, Math.abs(p.vx) / 200), walk = Math.sin(p.anim * 15) * run;
  if (p.onGround) { CTX.fillStyle = 'rgba(0,0,0,.35)'; CTX.beginPath(); CTX.ellipse(0, 1, 14, 4, 0, 0, 7); CTX.fill(); }
  /* płaszcz z fizyką */
  CTX.fillStyle = '#12181b'; CTX.beginPath();
  CTX.moveTo(p.cape[0].x - (p.x + p.w / 2), p.cape[0].y - (p.y + p.h));
  for (let i = 1; i < p.cape.length; i++) CTX.lineTo(p.cape[i].x - (p.x + p.w / 2), p.cape[i].y - (p.y + p.h));
  for (let i = p.cape.length - 1; i >= 0; i--) {
    const c = p.cape[i], x = c.x - (p.x + p.w / 2) + (p.facing > 0 ? -2 : 2);
    CTX.lineTo(x, c.y - (p.y + p.h) + 4);
  }
  CTX.closePath(); CTX.fill();
  CTX.strokeStyle = '#2d3b3a'; CTX.lineWidth = 1.4; CTX.stroke();
  CTX.strokeStyle = '#161d1e'; CTX.lineWidth = 3; CTX.lineCap = 'round'; CTX.beginPath();
  CTX.moveTo(-3, -13); CTX.lineTo(-5 + walk * 5, 0); CTX.moveTo(3, -13); CTX.lineTo(5 - walk * 5, 0); CTX.stroke();
  CTX.fillStyle = '#1c2627'; CTX.beginPath(); CTX.ellipse(0, -22, 8, 10, 0, 0, 7); CTX.fill();
  CTX.fillStyle = '#c3cfc2'; CTX.beginPath();
  CTX.moveTo(-9, -33); CTX.quadraticCurveTo(-10, -43, -2, -44); CTX.quadraticCurveTo(8, -44, 9, -34); CTX.quadraticCurveTo(10, -27, 0, -26); CTX.quadraticCurveTo(-9, -27, -9, -33); CTX.closePath(); CTX.fill();
  CTX.strokeStyle = '#aebcab'; CTX.lineWidth = 3; CTX.beginPath(); CTX.moveTo(-7, -41); CTX.lineTo(-10, -50); CTX.moveTo(7, -41); CTX.lineTo(10, -49); CTX.stroke();
  CTX.strokeStyle = '#26312e'; CTX.lineWidth = 1.6; CTX.beginPath(); CTX.moveTo(-8, -36); CTX.quadraticCurveTo(0, -33, 8, -36); CTX.stroke();
  CTX.shadowColor = '#d9fff0'; CTX.shadowBlur = 8; CTX.fillStyle = '#eafff6'; CTX.fillRect(-5.5, -37, 3, 4); CTX.fillRect(2.5, -37, 3, 4); CTX.shadowBlur = 0;
  if (p.attackTimer > 0) {
    const reach = (hasCharm('longNail') ? 54 : 0) + NAIL_REACH[G.save.nail];
    const prog = 1 - p.attackTimer / (p.upper ? .26 : hasCharm('quickSlash') ? .19 : .27);
    CTX.save(); CTX.translate(0, p.upper ? -26 : -24);
    if (p.upper) {
      CTX.strokeStyle = 'rgba(160,210,188,.3)'; CTX.lineWidth = 16; CTX.beginPath(); CTX.arc(0, 0, 28, -2.5 + prog * 1.1, -.6 + prog * 1.1); CTX.stroke();
      CTX.strokeStyle = 'rgba(220,238,226,.95)'; CTX.lineWidth = 4 + G.save.nail * .4; CTX.beginPath(); CTX.arc(0, 0, 28, -2.45 + prog * 1.1, -.65 + prog * 1.1); CTX.stroke();
      CTX.strokeStyle = '#dce8dc'; CTX.lineWidth = 3.5; CTX.beginPath(); CTX.moveTo(0, -4); CTX.lineTo(0, -40 - prog * 6); CTX.stroke();
    } else {
      CTX.strokeStyle = 'rgba(160,210,188,.28)'; CTX.lineWidth = 14; CTX.beginPath(); CTX.arc(6, 0, reach * .78, -1.35 + prog * 1.8, -.2 + prog * 1.8); CTX.stroke();
      CTX.strokeStyle = 'rgba(220,238,226,.95)'; CTX.lineWidth = 3.5 + G.save.nail * .4; CTX.beginPath(); CTX.arc(6, 0, reach * .78, -1.3 + prog * 1.7, -.2 + prog * 1.7); CTX.stroke();
      CTX.strokeStyle = '#dce8dc'; CTX.lineWidth = 3; CTX.beginPath(); CTX.moveTo(6, -4); CTX.lineTo(6 + reach * .7, -12 - prog * 6); CTX.stroke();
    }
    CTX.restore();
  }
  if (p.counter > 0) {
    CTX.strokeStyle = 'rgba(150,240,245,' + (.35 + Math.sin(G.time * 14) * .15) + ')'; CTX.lineWidth = 2;
    CTX.beginPath(); CTX.arc(0, -22, 30, 0, 7); CTX.stroke();
  }
  if (p.winded > 0) {
    CTX.strokeStyle = 'rgba(180,140,110,.5)'; CTX.lineWidth = 2; CTX.setLineDash([4, 5]);
    CTX.beginPath(); CTX.arc(0, -22, 21, 0, 7); CTX.stroke(); CTX.setLineDash([]);
  }
  if (p.focusTimer > 0) { CTX.strokeStyle = 'rgba(150,235,200,.5)'; CTX.lineWidth = 2; CTX.beginPath(); CTX.arc(0, -22, 18 + Math.sin(G.time * 12) * 3, 0, 7); CTX.stroke(); }
  if (p.crystalReady) { CTX.strokeStyle = 'rgba(150,240,245,' + (.4 + Math.sin(G.time * 25) * .25) + ')'; CTX.lineWidth = 3; CTX.beginPath(); CTX.arc(0, -22, 24, 0, 7); CTX.stroke(); }
  CTX.globalAlpha = 1; CTX.restore();
}
function drawProjectiles() {
  for (const q of G.projectiles) {
    CTX.save(); CTX.translate(q.x + q.w / 2, q.y + q.h / 2);
    if (q.type === 'spirit' || q.type === 'spiritBig') {
      const big = q.type === 'spiritBig';
      CTX.shadowColor = '#9ce3d0'; CTX.shadowBlur = big ? 20 : 14; CTX.fillStyle = '#cdf6e8';
      CTX.beginPath(); CTX.ellipse(0, 0, big ? 19 : 14, big ? 11 : 7, 0, 0, 7); CTX.fill();
      CTX.fillStyle = '#6bbca6'; CTX.beginPath(); CTX.arc(-Math.sign(q.vx) * 6, 0, big ? 6 : 4, 0, 7); CTX.fill();
    } else if (q.type === 'wave') { CTX.fillStyle = 'rgba(220,180,140,.75)'; CTX.beginPath(); CTX.moveTo(-14, 8); CTX.lineTo(0, -10 + Math.sin(G.time * 20) * 3); CTX.lineTo(14, 8); CTX.closePath(); CTX.fill(); }
    else if (q.type === 'blade') { CTX.strokeStyle = '#d8e8dc'; CTX.lineWidth = 3; CTX.beginPath(); CTX.moveTo(-10, -6); CTX.lineTo(10, 6); CTX.moveTo(-10, 6); CTX.lineTo(10, -6); CTX.stroke(); }
    else {
      const light = q.type === 'light';
      CTX.shadowColor = light ? '#f5e6a8' : '#b98fd8'; CTX.shadowBlur = 12;
      CTX.fillStyle = light ? '#fff0bb' : q.type === 'void' ? '#cba5e4' : '#e8cf91';
      CTX.beginPath(); CTX.arc(0, 0, light ? 7 : 6, 0, 7); CTX.fill();
    }
    CTX.restore();
  }
}
function drawParticles() {
  for (const q of G.particles) {
    CTX.globalAlpha = clamp(q.life / q.max, 0, 1);
    CTX.fillStyle = q.color;
    if (q.kind === 'soul') { CTX.shadowColor = q.color; CTX.shadowBlur = 8; }
    if (q.kind === 'petal') { CTX.beginPath(); CTX.ellipse(q.x, q.y, 4, 2, q.rot, 0, 7); CTX.fill(); }
    else { CTX.beginPath(); CTX.arc(q.x, q.y, q.size, 0, 7); CTX.fill(); }
    CTX.shadowBlur = 0;
  }
  CTX.globalAlpha = 1;
  for (const r of G.rings) {
    CTX.globalAlpha = clamp(r.life / .35, 0, 1) * .7; CTX.strokeStyle = r.color; CTX.lineWidth = 3;
    CTX.beginPath(); CTX.arc(r.x, r.y, r.r, 0, 7); CTX.stroke(); CTX.globalAlpha = 1;
  }
}
function drawForeground() {
  for (let i = 0; i < 18; i++) {
    const r = mulberry32(i * 37), x = posMod(r() * G.room.w - G.camera.x * 1.15 + Math.sin(G.time * .5 + i) * 18, G.room.w), y = posMod(r() * G.room.h + Math.cos(G.time * .4 + i) * 12, G.room.h);
    CTX.fillStyle = THEMES[G.room.theme].dust; CTX.globalAlpha = .07 + r() * .1;
    CTX.beginPath(); CTX.arc(x, y, .8 + r() * 1.4, 0, 7); CTX.fill();
  }
  CTX.globalAlpha = 1;
}
function drawLights() {
  if (!G.room._lights) return;
  const th = THEMES[G.room.theme];
  CTX.save(); CTX.globalCompositeOperation = 'screen';
  for (const L of G.room._lights) {
    const x = L.x, y = L.y + Math.sin(G.time * .8 + L.ph) * 6;
    if (x < G.camera.x - 220 || x > G.camera.x + VIEW_W + 220) continue;
    const pulse = .12 + Math.sin(G.time * 1.7 + L.ph) * .035;
    const g = CTX.createRadialGradient(x, y, 0, x, y, L.r);
    g.addColorStop(0, hexA(th.accent, pulse)); g.addColorStop(1, 'rgba(0,0,0,0)');
    CTX.fillStyle = g; CTX.fillRect(x - L.r, y - L.r, L.r * 2, L.r * 2);
  }
  if (G.player && G.state !== 'dead') {
    const p = G.player, cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    const g = CTX.createRadialGradient(cx, cy, 0, cx, cy, 96);
    g.addColorStop(0, 'rgba(150,230,200,.13)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    CTX.fillStyle = g; CTX.fillRect(cx - 96, cy - 96, 192, 192);
  }
  CTX.restore();
}
function drawMaskIcon(x, y, s, full) {
  CTX.save(); CTX.translate(x, y); CTX.scale(s, s);
  CTX.fillStyle = full ? '#dce6da' : '#2a3434'; CTX.beginPath();
  CTX.moveTo(0, -10); CTX.quadraticCurveTo(10, -7, 8, 5); CTX.quadraticCurveTo(0, 12, -8, 5); CTX.quadraticCurveTo(-10, -7, 0, -10); CTX.closePath(); CTX.fill();
  CTX.fillStyle = full ? '#182122' : '#1c2324'; CTX.fillRect(-4, -2, 2.5, 4); CTX.fillRect(1.5, -2, 2.5, 4); CTX.restore();
}
function drawMinimap() {
  const x = VIEW_W - 176, y = 40, cw = 26, ch = 22;
  CTX.fillStyle = 'rgba(6,10,12,.75)'; CTX.fillRect(x - 8, y - 8, 186, 122);
  CTX.strokeStyle = '#2b3a37'; CTX.lineWidth = 1; CTX.strokeRect(x - 8, y - 8, 186, 122);
  const pos = id => [x + MAP_POS[id][0] * cw, y + MAP_POS[id][1] * ch];
  CTX.strokeStyle = '#354742'; CTX.lineWidth = 2; CTX.beginPath();
  for (const [a, b] of MAP_LINKS) { const pa = pos(a), pb = pos(b); CTX.moveTo(pa[0] + 10, pa[1] + 9); CTX.lineTo(pb[0] + 10, pb[1] + 9); }
  CTX.stroke();
  for (const id of Object.keys(MAP_POS)) {
    const q = pos(id), vis = G.visited[id], cur = G.roomId === id;
    CTX.fillStyle = vis ? cur ? '#b8e2cb' : '#4e6b5e' : '#1b2526'; CTX.fillRect(q[0], q[1], 20, 18);
    CTX.strokeStyle = cur ? '#e8fff2' : '#3a4c46'; CTX.lineWidth = cur ? 2 : 1; CTX.strokeRect(q[0], q[1], 20, 18);
    if (!vis && hasCharm('compass')) { CTX.fillStyle = 'rgba(200,170,110,.7)'; CTX.font = '11px Georgia'; CTX.textAlign = 'center'; CTX.fillText('?', q[0] + 10, q[1] + 14); }
    if (vis && G.save.defeated[id + ':boss']) { CTX.fillStyle = '#e0b56d'; CTX.font = '11px Georgia'; CTX.textAlign = 'center'; CTX.fillText('✦', q[0] + 10, q[1] + 14); }
    if (vis && G.save.bench.room === id) { CTX.fillStyle = '#a8e8cd'; CTX.fillRect(q[0] + 2, q[1] + 14, 5, 3); }
  }
  CTX.fillStyle = '#7d9087'; CTX.font = '10px Georgia, serif'; CTX.textAlign = 'left';
  CTX.fillText(Object.keys(G.visited).length + '/12 lokacji', x - 6, y + 106);
}
function drawHUD() {
  const p = G.player; if (!p) return;
  const hp = maxHp();
  for (let i = 0; i < hp; i++) drawMaskIcon(22 + i * 21, 24, 1.05, i < p.hp);
  if (G.save.combos > 1) {
    CTX.textAlign = 'left'; CTX.fillStyle = '#e8c46b'; CTX.font = '13px Georgia, serif';
    CTX.fillText('✦ ' + G.save.combos + ' trafień z rzędu', 22, 56);
  }
  if (p.chargeReady) {
    CTX.textAlign = 'left'; CTX.fillStyle = '#f0d68b'; CTX.font = '11px Georgia, serif';
    CTX.fillText('CIĘŻKI CIOS GOTOWY', 22, 72);
  }
  if (p.counter > 0) {
    CTX.textAlign = 'left'; CTX.fillStyle = '#a8f0f2'; CTX.font = '12px Georgia, serif';
    CTX.fillText('✦ KONTRA ×2', 22, 88);
  } else if (p.winded > 0) {
    CTX.textAlign = 'left'; CTX.fillStyle = '#c1926e'; CTX.font = '12px Georgia, serif';
    CTX.fillText('ZMĘCZENIE — UNIKNIJ', 22, 88);
  }
  const sx = 20, sy = VIEW_H - 46, sw = 136, sh = 16;
  CTX.fillStyle = 'rgba(10,16,18,.8)'; roundRectPath(sx, sy, sw, sh, 8); CTX.fill();
  CTX.strokeStyle = '#3a4f49'; CTX.lineWidth = 1.5; CTX.stroke();
  const sr = clamp(p.soul / 100, 0, 1);
  if (sr > 0) { const g = CTX.createLinearGradient(sx, 0, sx + sw, 0); g.addColorStop(0, '#5d9c8a'); g.addColorStop(1, '#b9ead1'); CTX.fillStyle = g; roundRectPath(sx + 2, sy + 2, (sw - 4) * sr, sh - 4, 6); CTX.fill(); }
  CTX.fillStyle = '#b9d8c7'; CTX.font = '10px Georgia, serif'; CTX.textAlign = 'left'; CTX.fillText('DUSZA', sx, sy - 5);
  CTX.textAlign = 'right'; CTX.fillStyle = '#e8c46b'; CTX.font = '15px Georgia, serif'; CTX.fillText('◉ ' + G.save.geo, VIEW_W - 18, 28);
  if (G.save.abilities.crystalDash) { CTX.textAlign = 'left'; CTX.fillStyle = '#a8f0f2'; CTX.font = '11px Georgia, serif'; CTX.fillText('◆ Kryształ', 164, VIEW_H - 44); }
  if (G.mode === 'rush' && G.rush) {
    CTX.textAlign = 'center'; CTX.fillStyle = '#f0d68b'; CTX.font = '16px Georgia, serif';
    CTX.fillText('BOSS RUSH  ' + (G.rush.index + 1) + '/10  ·  ' + G.rush.time.toFixed(1) + ' s', VIEW_W / 2, 26);
  }
  drawMinimap();
  if (G.boss && G.boss.active && !G.boss.dead) {
    const b = G.boss, bw = 430, bx = (VIEW_W - bw) / 2, by = VIEW_H - 24;
    CTX.fillStyle = 'rgba(8,11,13,.85)'; CTX.fillRect(bx - 2, by - 2, bw + 4, 14);
    CTX.fillStyle = '#1c2428'; CTX.fillRect(bx, by, bw, 10);
    CTX.fillStyle = b.phase2 ? '#d46970' : b.secret ? '#f0d68b' : '#9fbfae'; CTX.fillRect(bx, by, bw * clamp(b.hp / b.maxHp, 0, 1), 10);
    CTX.strokeStyle = '#54635c'; CTX.lineWidth = 1; CTX.strokeRect(bx, by, bw, 10);
    if (b.stunMeter > 0) { CTX.fillStyle = '#e8c46b'; CTX.fillRect(bx, by + 11, bw * clamp(b.stunMeter / 75, 0, 1), 3); }
    CTX.fillStyle = '#cbd8ce'; CTX.font = '11px Georgia, serif'; CTX.textAlign = 'center'; CTX.fillText(b.name.toUpperCase(), VIEW_W / 2, by - 6);
  }
  if (G.interact && G.state === 'playing') {
    CTX.textAlign = 'center'; CTX.font = '12px Georgia, serif';
    const prompt = '[' + (inputMode === 'pad' ? 'Y' : 'E') + '] ' + G.interact.label;
    const tx = clamp(p.x + p.w / 2 - G.camera.x, 80, VIEW_W - 80), ty = clamp(p.y - G.camera.y - 16, 30, VIEW_H - 40);
    CTX.fillStyle = 'rgba(8,12,14,.82)'; const w = CTX.measureText(prompt).width + 16;
    CTX.fillRect(tx - w / 2, ty - 15, w, 20); CTX.fillStyle = '#c5ddcd'; CTX.fillText(prompt, tx, ty);
  }
}
function drawVignette() {
  const g = CTX.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * .26, VIEW_W / 2, VIEW_H / 2, VIEW_H * .85);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.66)'); CTX.fillStyle = g; CTX.fillRect(0, 0, VIEW_W, VIEW_H);
  const th = THEMES[G.room.theme];
  CTX.fillStyle = th.fx === 'hive' ? 'rgba(255,200,90,.035)' : th.fx === 'crystal' ? 'rgba(120,220,230,.035)' : 'rgba(60,90,80,.02)';
  CTX.fillRect(0, 0, VIEW_W, VIEW_H);
}
function render() {
  CTX.setTransform(1, 0, 0, 1, 0, 0); CTX.clearRect(0, 0, VIEW_W, VIEW_H);
  if (!G.room) return;
  drawBackground(); CTX.save();
  const sx = settings.shake && G.shake > 0 ? (Math.random() - .5) * 12 * G.shake : 0;
  const sy = settings.shake && G.shake > 0 ? (Math.random() - .5) * 12 * G.shake : 0;
  CTX.translate(-G.camera.x + sx, -G.camera.y + sy);
  for (const s of G.solids) if (s.x + s.w > G.camera.x - 50 && s.x < G.camera.x + VIEW_W + 50) drawSolid(s);
  for (const s of (G.room.spikes || [])) drawSpikes(s, false);
  for (const s of G.tempHazards) drawSpikes(s, true);
  for (const d of G.doors) drawDoor(d);
  for (const b of (G.room.benches || [])) drawBench(b);
  drawPickups(); drawDrops();
  for (const n of (G.room.npcs || [])) drawNpc(n);
  for (const e of G.enemies) if (!e.dead) drawEnemy(e);
  if (G.player && G.state !== 'dead') drawPlayer(G.player);
  drawProjectiles(); drawParticles(); drawForeground(); drawLights();
  CTX.restore(); drawVignette();
  if (G.state !== 'title') drawHUD();
}

/* ---------- pętla ---------- */
function updateGame(dt) {
  updatePlayer(dt); updateEnemies(dt); updateWaves(dt); updateProjectiles(dt); updateDrops(dt);
  updatePickups(); checkProgress(); checkHazards(dt); updateParticles(dt); updateInteract(); updateCamera(dt);
  if (hit('pause')) togglePause();
  if (hit('inventory')) openInventory();
  if (hit('map')) openMap();
}
let last = 0;
function frame(ts) {
  const dt = Math.min((ts - last) / 1000 || .016, .033); last = ts;
  pollPad(); musicTick(); handlePadMenu();
  if (G.mode === 'rush' && G.rush && G.rush.nextAt === 0 && (G.state === 'playing' || G.state === 'dialog')) G.rush.time += dt;
  if (G.rush && G.rush.nextAt && G.time >= G.rush.nextAt && G.state === 'playing') { G.rush.nextAt = 0; loadRushBoss(); }
  if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) { $('toast').classList.add('hidden'); G.toast = null; } }
  if (G.hitstop > 0) { G.hitstop -= dt; G.time += dt; render(); clearPressed(); requestAnimationFrame(frame); return; }
  G.time += dt;
  switch (G.state) {
    case 'title': updateParticles(dt); break;
    case 'playing': updateGame(dt); break;
    case 'dialog': updateDialog(dt); updateParticles(dt); updateCamera(dt); break;
    case 'dead': updateParticles(dt); if ((hit('interact') || hit('jump')) && G.time - G.deadAt > .7) respawn(); break;
    case 'inventory': if (hit('inventory') || hit('pause')) closeInventory(); else if (hit('map')) { closeInventory(); openMap(); } break;
    case 'map': if (hit('map') || hit('pause') || hit('inventory')) closeMap(); break;
    case 'pause': if (hit('pause')) togglePause(); break;
    case 'shop': if (hit('interact') || hit('pause')) closeShop(); break;
    case 'settings': if (hit('pause')) closeSettings(); break;
  }
  render(); clearPressed(); requestAnimationFrame(frame);
}

/* ---------- przyciski i ustawienia ---------- */
$('btnNew').onclick = () => { initAudio(); applyVolumes(); startNew(); };
$('btnContinue').onclick = () => { initAudio(); applyVolumes(); continueGame(); };
$('btnResume').onclick = () => togglePause();
$('btnToTitle').onclick = () => toTitle();
$('btnEndTitle').onclick = () => toTitle();
$('btnBossRush').onclick = () => startBossRush();
$('btnRushTitle').onclick = () => leaveRush();
$('btnSettingsTitle').onclick = () => { initAudio(); openSettings('title'); };
$('btnSettingsPause').onclick = () => { initAudio(); openSettings('pause'); };
$('btnCloseSettings').onclick = closeSettings;
$('btnSoundTest').onclick = () => { initAudio(); applyVolumes(); sfx('test'); };
$('volMusic').oninput = e => { settings.music = +e.target.value; applyVolumes(); saveSettings(); };
$('volSfx').oninput = e => { settings.sfx = +e.target.value; applyVolumes(); saveSettings(); };
$('optShake').onchange = e => { settings.shake = e.target.checked; saveSettings(); };
$('optParticles').onchange = e => { settings.particles = e.target.checked; saveSettings(); };
$('optMusic').onchange = e => { settings.musicOn = e.target.checked; saveSettings(); if (!settings.musicOn && AC) for (const o of SND.drone) o.g.gain.setTargetAtTime(.0001, AC.currentTime, .3); else if (AC) setMusic(''); };
$('optDifficulty').onchange = e => { settings.difficulty = +e.target.value; saveSettings(); toast('Trudność: ' + (e.target.selectedOptions[0] ? e.target.selectedOptions[0].textContent : 'standardowa'), 2); };
$('btnContinue').disabled = !hasSave();

initRoom('crossroads', { x: 190, y: 540 });
requestAnimationFrame(frame);

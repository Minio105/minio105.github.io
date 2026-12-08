/* ==========================================================================
   FRONT 1943 — modele procedurallyjne (samoloty WWII i czołgi).
   Współrzędne modelu: X w prawo, Y do góry, Z do przodu.
   Format zgodny z silnikiem z OSKŁADÓW 3D: [{pts:[[x,y,z]...],c:[r,g,b]}]
   Model T-34/76 pochodzi z prawdziwego Blendera (models_blender.js).
   ========================================================================== */
"use strict";

function makeBuilder() {
  const faces = [];
  const add = (pts, c) => faces.push({ pts: pts.map(p => p.slice()), c: c.slice() });
  const box = (x, y, z, w, h, d, c) => {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
    add([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]], c);
    add([[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]], c);
    add([[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]], c);
    add([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]], c);
    add([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], c);
    add([[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]], c);
  };
  const poly = (pts, c) => add(pts, c);
  const mirror = (pts) => pts.map(p => [-p[0], p[1], p[2]]);
  const prism = (cx, cy, cz, r, h, n, c, phase) => {
    const top = [], bot = [];
    for (let i = 0; i < n; i++) {
      const a = (phase || 0) + i * Math.PI * 2 / n;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      bot.push([x, cy - h / 2, z]); top.push([x, cy + h / 2, z]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      add([bot[i], bot[j], top[j], top[i]], c);
    }
    add(top, c); add(bot.slice().reverse(), c);
  };
  return { faces, add, box, poly, mirror, prism };
}

function addPropeller(b,z,r){ b.faces.push({spin:true,at:[0,0,z],r:r}) }

const PAL = {
  olive:[74,92,58], olive2:[58,74,48], oliveLt:[104,120,76],
  sand:[150,137,96], sand2:[118,108,76],
  grey:[92,98,104], grey2:[66,72,78],
  raf:[86,104,74], raf2:[118,105,72], sky:[142,158,178],
  luft:[104,108,96], luft2:[70,76,68], yellow:[202,166,72],
  us:[96,110,84], us2:[122,132,108],
  steel:[132,140,148], dark:[38,44,52], glass:[30,58,86], glassLt:[92,142,176],
  red:[186,52,48], blue:[52,102,176], white:[222,226,222],
  rubber:[30,32,34], brass:[170,138,64], flame:[255,176,64]
};

/* --------------------------------------------------------- samoloty ----- */
function buildSpitfire() {
  const b = makeBuilder(), P = PAL;
  // kadłub
  b.box(0, 0, 0, 1.45, 1.15, 9.0, P.raf);
  b.add([[0,0,5.8],[-.72,-.5,4.5],[-.72,.5,4.5]], P.raf2);
  b.add([[0,0,5.8],[.72,.5,4.5],[.72,-.5,4.5]], P.raf2);
  b.box(0, -.62, 0, 1.2, .18, 8.6, P.raf2);
  // kamuflaż
  for (let z = -2; z < 4; z += 2.6) {
    b.add([[-.735,.05,z],[-.735,.58,z+.9],[.735,.58,z+.9],[.735,.05,z]], P.raf2);
  }
  // skrzydła eliptyczne
  for (const s of [-1, 1]) {
    const w = [
      [s*.7,.25,2.6],[s*2.4,.34,2.3],[s*5.0,.55,1.4],[s*7.6,.72,.15],
      [s*8.6,.78,-1.0],[s*8.0,.75,-2.4],[s*5.6,.62,-3.2],[s*2.4,.42,-3.4],[s*.7,.22,-3.2]
    ];
    b.poly(w, P.raf);
    b.poly(w.map(p => [p[0], p[1]-.22, p[2]]), P.raf2);
    // lotek
    b.add([[s*4.0,.60,-2.1],[s*7.4,.74,-2.3],[s*7.2,.73,-2.75],[s*4.0,.59,-2.6]], P.raf2);
    // kokarda
    b.add([[s*4.4,.665,-.55],[s*6.0,.71,-.55],[s*6.0,.71,-1.3],[s*4.4,.665,-1.3]], P.white);
    b.add([[s*4.7,.672,-.72],[s*5.7,.70,-.72],[s*5.7,.70,-1.12],[s*4.7,.672,-1.12]], P.blue);
    b.add([[s*5.05,.676,-.82],[s*5.35,.69,-.82],[s*5.35,.69,-1.02],[s*5.05,.676,-1.02]], P.red);
  }
  // usterzenie
  for (const s of [-1,1]) {
    b.add([[s*.6,.5,-3.7],[s*3.5,.62,-4.5],[s*3.3,.6,-5.5],[s*.6,.48,-5.2]], P.raf);
  }
  b.add([[0,.5,-3.6],[0,2.8,-5.1],[0,2.6,-5.5],[0,.5,-5.2]], P.raf2);
  b.add([[0,.5,-3.6],[0,.5,-5.2],[0,2.8,-5.1]], P.raf2);
  // owiewka
  b.add([[-.58,.55,1.4],[-.5,1.45,.6],[.5,1.45,.6],[.58,.55,1.4]], P.glass);
  b.add([[-.5,1.45,.6],[-.42,1.35,-1.2],[.42,1.35,-1.2],[.5,1.45,.6]], P.glassLt);
  b.box(0,1.48,.6,.12,.1,2.0,P.dark);
  // śmigło
  b.box(0,0,5.9,.28,.28,.7,P.dark);
  addPropeller(b,6.05,2.9);
  return b.faces;
}

function buildBf109() {
  const b = makeBuilder(), P = PAL;
  b.box(0, 0, -.2, 1.35, 1.1, 8.6, P.luft);
  b.add([[0,0,4.6],[-.65,-.45,3.7],[-.65,.45,3.7]], P.yellow);
  b.add([[0,0,4.6],[.65,.45,3.7],[.65,-.45,3.7]], P.yellow);
  b.box(0,-.58,-.2,1.1,.18,8.2,P.luft2);
  for (const s of [-1,1]) {
    const w = [[s*.66,.28,1.9],[s*3.4,.36,1.1],[s*6.8,.46,-.5],[s*7.4,.44,-1.4],
               [s*6.6,.42,-2.3],[s*3.2,.32,-2.5],[s*.66,.24,-2.3]];
    b.poly(w, P.luft);
    b.poly(w.map(p => [p[0],p[1]-.2,p[2]]), P.luft2);
    b.add([[s*3.0,.39,-1.5],[s*6.2,.45,-1.6],[s*6.0,.44,-2.05],[s*3.0,.38,-1.95]], P.luft2);
    b.add([[s*3.9,.43,-.95],[s*5.2,.45,-1.1],[s*5.2,.45,-1.6],[s*3.9,.43,-1.45]], P.red);
    b.add([[s*4.15,.44,-1.08],[s*4.95,.45,-1.18],[s*4.95,.45,-1.45],[s*4.15,.44,-1.35]], P.white);
    b.add([[s*.6,.5,-3.4],[s*3.1,.58,-4.2],[s*3.0,.56,-5.1],[s*.6,.48,-4.9]], P.luft);
  }
  b.add([[0,.5,-3.4],[0,2.5,-4.7],[0,2.3,-5.1],[0,.5,-4.9]], P.luft2);
  b.add([[0,.5,-3.4],[0,.5,-4.9],[0,2.5,-4.7]], P.luft2);
  b.add([[-.5,.55,1.0],[-.45,1.35,.25],[.45,1.35,.25],[.5,.55,1.0]], P.glass);
  b.add([[-.45,1.35,.25],[-.4,1.25,-1.1],[.4,1.25,-1.1],[.45,1.35,.25]], P.glassLt);
  b.box(0,0,4.75,.25,.25,.6,P.dark);
  addPropeller(b,4.9,2.5);
  // podwozie
  for (const s of [-1,1]) {
    b.add([[s*.9,-.5,.4],[s*2.1,-2.1,.1],[s*2.25,-2.05,.1],[s*1.05,-.48,.55]], P.dark);
    b.add([[s*2.0,-2.4,-.25],[s*2.4,-2.4,-.25],[s*2.4,-2.05,-.25],[s*2.0,-2.05,-.25]], P.rubber);
  }
  return b.faces;
}

function buildMustang() {
  const b = makeBuilder(), P = PAL;
  b.box(0,0,-.4,1.5,1.2,10.4,P.us);
  b.add([[0,0,5.4],[-.75,-.5,4.4],[-.75,.5,4.4]], P.steel);
  b.add([[0,0,5.4],[.75,.5,4.4],[.75,-.5,4.4]], P.steel);
  b.box(0,-.62,-.4,1.2,.18,9.8,P.us2);
  for (const s of [-1,1]) {
    const w = [[s*.72,.28,2.2],[s*3.0,.36,1.5],[s*6.4,.45,.1],[s*8.4,.5,-1.5],
               [s*8.2,.48,-2.4],[s*5.4,.4,-2.9],[s*2.4,.32,-2.7],[s*.72,.24,-2.6]];
    b.poly(w, P.us);
    b.poly(w.map(p => [p[0],p[1]-.2,p[2]]), P.us2);
    b.add([[s*4.6,.46,-1.5],[s*7.6,.5,-1.7],[s*7.5,.49,-2.05],[s*4.6,.45,-1.85]], P.us2);
    b.add([[s*3.8,.46,-.9],[s*5.4,.48,-1.05],[s*5.4,.48,-1.6],[s*3.8,.46,-1.45]], P.blue);
    b.add([[s*4.05,.47,-1.0],[s*5.15,.48,-1.12],[s*5.15,.48,-1.5],[s*4.05,.47,-1.38]], P.white);
    b.add([[s*4.4,.48,-1.12],[s*4.8,.48,-1.2],[s*4.8,.48,-1.42],[s*4.4,.48,-1.34]], P.red);
    b.add([[s*.7,.5,-4.2],[s*3.4,.6,-5.0],[s*3.2,.58,-6.0],[s*.7,.48,-5.6]], P.us);
  }
  b.add([[0,.5,-4.2],[0,2.7,-5.6],[0,2.5,-6.0],[0,.5,-5.6]], P.us2);
  b.add([[0,.5,-4.2],[0,.5,-5.6],[0,2.7,-5.6]], P.us2);
  // "bąbel" kabinowy
  b.add([[-.6,.5,2.0],[-.66,1.45,1.0],[-.5,1.7,-.2],[.5,1.7,-.2],[.66,1.45,1.0],[.6,.5,2.0]], P.glassLt);
  b.add([[-.62,1.1,1.5],[.62,1.1,1.5],[.5,1.7,-.2],[-.5,1.7,-.2]], P.glass);
  b.box(0,0,5.5,.25,.25,.6,P.dark);
  addPropeller(b,5.65,2.9);
  return b.faces;
}

function buildStuka() {
  const b = makeBuilder(), P = PAL;
  b.box(0,0,-.3,1.5,1.3,8.4,P.luft);
  b.add([[0,0,4.4],[-.75,-.55,3.5],[-.75,.55,3.5]], P.luft2);
  b.add([[0,0,4.4],[.75,.55,3.5],[.75,-.55,3.5]], P.luft2);
  b.box(0,-.66,-.3,1.2,.18,8.0,P.luft2);
  // skrzydła mewiaste
  for (const s of [-1,1]) {
    const w = [[s*.72,.25,2.2],[s*2.6,-.05,1.2],[s*4.6,.18,-.3],[s*7.2,.62,-1.6],
               [s*7.8,.6,-2.4],[s*6.4,.55,-3.0],[s*3.0,.1,-2.6],[s*.72,.2,-2.4]];
    b.poly(w, P.luft);
    b.poly(w.map(p => [p[0],p[1]-.22,p[2]]), P.luft2);
    b.add([[s*3.2,.0,-1.7],[s*7.0,.58,-1.85],[s*6.9,.57,-2.2],[s*3.2,-.01,-2.05]], P.luft2);
    b.add([[s*4.2,.2,-1.2],[s*5.4,.32,-1.5],[s*5.4,.32,-1.95],[s*4.2,.2,-1.65]], P.red);
    b.add([[s*4.45,.22,-1.32],[s*5.15,.29,-1.45],[s*5.15,.29,-1.8],[s*4.45,.22,-1.67]], P.white);
    // stałe podwozie
    b.add([[s*1.0,-.6,1.0],[s*2.4,-2.9,.8],[s*2.6,-2.85,.8],[s*1.2,-.58,1.2]], P.dark);
    b.add([[s*2.2,-3.15,.45],[s*2.9,-3.15,.45],[s*2.9,-2.7,.45],[s*2.2,-2.7,.45]], P.rubber);
    b.add([[s*.6,.5,-3.6],[s*3.3,.58,-4.5],[s*3.2,.56,-5.4],[s*.6,.48,-5.0]], P.luft);
  }
  b.add([[0,.5,-3.6],[0,2.6,-5.0],[0,2.4,-5.4],[0,.5,-5.0]], P.luft2);
  b.add([[0,.5,-3.6],[0,.5,-5.0],[0,2.6,-5.0]], P.luft2);
  b.add([[-.55,.55,1.3],[-.5,1.3,.4],[.5,1.3,.4],[.55,.55,1.3]], P.glass);
  b.add([[-.5,1.3,.4],[-.45,1.2,-1.4],[.45,1.2,-1.4],[.5,1.3,.4]], P.glassLt);
  b.add([[-.45,1.25,-1.6],[.45,1.25,-1.6],[.4,1.15,-3.0],[-.4,1.15,-3.0]], P.glass);
  // bomba pod kadłubem
  b.add([[-.35,-1.1,-.8],[.35,-1.1,-.8],[.35,-1.1,-2.9],[-.35,-1.1,-2.9]], P.dark);
  b.add([[-.35,-1.45,-.8],[.35,-1.45,-.8],[.35,-1.45,-2.9],[-.35,-1.45,-2.9]], P.grey2);
  b.add([[0,-1.1,-3.1],[-.35,-1.28,-2.8],[.35,-1.28,-2.8]], P.grey);
  b.box(0,0,4.55,.25,.25,.6,P.dark);
  addPropeller(b,4.7,2.7);
  return b.faces;
}

/* ------------------------------------------------------------- czołgi --- */
function buildSherman() {
  const b = makeBuilder(), P = PAL;
  b.box(0,.85,0,2.4,1.25,4.6,P.sand);
  b.box(0,1.55,1.1,2.1,.8,2.0,P.sand2);
  for (const s of [-1,1]) {
    b.box(s*1.35,.48,0,.62,1.0,4.9,P.rubber);
    for (let i=0;i<7;i++) b.box(s*1.36,.48,-2.0+i*.67,.68,.14,.22,P.dark);
  }
  b.prism(0,2.1,-.3,1.05,.95,8,P.sand,Math.PI/8);
  b.box(0,2.45,.75,.85,.5,.6,P.sand2);
  b.box(0,2.05,2.0,.24,.24,3.4,P.steel);
  b.box(0,2.05,3.75,.36,.36,.3,P.dark);
  b.box(-.55,2.65,-.3,.2,.2,.2,P.glass);
  b.box(.55,2.65,-.3,.2,.2,.2,P.glass);
  for (const s of [-1,1]) b.box(s*1.22,1.2,-1.6,.05,.5,1.2,P.sand2);
  return b.faces;
}

function buildTiger() {
  const b = makeBuilder(), P = PAL;
  b.box(0,.9,0,2.9,1.35,5.6,P.grey);
  b.box(0,1.65,1.2,2.55,.85,2.4,P.grey2);
  for (const s of [-1,1]) {
    b.box(s*1.62,.52,0,.72,1.1,5.9,P.rubber);
    for (let i=0;i<8;i++) b.box(s*1.63,.52,-2.5+i*.7,.78,.15,.24,P.dark);
  }
  b.prism(0,2.35,-.4,1.25,1.1,8,P.grey,Math.PI/8);
  b.prism(0,3.0,-.6,.5,.5,8,P.grey2,Math.PI/8);
  b.box(0,2.35,2.8,.28,.28,4.6,P.steel);
  b.box(0,2.35,5.15,.42,.42,.35,P.dark);
  b.box(-.62,3.05,-.6,.2,.2,.2,P.glass);
  b.box(.62,3.05,-.6,.2,.2,.2,P.glass);
  // dodatkowy pancerz czołowy
  b.add([[-1.45,.4,2.8],[1.45,.4,2.8],[1.45,1.5,2.8],[-1.45,1.5,2.8]], P.grey2);
  return b.faces;
}

function buildIS2() {
  const b = makeBuilder(), P = PAL;
  b.box(0,.85,0,3.0,1.3,5.9,[74,96,62]);
  b.box(0,1.6,1.1,2.7,.8,2.5,[58,80,52]);
  for (const s of [-1,1]) {
    b.box(s*1.7,.5,0,.75,1.05,6.1,P.rubber);
    for (let i=0;i<8;i++) b.box(s*1.71,.5,-2.6+i*.72,.8,.15,.25,P.dark);
  }
  b.prism(0,2.25,-.5,1.45,1.15,10,[82,104,68],Math.PI/10);
  b.prism(0,2.9,-.7,.55,.45,10,[62,84,54],Math.PI/10);
  b.box(0,2.25,3.0,.32,.32,5.2,P.steel);
  b.box(0,2.25,5.65,.46,.46,.4,P.dark);
  b.box(-.7,2.95,-.7,.2,.2,.2,P.glass);
  b.box(.7,2.95,-.7,.2,.2,.2,P.glass);
  b.add([[-1.5,.4,2.95],[1.5,.4,2.95],[1.5,1.55,2.95],[-1.5,1.55,2.95]],[58,80,52]);
  b.add([[-1.5,.4,2.99],[1.5,.4,2.99],[0,1.5,2.99]],P.red);
  return b.faces;
}

function buildFw190() {
  const b = makeBuilder(), P = PAL;
  b.box(0,0,-.2,1.55,1.2,8.8,P.luft);
  b.prism(0,0,3.9,.8,1.4,12,P.luft2);
  b.add([[0,0,4.8],[-.75,-.45,4.1],[-.75,.45,4.1]],P.yellow);
  b.add([[0,0,4.8],[.75,.45,4.1],[.75,-.45,4.1]],P.yellow);
  for (const s of [-1,1]) {
    const w=[[s*.72,.3,1.8],[s*3.2,.35,1.2],[s*7.4,.42,-.2],[s*8.6,.4,-1.4],
             [s*8.2,.38,-2.6],[s*4.2,.32,-2.8],[s*.72,.26,-2.5]];
    b.poly(w,P.luft);b.poly(w.map(p=>[p[0],p[1]-.2,p[2]]),P.luft2);
    b.add([[s*4.2,.4,-1.3],[s*7.8,.42,-1.5],[s*7.7,.41,-1.95],[s*4.2,.39,-1.75]],P.luft2);
    b.add([[s*4.4,.42,-.85],[s*5.6,.43,-1.0],[s*5.6,.43,-1.55],[s*4.4,.42,-1.4]],P.red);
    b.add([[s*4.65,.43,-.98],[s*5.35,.43,-1.07],[s*5.35,.43,-1.45],[s*4.65,.43,-1.36]],P.white);
    b.add([[s*.7,.5,-3.5],[s*3.6,.58,-4.6],[s*3.4,.56,-5.6],[s*.7,.48,-5.2]],P.luft);
  }
  b.add([[0,.5,-3.5],[0,2.9,-5.0],[0,2.7,-5.6],[0,.5,-5.2]],P.luft2);
  b.add([[-.55,.55,1.1],[-.5,1.35,.4],[.5,1.35,.4],[.55,.55,1.1]],P.glass);
  b.add([[-.5,1.35,.4],[-.45,1.25,-1.4],[.45,1.25,-1.4],[.5,1.35,.4]],P.glassLt);
  b.box(0,0,4.95,.25,.25,.6,P.dark);
  addPropeller(b,5.1,2.8);
  return b.faces;
}

/* ---------------------------------------------------------------- katalog */
const VEHICLES = [
  { id:'t34', kind:'tank', name:'T-34/76', tag:'CZOŁG', nation:'ZSRR', icon:'🛢️',
    desc:'Szybki, zwrotny, czołg z prawdziwego modelu Blendera. Dobry do flankingowania.',
    stats:{ hp:110, speed:26, turn:1.5, armor:1.0, reload:2.3, dmg:34, range:190 },
    model:()=>tintModel(window.BLENDER_MODEL_TANK || buildSherman(), PAL.olive) },
  { id:'sherman', kind:'tank', name:'M4 Sherman', tag:'CZOŁG', nation:'USA', icon:'🛡️',
    desc:'Niezawodny „Sherman”. Pancerz średni, świetne tempo ognia i widoczność.',
    stats:{ hp:120, speed:23, turn:1.35, armor:1.05, reload:1.9, dmg:29, range:180 },
    model:()=>buildSherman() },
  { id:'tiger', kind:'tank', name:'Tiger I', tag:'CZOŁG', nation:'III RZESZA', icon:'🐯',
    desc:'Ciężki pancerny kolos. Wolny, ale jego 88 mm przebija każdy czołg.',
    stats:{ hp:200, speed:15, turn:.85, armor:1.75, reload:3.1, dmg:62, range:250 },
    model:()=>buildTiger() },
  { id:'spitfire', kind:'plane', name:'Spitfire Mk IX', tag:'SAMOLOT', nation:'W. BRYTANIA', icon:'✈️',
    desc:'Zwinna maszyna myśliwska. Eliptyczne skrzydła, działka 20 mm.',
    stats:{ hp:75, speed:90, turn:1.55, armor:.6, reload:.22, dmg:8, range:150 },
    model:()=>buildSpitfire() },
  { id:'bf109', kind:'plane', name:'Bf 109 G', tag:'SAMOLOT', nation:'III RZESZA', icon:'⚡',
    desc:'Szybki przechwytywacz. Świetny w walce powietrznej, słaby w nurkowaniu.',
    stats:{ hp:70, speed:100, turn:1.35, armor:.6, reload:.20, dmg:8, range:150 },
    model:()=>buildBf109() },
  { id:'mustang', kind:'plane', name:'P-51 Mustang', tag:'SAMOLOT', nation:'USA', icon:'🦅',
    desc:'Myśliwiec dalekiego zasięgu. Długi kadłub, stabilny w locie i celny.',
    stats:{ hp:85, speed:96, turn:1.3, armor:.65, reload:.20, dmg:9, range:160 },
    model:()=>buildMustang() },
  { id:'stuka', kind:'plane', name:'Ju 87 Stuka', tag:'SAMOLOT', nation:'III RZESZA', icon:'💣',
    desc:'Bombowiec nurkujący. Powolny, ale niesie bombę 500 kg dla czołgów.',
    stats:{ hp:95, speed:62, turn:.85, armor:.8, reload:.30, dmg:7, range:140 },
    model:()=>buildStuka(), bombs:6 },
  { id:'is2', kind:'tank', name:'IS-2', tag:'CZOŁG', nation:'ZSRR', icon:'⭐',
    desc:'Czołg ciężki z wieżą odlewaną i armatą 122 mm. Odblokuj za 1400 XP.',
    stats:{ hp:235, speed:14, turn:.8, armor:1.95, reload:3.7, dmg:74, range:260 },
    model:()=>buildIS2() },
  { id:'fw190', kind:'plane', name:'Fw 190 A-8', tag:'SAMOLOT', nation:'III RZESZA', icon:'🛩️',
    desc:'Myśliwiec z silnikiem gwiazdowym. Szerokie skrzydła i ciężkie uzbrojenie. Odblokuj za 1000 XP.',
    stats:{ hp:92, speed:98, turn:1.42, armor:.7, reload:.18, dmg:10, range:165 },
    model:()=>buildFw190() }
];

const UNLOCKS={tiger:400,mustang:250,stuka:650,is2:1400,fw190:1000};

/* Grubość płyt pancernych w mm (przód/bok/tył/góra, kadłub i wieża)
   oraz działo: kaliber i przebicie na 100 m (mm). */
const ARMOR={
  t34:    {hf:45,hs:45,hr:40,ht:20,tf:52,ts:45,tr:45,tt:20,cal:76,pen:95,crew:5,fuel:100},
  sherman:{hf:75,hs:50,hr:50,ht:25,tf:75,ts:50,tr:50,tt:25,cal:75,pen:92,crew:5,fuel:100},
  tiger:  {hf:100,hs:80,hr:80,ht:40,tf:120,ts:80,tr:80,tt:40,cal:88,pen:135,crew:5,fuel:110},
  is2:    {hf:120,hs:90,hr:60,ht:30,tf:160,ts:90,tr:90,tt:30,cal:122,pen:175,crew:5,fuel:120},
  spitfire:{hf:0,hs:0,hr:0,ht:0,tf:0,ts:0,tr:0,tt:0,cal:20,pen:0,crew:1,fuel:100},
  bf109:  {hf:0,hs:0,hr:0,ht:0,tf:0,ts:0,tr:0,tt:0,cal:20,pen:0,crew:1,fuel:100},
  mustang:{hf:0,hs:0,hr:0,ht:0,tf:0,ts:0,tr:0,tt:0,cal:20,pen:0,crew:1,fuel:100},
  stuka:  {hf:0,hs:0,hr:0,ht:0,tf:0,ts:0,tr:0,tt:0,cal:20,pen:0,crew:2,fuel:100},
  fw190:  {hf:0,hs:0,hr:0,ht:0,tf:0,ts:0,tr:0,tt:0,cal:20,pen:0,crew:1,fuel:100}
};

const VEH_BY_ID = Object.fromEntries(VEHICLES.map(v => [v.id, v]));

function tintModel(model, color) {
  return model.map(f => {
    const c = f.c;
    const isDark = (c[0]+c[1]+c[2]) < 180;
    const mix = isDark ? color.map((v,i) => v*.55 + c[i]*.45) : color;
    return { pts:f.pts, c:mix.map(v => Math.round(v)) };
  });
}

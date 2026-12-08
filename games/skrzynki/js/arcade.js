"use strict";

/* =======================================================================
   🕹️ ARCADE — Snajper, Strzelnica, Defuse, Magnes
   Cztery małe gry w kasynie. Własne canvas, zero cudzych assetów.
   ======================================================================= */
const ARCADE_META = {
  sniper:{icon:"🕵️", name:"Snajper", kicker:"GRA 10 · PRECISION", tag:"FOCUS / WIND",
    desc:"Celuj w dalekie cele. Wiatr przesuwa celownik — przytrzymaj focus, żeby wyhamować oddech. Headshot daje najwięcej punktów."},
  aim:{icon:"🔫", name:"Strzelnica", kicker:"GRA 11 · REFLEKS", tag:"SZYBCELE",
    desc:"Cele wyskakują na ułamek sekundy. Klikaj je najszybciej jak się da — celność i seria budują mnożnik."},
  defuse:{icon:"🧨", name:"Defuse", kicker:"GRA 12 · PAMIĘĆ", tag:"SEKWENCJA",
    desc:"Zapamiętaj kolejność przewodów, potem rozbroj bombę, klikając je w odpowiedniej kolejności. Pomyłka zabiera czas."},
  magnet:{icon:"🧲", name:"Magnes", kicker:"GRA 13 · ZRĘCZNOŚĆ", tag:"ŁAP / UNIKAJ",
    desc:"Łap monety i skiny wiadrem, unikaj bomb. Power-upy: magnes, spowolnienie i podwójne monety."},
  knife:{icon:"🔪", name:"Knife Flip", kicker:"GRA 14 · TIMING", tag:"SPACE / KLIK",
    desc:"Obracaj nóż i wbij go w zieloną strefę. Im wyższa seria, tym węższy cel i szybszy wskaźnik. Pięć pomyłek i koniec."},
  snowballs:{icon:"❄️", name:"Śnieżki", kicker:"GRA 15 · REFLEKS", tag:"KLIK / SPACE",
    desc:"Śnieżki wyskakują na 45 sekund. Klikaj je jak najszybciej — seria mnoży punkty. Dobre wyniki dają 🎄 bombki na choinkę."}
};
const ARCADE_BOTS = {
  sniper:[{i:"🥉",n:"Tintin",s:1200},{i:"🥈",n:"Bizon",s:4000},{i:"🏆",n:"S1mple",s:12000}],
  aim:[{i:"🥉",n:"Bot Marcin",s:900},{i:"🥈",n:"Coldzera",s:3000},{i:"🏆",n:"TenZ",s:9000}],
  defuse:[{i:"🥉",n:"Saper",s:900},{i:"🥈",n:"Bombowiec",s:2500},{i:"🏆",n:"B hopping",s:7000}],
  magnet:[{i:"🥉",n:"Kolektor",s:300},{i:"🥈",n:"Wyjadacz",s:900},{i:"🏆",n:"Złodziej",s:2200}],
  knife:[{i:"🥉",n:"Rzutkarz",s:800},{i:"🥈",n:"Nożownik",s:2200},{i:"🏆",n:"Flip King",s:6000}],
  snowballs:[{i:"🥉",n:"Mrozik",s:1200},{i:"🥈",n:"Śnieżyca",s:3600},{i:"🏆",n:"Bałwan",s:9000}]
};
const ARCADE_DAILY_TARGET = {sniper:2500, aim:2000, defuse:1800, magnet:800, knife:1500, snowballs:2200};
const SHOOTER_CFG = {
  sniper:{dur:60, spawn:1.15, life:3.4, r:22, wind:true, focus:true, move:0.35},
  aim:{dur:45, spawn:0.55, life:1.7, r:15, wind:false, focus:false, move:0.9}
};
const DEFUSE_COLORS = ["#ef4444","#3b82f6","#22c55e","#f59e0b","#a855f7","#06b6d4"];
const ARCADE_RANKS = [
  {min:0,     name:"Nowicjusz", icon:"○"},
  {min:300,   name:"Strzelec",  icon:"✦"},
  {min:1500,  name:"Ekspert",   icon:"★"},
  {min:5000,  name:"Mistrz",    icon:"✹"},
  {min:20000, name:"Legenda",   icon:"✸"}
];
const MAGNET_ITEMS = [
  {type:"coin", icon:"🪙", color:"#ffd166", score:10, weight:42},
  {type:"skin", icon:"🎁", color:"#a855f7", score:30, weight:18},
  {type:"bomb", icon:"💣", color:"#ef4444", score:0, weight:18},
  {type:"magnet", icon:"🧲", color:"#38bdf8", score:0, weight:8},
  {type:"slow", icon:"🐌", color:"#4ade80", score:0, weight:8},
  {type:"x2", icon:"×2", color:"#f472b6", score:0, weight:6}
];
let arcade = {sniper:null, aim:null, defuse:null, magnet:null, knife:null, snowballs:null};
let arcadeBound = false;
const ARCADE_BG = {};
let ARCADE_FX = null;
const ARCADE_HUD_CACHE = {};

function arcadeLow(){ return !!(state.perfMode || state.reduceMotion || state.fast); }
function arcadeEls(id){
  return {
    canvas: $("#"+id+"Canvas"), overlay: $("#"+id+"Overlay"), start: $("#"+id+"StartBtn"),
    pause: $("#"+id+"PauseBtn"), focus: $("#"+id+"FocusBtn"), hud: $("#"+id+"Hud"),
    result: $("#"+id+"Result"), best: $("#"+id+"Best"), plays: $("#"+id+"Plays"), rank: $("#"+id+"Rank"), challenge: $("#"+id+"Challenge")
  };
}
function arcadeRec(id){ return (state.arcade && state.arcade[id]) || {best:0,plays:0}; }
function arcadeRank(id){
  const best=numFrom(arcadeRec(id).best);
  let r=ARCADE_RANKS[0];
  for(let i=0;i<ARCADE_RANKS.length;i++) if(best>=ARCADE_RANKS[i].min) r=ARCADE_RANKS[i];
  return r;
}
function arcadeCtx(id){ const c=arcadeEls(id).canvas; return c ? c.getContext("2d") : null; }
function arcadeSfx(kind){
  if(!state.sound || state.perfMode || typeof beep!=="function") return;
  switch(kind){
    case "start":  beep(330,.08,"square",.03); beep(660,.10,"square",.03,.08); break;
    case "shot":   beep(190,.07,"sawtooth",.035); break;
    case "hit":    beep(880,.06,"triangle",.04); break;
    case "head":   beep(1320,.09,"triangle",.05); beep(1760,.12,"sine",.035,.07); break;
    case "miss":   beep(120,.12,"sawtooth",.03); break;
    case "collect":beep(1046,.05,"square",.03); break;
    case "bomb":   beep(90,.25,"sawtooth",.06); break;
    case "power":  [523,659,784].forEach((f,i)=>beep(f,.09,"triangle",.035,i*.06)); break;
    case "correct":beep(784,.06,"triangle",.035); break;
    case "wrong":  beep(160,.18,"sawtooth",.04); break;
    case "clear":  [523,659,784,1046].forEach((f,i)=>beep(f,.14,"triangle",.04,i*.07)); break;
    case "flip":   beep(520,.05,"square",.025); break;
    case "stick":  beep(940,.06,"triangle",.045); beep(1410,.09,"sine",.03,.05); break;
    case "stab":   beep(130,.16,"sawtooth",.045); break;
  }
}

/* ---- cache statycznych warstw canvasu ---- */
function arcadeBg(id){
  if(ARCADE_BG[id]) return ARCADE_BG[id];
  const c=document.createElement("canvas"); c.width=360; c.height=420;
  const x=c.getContext("2d");
  if(id==="sniper"||id==="aim"){
    const g=x.createLinearGradient(0,0,0,420);
    g.addColorStop(0,id==="sniper"?"#12233c":"#0c1a30"); g.addColorStop(1,"#0a0f1c");
    x.fillStyle=g; x.fillRect(0,0,360,420);
    x.strokeStyle="rgba(126,155,220,.10)"; x.lineWidth=1;
    for(let px=0;px<=360;px+=30){ x.beginPath(); x.moveTo(px,0); x.lineTo(px,420); x.stroke(); }
    for(let py=0;py<=420;py+=30){ x.beginPath(); x.moveTo(0,py); x.lineTo(360,py); x.stroke(); }
    if(id==="sniper"){
      x.strokeStyle="rgba(255,243,196,.10)"; x.beginPath(); x.arc(180,210,150,0,Math.PI*2); x.stroke();
    }
  } else if(id==="defuse"){
    x.fillStyle="#0a101c"; x.fillRect(0,0,360,420);
    const glow=x.createRadialGradient(180,210,20,180,210,230);
    glow.addColorStop(0,"rgba(239,68,68,.16)"); glow.addColorStop(1,"rgba(10,16,28,0)");
    x.fillStyle=glow; x.fillRect(0,0,360,420);
  } else if(id==="knife"){
    const g=x.createLinearGradient(0,0,0,420);
    g.addColorStop(0,"#2a1a12"); g.addColorStop(1,"#0d0b14");
    x.fillStyle=g; x.fillRect(0,0,360,420);
    x.strokeStyle="rgba(255,209,102,.07)"; x.lineWidth=1;
    for(let py=0;py<420;py+=14){ x.beginPath(); x.moveTo(0,py); x.lineTo(360,py); x.stroke(); }
  } else if(id==="snowballs"){
    const g=x.createLinearGradient(0,0,0,420);
    g.addColorStop(0,"#0d2438"); g.addColorStop(0.55,"#0b1a2e"); g.addColorStop(1,"#070d1c");
    x.fillStyle=g; x.fillRect(0,0,360,420);
    x.fillStyle="rgba(226,244,255,.18)";
    for(let i=0;i<46;i++){
      const px=(i*79+17)%360, py=(i*131+23)%420, r=(i%4===0?2.2:1.2);
      x.beginPath(); x.arc(px,py,r,0,Math.PI*2); x.fill();
    }
    x.strokeStyle="rgba(186,230,253,.05)"; x.lineWidth=1;
    for(let py=48;py<420;py+=36){ x.beginPath(); x.moveTo(0,py); x.lineTo(360,py); x.stroke(); }
    x.fillStyle="rgba(255,255,255,.045)"; x.fillRect(0,380,360,40);
  } else {
    const g=x.createLinearGradient(0,0,0,420);
    g.addColorStop(0,"#10213d"); g.addColorStop(1,"#100a20");
    x.fillStyle=g; x.fillRect(0,0,360,420);
  }
  ARCADE_BG[id]=c; return c;
}
function arcadeFxLayer(){
  if(ARCADE_FX) return ARCADE_FX;
  const c=document.createElement("canvas"); c.width=360; c.height=420;
  const x=c.getContext("2d");
  x.globalAlpha=.045; x.fillStyle="#e8f2ff";
  for(let y=0;y<420;y+=4) x.fillRect(0,y,360,1);
  const v=x.createRadialGradient(180,210,120,180,210,260);
  v.addColorStop(0,"rgba(0,0,0,0)"); v.addColorStop(1,"rgba(0,0,0,.42)");
  x.globalAlpha=1; x.fillStyle=v; x.fillRect(0,0,360,420);
  ARCADE_FX=c; return c;
}

/* ---- rejestracja misji i osiągnięć ---- */
(function registerArcadeContent(){
  if(typeof MISSION_KINDS !== "undefined" && !MISSION_KINDS.arcade_score){
    MISSION_KINDS.arcade_score = {g:"week", icon:"🕹️", min:1, max:1, mult:2.4, on:"arcade_score",
      filter:(m,d)=>(d&&d.score||0)>=5000,
      txt:()=>`Zdobądź <b>5000 pkt</b> w jednej grze arcade`};
    MISSION_KINDS.arcade_head = {g:"hard", icon:"🎯", min:8, max:16, mult:1.8, on:"arcade_head",
      txt:n=>`Traf <b>${n}</b> headshotów w Snajperze / Strzelnicy`};
    MISSION_KINDS.arcade_clear = {g:"easy", icon:"🧩", min:3, max:6, mult:1.3, on:"arcade_clear",
      txt:n=>`Ukończ <b>${n}</b> rund arcade`};
  }
  if(typeof ACHIEVEMENTS !== "undefined" && !ACHIEVEMENTS.some(a=>a.id==="arcade_sniper")){
    Object.keys(ARCADE_META).forEach(k=>{
      ACHIEVEMENTS.push({id:"arcade_"+k, icon:ARCADE_META[k].icon, name:"Arcade: "+ARCADE_META[k].name,
        desc:"Rozegraj jedną rundę: "+ARCADE_META[k].name+".", target:1,
        prog:()=>numFrom(state.arcade&&state.arcade[k]&&state.arcade[k].plays),
        done:()=>numFrom(state.arcade&&state.arcade[k]&&state.arcade[k].plays)>=1,
        reward:{coins:20000}});
    });
  }
})();

/* ---- wstrzyknięcie paneli do kasyna ---- */
function arcadePanelHTML(id){
  const m=ARCADE_META[id];
  return `<div class="casino-card arcade-card casino-panel" data-casino-panel="${id}" role="tabpanel">
    <div class="cc-head"><div class="cc-title"><span class="cc-kicker">${m.kicker}</span><h3>${m.icon} ${m.name}</h3></div><span class="tag">${m.tag}</span></div>
    <p class="muted">${m.desc}</p>
    <div class="arcade-hud" id="${id}Hud"></div>
    <div class="arcade-challenge" id="${id}Challenge"></div>
    <div class="arcade-wrap" id="${id}Wrap" data-game="${id}">
      <canvas id="${id}Canvas" width="360" height="420" aria-label="${m.name} — minigra"></canvas>
      <div class="arcade-overlay" id="${id}Overlay"><div class="ao-card"><span class="ao-ico">${m.icon}</span>
        <h4 id="${id}OverlayTitle">Gotowy?</h4><p id="${id}OverlayText">Kliknij start, aby rozpocząć rundę.</p>
        <button class="btn primary" id="${id}StartBtn">🚀 Rozpocznij</button></div></div>
    </div>
    <div class="arcade-controls">
      <button class="tb-btn" id="${id}PauseBtn" disabled>⏸ Pauza</button>
      <button class="tb-btn" id="${id}HelpBtn" title="Powtórz samouczek" aria-label="Powtórz samouczek">❓ Samouczek</button>
      ${SHOOTER_CFG[id] && SHOOTER_CFG[id].focus ? `<button class="tb-btn" id="${id}FocusBtn">🎯 Focus</button><span class="muted arcade-tip">Shift / spacja = focus</span>` : `<span class="muted arcade-tip">${SHOOTER_CFG[id] ? "Klikaj cele myszką lub palcem" : "Steruj myszką lub palcem"}</span>`}
    </div>
    <div class="arcade-result" id="${id}Result"></div>
    <div class="arcade-meta"><span>Ranga: <b class="ar-rank" id="${id}Rank">○ Nowicjusz</b></span><span>Najlepszy: <b id="${id}Best">0</b></span><span>Rundy: <b id="${id}Plays">0</b></span></div>
  </div>`;
}
function arcadeInject(){
  const grid=$("#casinoGrid"); if(!grid || grid.dataset.arcadeReady) return;
  grid.dataset.arcadeReady="1";
  grid.insertAdjacentHTML("beforeend",Object.keys(ARCADE_META).map(arcadePanelHTML).join(""));
}

/* ---- nowe stany ---- */
function arcadeNewShooter(id){
  const cfg=SHOOTER_CFG[id];
  return {id, mode:"idle", time:cfg.dur, score:0, combo:1, shots:0, hits:0, heads:0, misses:0,
    cross:{x:180,y:210}, wind:0, breath:100, focus:false, targets:[], spawnCd:0.6, fx:[], raf:0, last:0};
}
function arcadeNewDefuse(){
  return {id:"defuse", mode:"idle", time:75, score:0, round:1, clears:0, mistakes:0,
    seq:[], step:0, phase:"show", phaseTime:2.2, raf:0, last:0};
}
function arcadeNewMagnet(){
  return {id:"magnet", mode:"idle", time:60, score:0, caught:0, lives:3, bucketX:180,
    items:[], spawnCd:0.4, power:{magnet:0,slow:0,x2:0}, raf:0, last:0};
}
function arcadeNewKnife(){
  return {id:"knife", mode:"idle", time:60, score:0, combo:1, lives:5, flips:0, sticks:0,
    marker:0, dir:1, speed:1.7, zone:{c:0.5,w:0.20}, fx:[], raf:0, last:0};
}
function arcadeNewSnowballs(){
  return {id:"snowballs", mode:"idle", time:45, score:0, combo:1, hits:0, misses:0,
    targets:[], spawnCd:0.4, fx:[], raf:0, last:0};
}
function arcadeNew(id){
  if(SHOOTER_CFG[id]) return arcadeNewShooter(id);
  if(id==="defuse") return arcadeNewDefuse();
  if(id==="knife") return arcadeNewKnife();
  if(id==="snowballs") return arcadeNewSnowballs();
  return arcadeNewMagnet();
}
function arcadeGet(id){ if(!arcade[id]) arcade[id]=arcadeNew(id); return arcade[id]; }

/* ---- UI ---- */
function arcadeToday(){
  const d=new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function arcadeRenderChallenge(id){
  const e=arcadeEls(id); if(!e.challenge) return;
  const today=arcadeToday();
  if(state.arcadeDaily.date!==today) state.arcadeDaily={date:today,scores:{}};
  const score=numFrom((state.arcadeDaily.scores||{})[id]);
  const target=ARCADE_DAILY_TARGET[id]||1000;
  const pct=Math.min(100,Math.round(100*score/target));
  const flags=(state.arcadeBots&&state.arcadeBots[id])||[0,0,0];
  const bots=(ARCADE_BOTS[id]||[]).map((b,i)=>{
    const done=numFrom(flags[i])>0;
    return `<span class="ac-bot${done?" done":""}" title="Pobiec wynik ${fmt(b.s)} pkt">${b.i} ${esc(b.n)} <b>${fmtShort(b.s)}</b>${done?" ✔":""}</span>`;
  }).join("");
  e.challenge.innerHTML=`<div class="ac-daily${score>=target?" done":""}"><span>🎯 Wyzwanie dnia</span><b>${fmtShort(score)} / ${fmtShort(target)}</b>
    <div class="ac-prog"><i style="width:${pct}%"></i></div></div><div class="ac-bots">${bots}</div>`;
}
function arcadeTutorialStart(id){ if(typeof tutorialStart==="function") tutorialStart(id); }
function arcadeTutorialSeen(id){ return typeof tutorialSeen==="function" ? tutorialSeen(id) : !!(state.arcadeTutorial&&state.arcadeTutorial[id]); }
function arcadeRender(id){
  arcadeInject();
  arcade[id]=arcadeGet(id);
  arcadeHUD(id);
  const e=arcadeEls(id);
  if(e.best) e.best.textContent=fmtShort(numFrom(arcadeRec(id).best));
  if(e.plays) e.plays.textContent=fmt(numFrom(arcadeRec(id).plays));
  if(e.rank){ const rk=arcadeRank(id); e.rank.textContent=rk.icon+" "+rk.name; e.rank.dataset.rank=rk.name; }
  arcadeRenderChallenge(id);
  const ctx=arcadeCtx(id); if(ctx) arcadeDraw(id,ctx);
  if(arcade[id].mode==="idle") arcadeOverlay(id,"Gotowy do gry?","Kliknij start i zacznij rundę.","🚀 Rozpocznij");
  if(arcade[id].mode==="idle" && !arcadeTutorialSeen(id) && !tutorialActive()) arcadeTutorialStart(id);
}
function renderArcade(id){ arcadeRender(id); }
function arcadeHUD(id){
  const s=arcade[id]; if(!s) return;
  const e=arcadeEls(id); if(!e.hud) return;
  const kind=SHOOTER_CFG[id]?"shoot":id;
  let c=ARCADE_HUD_CACHE[id];
  if(!c || !c.hud || !c.hud.isConnected || c.kind!==kind){
    const fields=SHOOTER_CFG[id]?["score","time","hits","combo"]:id==="defuse"?["score","time","round","mistakes"]:id==="knife"?["score","time","lives","combo"]:id==="snowballs"?["score","time","hits","combo"]:["score","time","lives","caught"];
    const labels=SHOOTER_CFG[id]?["Wynik","Czas","Trafienia","Combo"]:id==="defuse"?["Wynik","Czas","Runda","Błędy"]:id==="knife"?["Wynik","Czas","Życia","Combo"]:id==="snowballs"?["Wynik","Czas","Śnieżki","Seria"]:["Wynik","Czas","Życia","Złapane"];
    e.hud.innerHTML=fields.map((f,i)=>`<div><span>${labels[i]}</span><b data-f="${f}"></b></div>`).join("");
    const refs={}; fields.forEach(f=>{ refs[f]=e.hud.querySelector('[data-f="'+f+'"]'); });
    c=ARCADE_HUD_CACHE[id]={hud:e.hud,kind,fields,refs,last:{}};
  }
  const t=Math.max(0,Math.ceil(s.time))+"s";
  const vals=SHOOTER_CFG[id]
    ? {score:fmtShort(s.score),time:t,hits:s.hits+"/"+s.shots,combo:"×"+s.combo}
    : id==="defuse"
    ? {score:fmtShort(s.score),time:t,round:String(s.round),mistakes:s.mistakes+"/3"}
    : id==="knife"
    ? {score:fmtShort(s.score),time:t,lives:"♥".repeat(Math.max(0,s.lives))||"—",combo:"×"+s.combo}
    : id==="snowballs"
    ? {score:fmtShort(s.score),time:t,hits:String(s.hits),combo:"×"+s.combo}
    : {score:fmtShort(s.score),time:t,lives:"♥".repeat(Math.max(0,s.lives))||"—",caught:String(s.caught)};
  c.fields.forEach(f=>{
    const v=vals[f];
    if(c.last[f]!==v){ c.last[f]=v; if(c.refs[f]) c.refs[f].textContent=v; }
  });
  if(e.pause){
    const dis=s.mode==="idle"||s.mode==="over";
    if(e.pause.disabled!==dis) e.pause.disabled=dis;
    const pt=s.mode==="paused"?"▶ Wznów":"⏸ Pauza";
    if(e.pause.textContent!==pt) e.pause.textContent=pt;
  }
  if(e.focus && SHOOTER_CFG[id]) e.focus.classList.toggle("on",!!s.focus);
}
function arcadeOverlay(id,title,text,btn){
  const e=arcadeEls(id); if(!e.overlay) return;
  const t=$("#"+id+"OverlayTitle"), p=$("#"+id+"OverlayText"), b=e.start;
  if(t) t.textContent=title;
  if(p) p.textContent=text;
  if(b){ b.textContent=btn; b.style.display=""; }
  e.overlay.hidden=false; e.overlay.classList.add("show");
}
function arcadeHideOverlay(id){
  const e=arcadeEls(id); if(!e.overlay) return;
  e.overlay.classList.remove("show"); e.overlay.hidden=true;
}
function arcadeLeave(){
  Object.keys(ARCADE_META).forEach(id=>{ if(arcade[id]&&arcade[id].mode==="playing") arcadePause(id,true); });
}
function arcadePause(id,force){
  const s=arcade[id]; if(!s) return;
  if(s.mode==="playing"||force===true){
    s.mode="paused"; arcadeOverlay(id,"Pauza","Kliknij, aby wrócić do gry.","▶ Wznów"); arcadeHUD(id);
  } else if(s.mode==="paused"){
    s.mode="playing"; arcadeHideOverlay(id); s.last=performance.now(); arcadeHUD(id);
  }
}
function arcadeStart(id){
  arcade[id]=arcadeNew(id);
  const s=arcade[id]; s.mode="playing"; s.last=performance.now();
  if(id==="defuse") arcadeDefuseNext(s);
  arcadeHideOverlay(id);
  const r=arcadeEls(id).result; if(r) r.innerHTML="";
  arcadeHUD(id);
  if(!s.raf) s.raf=requestAnimationFrame(now=>arcadeLoop(id,now));
  arcadeSfx("start");
}
function arcadeResultHTML(id,s,coins,exp,isBest,ornaments){
  const rk=arcadeRank(id);
  const detail=id==="sniper"?`trafienia ${s.hits}/${s.shots} · headshoty ${s.heads}`
    :id==="aim"?`trafienia ${s.hits}/${s.shots}`
    :id==="defuse"?`rundy ${s.clears} · błędy ${s.mistakes}`
    :id==="knife"?`rzuty ${s.flips} · trafienia ${s.sticks}`
    :id==="snowballs"?`trafione śnieżki ${s.hits} · puda ${s.misses}`
    :`złapane ${s.caught}`;
  return `<div class="arcade-result-card"><span class="ar-ico">${ARCADE_META[id].icon}</span>
    <div class="ar-body"><div class="ar-line"><b>${ARCADE_META[id].name} · ${fmt(s.score)} pkt</b><span class="ar-rank">${rk.icon} ${rk.name}</span>${isBest?`<span class="ar-record">★ NOWY REKORD</span>`:""}</div>
      <span>${detail}</span></div>
    <div class="ar-rew"><b>+🪙 ${fmt(coins)}</b><small>+${fmt(exp)} EXP</small>${ornaments?`<small>🎄 +${ornaments} bomb${ornaments===1?"ka":"ki"}</small>`:""}</div></div>`;
}
function arcadeUpdateChallenges(id,score){
  const today=arcadeToday();
  if(state.arcadeDaily.date!==today) state.arcadeDaily={date:today,scores:{}};
  const sc=state.arcadeDaily.scores||{};
  sc[id]=Math.max(numFrom(sc[id]),score);
  state.arcadeDaily.scores=sc;
  const flags=(state.arcadeBots&&state.arcadeBots[id])||[0,0,0];
  let newBot=-1;
  (ARCADE_BOTS[id]||[]).forEach((b,i)=>{
    if(score>=b.s && !numFrom(flags[i])){ flags[i]=1; newBot=i; }
  });
  state.arcadeBots[id]=flags;
  if(newBot>=0){
    const b=ARCADE_BOTS[id][newBot];
    if(typeof toast==="function") toast(`🥊 <b>Pokonałeś bota!</b> ${b.i} ${esc(b.n)} — ${fmtShort(b.s)} pkt w ${ARCADE_META[id].name}`,"good");
    if(typeof confetti==="function") confetti(["#ffd166","#38bdf8"]);
  }
  return newBot>=0;
}
function arcadeFinish(id){
  const s=arcade[id]; if(!s||s.mode==="over") return;
  s.mode="over"; cancelAnimationFrame(s.raf); s.raf=0;
  const rec=state.arcade[id]||{best:0,plays:0};
  const coins=Math.round(s.score*1.25+(s.heads||0)*12+(s.clears||0)*220+(s.caught||0)*5+(s.sticks||0)*8+(id==="snowballs"?(s.hits||0)*6:0));
  const exp=Math.max(20,Math.round(s.score/4));
  const isBest=s.score>numFrom(rec.best);
  rec.best=Math.max(numFrom(rec.best),s.score); rec.plays=numFrom(rec.plays)+1;
  if(id==="sniper"){ rec.shots=numFrom(rec.shots)+s.shots; rec.heads=numFrom(rec.heads)+s.heads; }
  if(id==="aim"){ rec.hits=numFrom(rec.hits)+s.hits; }
  if(id==="defuse"){ rec.clears=numFrom(rec.clears)+s.clears; }
  if(id==="magnet"){ rec.caught=numFrom(rec.caught)+s.caught; }
  if(id==="knife"){ rec.flips=numFrom(rec.flips)+s.flips; rec.sticks=numFrom(rec.sticks)+s.sticks; }
  if(id==="snowballs"){ rec.hits=numFrom(rec.hits)+s.hits; rec.misses=numFrom(rec.misses)+s.misses; }
  state.arcade[id]=rec;
  arcadeUpdateChallenges(id,s.score);
  state.coins+=coins;
  state.stats.earned=numFrom(state.stats.earned)+coins;
  if(typeof coinFlyToBalance==="function") coinFlyToBalance(coins,arcadeEls(id).result);
  if(typeof addExp==="function") addExp(exp,"arcade_"+id);
  missionTrack("arcade_score",1,{score:s.score});
  missionTrack("arcade_clear",1);
  if((s.heads||0)>0) missionTrack("arcade_head",s.heads);
  if(typeof casinoLeagueAdd==="function") casinoLeagueAdd(id,coins);
  let ornaments=0;
  if(id==="snowballs"){
    ornaments=s.score>=900?3:s.score>=500?2:s.score>=180?1:0;
    if(ornaments>0 && typeof treeAddOrnament==="function") treeAddOrnament(ornaments,{silent:true,source:"arcade"});
  }
  if(typeof checkAchievements==="function") checkAchievements();
  markDirty(); save();
  const r=arcadeEls(id).result; if(r) r.innerHTML=arcadeResultHTML(id,s,coins,exp,isBest,ornaments);
  arcadeOverlay(id,"Koniec rundy","Sprawdź nagrodę poniżej i spróbuj pobić wynik.","🔁 Zagraj ponownie");
  arcadeRender(id);
  if(isBest && typeof confetti==="function") confetti(["#ffd166","#38bdf8","#ff4fd8"]);
  if(isBest && typeof journalAdd==="function") journalAdd("arcade",ARCADE_META[id].icon,"Nowy rekord arcade",ARCADE_META[id].name,fmt(s.score)+" pkt");
  if(typeof funComment==="function") funComment("arcade",id);
  if(typeof sfxWin==="function") sfxWin("covert");
}

/* ---- pętla ---- */
function arcadeLoop(id,now){
  const s=arcade[id];
  if(!s||s.mode!=="playing"){ if(s) s.raf=0; return; }
  const dt=Math.min(50,now-(s.last||now))/1000; s.last=now;
  if(SHOOTER_CFG[id]) arcadeShooterStep(id,s,dt);
  else if(id==="defuse") arcadeDefuseStep(s,dt);
  else if(id==="knife") arcadeKnifeStep(s,dt);
  else if(id==="snowballs") arcadeSnowballsStep(s,dt);
  else arcadeMagnetStep(s,dt);
  const ctx=arcadeCtx(id); if(ctx) arcadeDraw(id,ctx);
  arcadeHUD(id);
  s.raf=requestAnimationFrame(t=>arcadeLoop(id,t));
}

/* ---- Snajper / Strzelnica ---- */
function arcadeShooterStep(id,s,dt){
  const cfg=SHOOTER_CFG[id];
  s.time-=dt; if(s.time<=0){ arcadeFinish(id); return; }
  s.spawnCd-=dt;
  if(s.spawnCd<=0){
    s.spawnCd=cfg.spawn*(0.75+Math.random()*0.5);
    const r=cfg.r*(0.85+Math.random()*0.4);
    s.targets.push({x:r+8+Math.random()*(360-r*2-16),y:60+Math.random()*280,r,
      vx:(Math.random()-0.5)*120*cfg.move,vy:(Math.random()-0.5)*50*cfg.move,life:cfg.life,max:cfg.life});
  }
  if(cfg.wind){
    s.wind=Math.sin(performance.now()/1400)*28+Math.sin(performance.now()/430)*9;
    s.cross.x+=s.wind*dt*(s.focus?0.12:0.55);
  }
  if(cfg.focus){
    if(s.focus){ s.breath=Math.max(0,s.breath-26*dt); if(s.breath<=0) s.focus=false; }
    else s.breath=Math.min(100,s.breath+14*dt);
  }
  for(let i=s.targets.length-1;i>=0;i--){
    const t=s.targets[i];
    t.x+=t.vx*dt; t.y+=t.vy*dt; t.life-=dt;
    if(t.x<t.r||t.x>360-t.r) t.vx*=-1;
    if(t.y<50||t.y>350) t.vy*=-1;
    if(t.life<=0){ s.targets.splice(i,1); s.misses++; s.combo=1; }
  }
  for(let i=s.fx.length-1;i>=0;i--){
    const f=s.fx[i]; f.x+=f.vx*dt; f.y+=f.vy*dt; f.life-=dt;
    if(f.life<=0) s.fx.splice(i,1);
  }
}
function arcadeShoot(id){
  const s=arcade[id]; if(!s||s.mode!=="playing") return;
  s.shots++; arcadeSfx("shot");
  let hit=null, hi=-1, hd=1e9;
  for(let i=0;i<s.targets.length;i++){
    const t=s.targets[i], d=Math.hypot(t.x-s.cross.x,t.y-s.cross.y);
    if(d<t.r && d<hd){ hit=t; hi=i; hd=d; }
  }
  if(hit){
    const head=hd<hit.r*0.42;
    s.score+=(head?150:80)*s.combo;
    s.hits++; if(head) s.heads++;
    s.combo=Math.min(9,s.combo+1);
    s.targets.splice(hi,1);
    arcadeSfx(head?"head":"hit");
    arcadeBurst(id,s.cross.x,s.cross.y,head?"#ffd700":"#4ade80",head?12:7);
  } else {
    s.misses++; s.combo=1;
    arcadeSfx("miss");
    if(typeof funComment==="function") funComment("miss",id);
  }
}
function arcadeBurst(id,x,y,color,n){
  const s=arcade[id]; if(!s||arcadeLow()) return;
  if(s.fx.length>120) s.fx.splice(0,s.fx.length-120);
  for(let i=0;i<(n||8);i++){ const a=Math.random()*Math.PI*2,sp=50+Math.random()*140;
    s.fx.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:0.4,color}); }
}

/* ---- Defuse ---- */
function arcadeDefuseStep(s,dt){
  s.time-=dt; if(s.time<=0||s.mistakes>=3){ arcadeFinish("defuse"); return; }
  s.phaseTime-=dt;
  if(s.phase==="show"&&s.phaseTime<=0){ s.phase="input"; s.phaseTime=14; }
  if(s.phase==="wait"&&s.phaseTime<=0){ s.round++; arcadeDefuseNext(s); }
  if(s.phase==="input"&&s.phaseTime<=0){ s.phase="wait"; s.phaseTime=1; }
}
function arcadeDefuseClick(s,index){
  if(!s||s.mode!=="playing"||s.phase!=="input") return;
  if(s.seq[s.step]===index){
    s.step++;
    arcadeSfx("correct");
    if(s.step>=s.seq.length){
      s.score+=250*s.round+Math.round(s.phaseTime*10);
      s.clears++; s.phase="wait"; s.phaseTime=1.1;
      arcadeSfx("clear");
    }
  } else {
    s.mistakes++; s.time-=2; s.phaseTime-=1.5; s.step=0;
    arcadeSfx("wrong");
  }
}
function arcadeDefuseNext(s){
  const len=Math.min(6,2+Math.floor(s.round/1));
  const seq=[]; for(let i=0;i<len;i++) seq.push(Math.floor(Math.random()*6));
  s.seq=seq; s.step=0; s.phase="show"; s.phaseTime=2.2;
}
function arcadeDefuseStartRound(s){ s.round++; arcadeDefuseNext(s); }

/* ---- Knife Flip ---- */
function arcadeKnifeStep(s,dt){
  s.time-=dt; if(s.time<=0||s.lives<=0){ arcadeFinish("knife"); return; }
  s.marker+=s.dir*s.speed*dt;
  if(s.marker>=1){ s.marker=1; s.dir=-1; }
  if(s.marker<=0){ s.marker=0; s.dir=1; }
  for(let i=s.fx.length-1;i>=0;i--){
    const f=s.fx[i]; f.x+=f.vx*dt; f.y+=f.vy*dt; f.life-=dt;
    if(f.life<=0) s.fx.splice(i,1);
  }
}
function arcadeKnifeFlip(){
  const s=arcade.knife; if(!s||s.mode!=="playing") return;
  s.flips++; arcadeSfx("flip");
  const px=70+s.marker*220;
  if(Math.abs(s.marker-s.zone.c)<=s.zone.w/2){
    s.score+=100*s.combo; s.sticks++; s.combo=Math.min(9,s.combo+1);
    s.speed=Math.min(4.2,s.speed+0.07);
    s.zone={c:0.18+Math.random()*0.64,w:Math.max(0.055,s.zone.w-0.008)};
    arcadeSfx("stick"); arcadeBurst("knife",px,190,"#4ade80",8);
  } else {
    s.lives--; s.combo=1;
    arcadeSfx("stab"); arcadeBurst("knife",px,190,"#ef4444",6);
  }
}
function arcadeDrawKnife(s,ctx){
  const low=arcadeLow();
  ctx.drawImage(arcadeBg("knife"),0,0);
  const bx=70,bw=220,by=90,bh=250;
  const wood=ctx.createLinearGradient(bx,by,bx,by+bh);
  wood.addColorStop(0,"#6b4526"); wood.addColorStop(1,"#3a2416");
  ctx.fillStyle=wood; ctx.fillRect(bx,by,bw,bh);
  ctx.strokeStyle="#ffd166"; ctx.lineWidth=2; ctx.strokeRect(bx,by,bw,bh);
  const zx=bx+(s.zone.c-s.zone.w/2)*bw, zw=s.zone.w*bw;
  ctx.fillStyle="rgba(74,222,128,.28)"; ctx.fillRect(zx,168,zw,54);
  ctx.strokeStyle="#4ade80"; ctx.lineWidth=2; ctx.strokeRect(zx,168,zw,54);
  const n=Math.min(12,s.sticks);
  for(let i=0;i<n;i++){
    const kx=bx+18+((i*53)%184), ky=174+((i*37)%42);
    ctx.save(); ctx.translate(kx,ky); ctx.rotate(-0.5+(i%3)*0.5);
    ctx.fillStyle="#e8eefc"; ctx.fillRect(-2,-16,4,34);
    ctx.fillStyle="#ffd166"; ctx.fillRect(-5,8,10,8);
    ctx.restore();
  }
  const mx=bx+s.marker*bw;
  ctx.strokeStyle="#fff3c4"; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(mx,70); ctx.lineTo(mx,360); ctx.stroke();
  ctx.fillStyle="#ff4fd8"; ctx.beginPath(); ctx.moveTo(mx-7,70); ctx.lineTo(mx+7,70); ctx.lineTo(mx,84); ctx.closePath(); ctx.fill();
  for(const f of s.fx){ ctx.globalAlpha=Math.max(0,f.life*2.4); ctx.fillStyle=f.color; ctx.fillRect(f.x-2,f.y-2,4,4); }
  ctx.globalAlpha=1;
  ctx.fillStyle="rgba(255,255,255,.08)"; ctx.fillRect(70,372,220,6);
  ctx.fillStyle="#ffd166"; ctx.fillRect(70,372,220*s.marker,6);
  ctx.fillStyle="#9fb3d9"; ctx.font="900 9px Segoe UI"; ctx.textAlign="center";
  ctx.fillText("SPACJA / KLIK · SERIA ×"+s.combo,180,396);
  ctx.textAlign="left";
  if(!low){ ctx.strokeStyle="rgba(255,209,102,.35)"; ctx.lineWidth=1; ctx.strokeRect(bx-6,by-6,bw+12,bh+12); }
}

/* ---- Śnieżki ---- */
function arcadeSnowballsStep(s,dt){
  s.time-=dt; if(s.time<=0){ arcadeFinish("snowballs"); return; }
  s.spawnCd-=dt;
  if(s.spawnCd<=0){
    s.spawnCd=(arcadeLow()?0.9:0.62)*(0.75+Math.random()*0.5);
    const r=19+Math.random()*11;
    s.targets.push({x:r+10+Math.random()*(320-r*2),y:70+Math.random()*270,r,
      vy:10+Math.random()*22,life:1.35,max:1.35,spin:Math.random()*Math.PI*2});
  }
  for(let i=s.targets.length-1;i>=0;i--){
    const t=s.targets[i]; t.y+=t.vy*dt; t.life-=dt; t.spin+=dt*1.6;
    if(t.life<=0||t.y>400){ s.targets.splice(i,1); s.misses++; s.combo=1; }
  }
  for(let i=s.fx.length-1;i>=0;i--){
    const f=s.fx[i]; f.x+=f.vx*dt; f.y+=f.vy*dt; f.life-=dt;
    if(f.life<=0) s.fx.splice(i,1);
  }
}
function arcadeSnowballsHit(id,x,y){
  const s=arcade[id]; if(!s||s.mode!=="playing") return;
  let hi=-1,hd=1e9;
  for(let i=0;i<s.targets.length;i++){
    const t=s.targets[i],d=Math.hypot(t.x-x,t.y-y);
    if(d<t.r+6&&d<hd){ hi=i; hd=d; }
  }
  if(hi>=0){
    const t=s.targets[hi];
    s.score+=100*s.combo; s.hits++; s.combo=Math.min(9,s.combo+1);
    s.targets.splice(hi,1);
    arcadeSfx("hit"); arcadeBurst(id,t.x,t.y,"#e0f2fe",10);
  }else{
    s.misses++; s.combo=1; arcadeSfx("miss");
  }
}
function arcadeDrawSnowballs(s,ctx){
  const low=arcadeLow();
  ctx.drawImage(arcadeBg("snowballs"),0,0);
  if(!low){
    ctx.fillStyle="rgba(226,244,255,.55)";
    for(let i=0;i<22;i++){
      const px=(i*97+Math.floor(performance.now()/70+i*13))%360;
      const py=(i*53+Math.floor(performance.now()/160))%400;
      ctx.globalAlpha=.25+.35*((i%5)/5);
      ctx.beginPath(); ctx.arc(px,py,i%3===0?2:1.2,0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  for(const t of s.targets){
    const a=Math.max(0,Math.min(1,t.life/t.max));
    ctx.save(); ctx.translate(t.x,t.y); ctx.rotate(t.spin*0.12);
    ctx.globalAlpha=.45+.55*a;
    if(!low){ ctx.shadowColor="#bae6fd"; ctx.shadowBlur=14; }
    ctx.fillStyle="#f2f9ff"; ctx.beginPath(); ctx.arc(0,0,t.r,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
    ctx.strokeStyle="#7dd3fc"; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,t.r,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle="#38bdf8"; ctx.font="900 "+Math.round(t.r*1.25)+"px Segoe UI";
    ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("❄",0,1);
    ctx.restore();
  }
  ctx.globalAlpha=1;
  for(const f of s.fx){ ctx.globalAlpha=Math.max(0,f.life*2.4); ctx.fillStyle=f.color; ctx.fillRect(f.x-2,f.y-2,4,4); }
  ctx.globalAlpha=1;
  ctx.fillStyle="rgba(255,255,255,.08)"; ctx.fillRect(12,12,336,6);
  ctx.fillStyle="#7dd3fc"; ctx.fillRect(12,12,336*Math.max(0,s.time)/45,6);
  ctx.fillStyle="#bae6fd"; ctx.font="900 9px Segoe UI"; ctx.textAlign="right";
  ctx.fillText("SERIA ×"+s.combo,348,30);
  ctx.textAlign="left";
}

/* ---- Magnes ---- */
function arcadePickItem(){
  const total=MAGNET_ITEMS.reduce((a,x)=>a+x.weight,0);
  let r=Math.random()*total;
  for(const it of MAGNET_ITEMS){ r-=it.weight; if(r<=0) return it; }
  return MAGNET_ITEMS[0];
}
function arcadeMagnetStep(s,dt){
  s.time-=dt; if(s.time<=0||s.lives<=0){ arcadeFinish("magnet"); return; }
  Object.keys(s.power).forEach(k=>{ if(s.power[k]>0) s.power[k]=Math.max(0,s.power[k]-dt); });
  s.spawnCd-=dt;
  if(s.spawnCd<=0){
    s.spawnCd=(arcadeLow()?0.65:0.42)*(0.8+Math.random()*0.5);
    const def=arcadePickItem();
    s.items.push({x:24+Math.random()*312,y:-16,type:def.type,icon:def.icon,color:def.color,score:def.score,vy:120+Math.random()*90+Math.min(140,(60-s.time)*2)});
  }
  const fall=s.power.slow>0?0.45:1;
  for(let i=s.items.length-1;i>=0;i--){
    const it=s.items[i]; it.y+=it.vy*fall*dt;
    if(it.y>=382&&it.y<410&&Math.abs(it.x-s.bucketX)<36){
      if(it.type==="bomb"){ s.lives--; arcadeSfx("bomb"); }
      else if(it.type==="magnet"||it.type==="slow"||it.type==="x2"){
        s.power[it.type]=Math.max(s.power[it.type],8);
        arcadeSfx("power");
      } else {
        const mul=s.power.x2>0?2:1;
        s.score+=it.score*mul; s.caught++;
        arcadeSfx("collect");
      }
      s.items.splice(i,1); continue;
    }
    if(it.y>440) s.items.splice(i,1);
  }
}

/* ---- rysowanie ---- */
function arcadePostFX(ctx){
  if(arcadeLow()) return;
  ctx.drawImage(arcadeFxLayer(),0,0);
}
function arcadeDraw(id,ctx){
  const s=arcade[id]; if(!s) return;
  ctx.save();
  if(id==="sniper"||id==="aim") arcadeDrawShooter(id,s,ctx);
  else if(id==="defuse") arcadeDrawDefuse(s,ctx);
  else if(id==="knife") arcadeDrawKnife(s,ctx);
  else if(id==="snowballs") arcadeDrawSnowballs(s,ctx);
  else arcadeDrawMagnet(s,ctx);
  arcadePostFX(ctx);
  ctx.restore();
}
function arcadeDrawShooter(id,s,ctx){
  const low=arcadeLow();
  ctx.drawImage(arcadeBg(id),0,0);
  for(const t of s.targets){
    const a=Math.max(0,Math.min(1,t.life/t.max));
    ctx.globalAlpha=.35+.65*a;
    if(!low){ ctx.shadowColor="#38bdf8"; ctx.shadowBlur=10; }
    ctx.fillStyle="#38bdf8"; ctx.beginPath(); ctx.arc(t.x,t.y,t.r,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur=0; ctx.fillStyle="#0a1020"; ctx.beginPath(); ctx.arc(t.x,t.y,t.r*0.42,0,Math.PI*2); ctx.fill();
    if(!arcadeLow()){
      ctx.globalAlpha=.12+.22*a; ctx.strokeStyle="#bae6fd"; ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(t.x,t.y,t.r+4+Math.sin(performance.now()/220+t.x)*2,0,Math.PI*2); ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  for(const f of s.fx||[]){ ctx.globalAlpha=Math.max(0,f.life*2.4); ctx.fillStyle=f.color; ctx.fillRect(f.x-2,f.y-2,4,4); }
  ctx.globalAlpha=1;
  const cx=s.cross.x, cy=s.cross.y;
  ctx.strokeStyle=s.focus?"#ffd166":"#fff3c4"; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(cx,cy,15,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx-28,cy); ctx.lineTo(cx-8,cy); ctx.moveTo(cx+8,cy); ctx.lineTo(cx+28,cy);
  ctx.moveTo(cx,cy-28); ctx.lineTo(cx,cy-8); ctx.moveTo(cx,cy+8); ctx.lineTo(cx,cy+28); ctx.stroke();
  ctx.fillStyle="#ff4fd8"; ctx.fillRect(cx-1,cy-1,2,2);
  if(id==="sniper"){
    ctx.fillStyle="rgba(255,255,255,.09)"; ctx.fillRect(12,396,336,7);
    ctx.fillStyle=s.focus?"#ffd166":"#38bdf8"; ctx.fillRect(12,396,336*s.breath/100,7);
    ctx.fillStyle="#9fb3d9"; ctx.font="900 9px Segoe UI"; ctx.fillText("ODDECH",12,392);
    ctx.fillText((s.wind>0?"WIND →":"← WIND")+" "+Math.abs(Math.round(s.wind)),360-76,392);
  }
}
function arcadeDrawDefuse(s,ctx){
  ctx.drawImage(arcadeBg("defuse"),0,0);
  if(s.time<15 && !arcadeLow()){
    ctx.strokeStyle=`rgba(239,68,68,${.18+.18*Math.sin(performance.now()/120)})`;
    ctx.lineWidth=3; ctx.strokeRect(30,56,300,298);
  }
  ctx.fillStyle="#111c33"; ctx.strokeStyle="#33456f"; ctx.lineWidth=1;
  ctx.fillRect(34,60,292,290); ctx.strokeRect(34,60,292,290);
  ctx.fillStyle="#9fb3d9"; ctx.font="900 11px Segoe UI"; ctx.textAlign="center";
  ctx.fillText(s.phase==="show"?"ZAPAMIĘTAJ KOLEJNOŚĆ":s.phase==="input"?"ROZBRAJ BOMBĘ":s.phase==="wait"?"ROZBRANA ✓":"",180,88);
  const colors=s.seq.length?s.seq.map(i=>DEFUSE_COLORS[i]):DEFUSE_COLORS.map((_,i)=>i);
  for(let i=0;i<6;i++){
    const x=180+(i-2.5)*42, y=150;
    ctx.fillStyle=DEFUSE_COLORS[i]; ctx.globalAlpha=s.phase==="show"?.95:.55;
    ctx.fillRect(x-12,y,24,150);
    ctx.globalAlpha=1;
    if(s.phase==="show"){
      const order=s.seq.indexOf(i);
      ctx.fillStyle="#070b14"; ctx.font="900 12px Segoe UI";
      ctx.fillText(order>=0?String(order+1):"",x,y+16);
    }
    if(s.phase==="input"&&s.step<s.seq.length&&s.seq[s.step]===i){
      ctx.strokeStyle="#fff3c4"; ctx.lineWidth=3; ctx.strokeRect(x-14,y-4,28,158);
    }
  }
  ctx.fillStyle="rgba(255,255,255,.08)"; ctx.fillRect(34,330,292,7);
  ctx.fillStyle=s.time<15?"#ef4444":"#38e08a"; ctx.fillRect(34,330,292*Math.max(0,s.time)/75,7);
  ctx.fillStyle="#fda4af"; ctx.font="900 10px Segoe UI"; ctx.textAlign="left";
  ctx.fillText("BŁĘDY "+s.mistakes+"/3",34,352);
  ctx.textAlign="right"; ctx.fillText("RUNDA "+s.round,326,352);
  ctx.textAlign="center";
}
function arcadeDrawMagnet(s,ctx){
  const low=arcadeLow();
  ctx.drawImage(arcadeBg("magnet"),0,0);
  ctx.fillStyle="rgba(255,255,255,.35)";
  for(let i=0;i<20;i++) ctx.fillRect((i*71)%360,(i*133+Math.floor(s.time*8))%370,1.3,1.3);
  for(const it of s.items){
    ctx.save(); ctx.translate(it.x,it.y);
    if(!low){ ctx.shadowColor=it.color; ctx.shadowBlur=10; }
    ctx.fillStyle=it.color; ctx.font="900 15px Segoe UI"; ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(it.icon,0,0); ctx.restore();
  }
  const bx=s.bucketX;
  ctx.fillStyle="#ffd166"; if(!low){ ctx.shadowColor="#ffd166"; ctx.shadowBlur=14; }
  ctx.beginPath(); ctx.moveTo(bx-36,386); ctx.lineTo(bx+36,386); ctx.lineTo(bx+26,414); ctx.lineTo(bx-26,414); ctx.closePath(); ctx.fill();
  ctx.shadowBlur=0; ctx.fillStyle="#0a1020"; ctx.fillRect(bx-30,392,60,5);
  if(s.power.magnet>0){
    ctx.strokeStyle="rgba(56,189,248,.7)"; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(bx,390,52,0,Math.PI*2); ctx.stroke();
    if(!arcadeLow()){
      for(let i=0;i<3;i++){
        const rr=64+i*16+Math.sin(performance.now()/180+i)*3;
        ctx.globalAlpha=.25-i*.06; ctx.beginPath(); ctx.arc(bx,390,rr,Math.PI*.1,Math.PI*.9); ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
  }
  if(s.power.x2>0 && !arcadeLow()){
    ctx.strokeStyle="rgba(244,114,182,.65)"; ctx.lineWidth=2;
    ctx.strokeRect(bx-40,384,80,32);
  }
  ctx.fillStyle="rgba(255,255,255,.08)"; ctx.fillRect(12,12,336,6);
  ctx.fillStyle="#38e08a"; ctx.fillRect(12,12,336*Math.max(0,s.time)/60,6);
  ctx.fillStyle="#ffb4b4"; ctx.font="900 9px Segoe UI"; ctx.textAlign="right";
  ctx.fillText("♥".repeat(Math.max(0,s.lives)),348,30);
  const powers=[["magnet","🧲"],["slow","🐌"],["x2","×2"]].filter(p=>s.power[p[0]]>0);
  if(powers.length){ ctx.textAlign="left"; ctx.fillText(powers.map(p=>p[1]+" "+Math.ceil(s.power[p[0]])+"s").join("  "),12,30); }
}

/* ---- wejścia ---- */
function arcadeBind(){
  if(arcadeBound) return;
  arcadeBound=true;
  arcadeInject();
  Object.keys(ARCADE_META).forEach(id=>{
    const e=arcadeEls(id);
    if(e.start) e.start.addEventListener("click",()=>{
      if(!arcadeTutorialSeen(id)){ arcadeTutorialStart(id); return; }
      const s=arcade[id];
      if(!s||s.mode==="idle"||s.mode==="over") arcadeStart(id);
      else if(s.mode==="paused") arcadePause(id);
    });
    if(e.pause) e.pause.addEventListener("click",()=>arcadePause(id));
    const help=$("#"+id+"HelpBtn");
    if(help) help.addEventListener("click",()=>arcadeTutorialStart(id));
    if(e.focus && SHOOTER_CFG[id]) e.focus.addEventListener("click",()=>{
      const s=arcade[id]; if(s&&s.mode==="playing"){ s.focus=!s.focus; arcadeHUD(id); }
    });
    const cv=e.canvas;
    if(cv){
      if(SHOOTER_CFG[id]){
        const move=ev=>{ const s=arcade[id]; if(!s||s.mode!=="playing") return; const r=cv.getBoundingClientRect(); s.cross.x=(ev.clientX-r.left)*(360/r.width); s.cross.y=(ev.clientY-r.top)*(420/r.height); };
        cv.addEventListener("pointermove",move);
        cv.addEventListener("pointerdown",ev=>{ move(ev); arcadeShoot(id); });
      } else if(id==="defuse"){
        cv.addEventListener("pointerdown",ev=>{
          const s=arcade[id]; if(!s||s.mode!=="playing") return;
          const r=cv.getBoundingClientRect(), x=(ev.clientX-r.left)*(360/r.width);
          const idx=Math.round((x-180)/42)+2;
          if(idx>=0&&idx<6) arcadeDefuseClick(s,idx);
        });
      } else if(id==="knife"){
        cv.addEventListener("pointerdown",()=>arcadeKnifeFlip());
      } else if(id==="snowballs"){
        cv.addEventListener("pointerdown",ev=>{
          const s=arcade[id]; if(!s||s.mode!=="playing") return;
          const r=cv.getBoundingClientRect();
          arcadeSnowballsHit(id,(ev.clientX-r.left)*(360/r.width),(ev.clientY-r.top)*(420/r.height));
        });
      } else {
        const move=ev=>{ const s=arcade[id]; if(!s||s.mode!=="playing") return; const r=cv.getBoundingClientRect(); s.bucketX=(ev.clientX-r.left)*(360/r.width); };
        cv.addEventListener("pointermove",ev=>{ if(ev.buttons) move(ev); });
        cv.addEventListener("pointerdown",ev=>{ cv.setPointerCapture(ev.pointerId); move(ev); });
      }
    }
  });
  document.addEventListener("keydown",ev=>{
    const playing=Object.keys(ARCADE_META).find(id=>arcade[id]&&arcade[id].mode==="playing");
    if(!playing) return;
    const k=ev.key.toLowerCase(), s=arcade[playing];
    if(SHOOTER_CFG[playing]){
      if(["arrowleft","arrowright","arrowup","arrowdown"," ","shift"].includes(k)) ev.preventDefault();
      if(k==="arrowleft") s.cross.x=Math.max(0,s.cross.x-14);
      if(k==="arrowright") s.cross.x=Math.min(360,s.cross.x+14);
      if(k==="arrowup") s.cross.y=Math.max(0,s.cross.y-14);
      if(k==="arrowdown") s.cross.y=Math.min(420,s.cross.y+14);
      if((k===" "||k==="shift")&&SHOOTER_CFG[playing].focus&&s.breath>0) s.focus=true;
      if(k==="enter") arcadeShoot(playing);
    } else if(playing==="knife"){
      if(k===" "||k==="enter"){ ev.preventDefault(); arcadeKnifeFlip(); }
    } else if(playing==="snowballs"){
      if(k===" "||k==="enter"){
        ev.preventDefault();
        const t=s.targets.length?pick(s.targets):null;
        arcadeSnowballsHit(playing,t?t.x:180,t?t.y:210);
      }
    } else if(playing==="magnet"){
      if(k==="arrowleft") s.bucketX=Math.max(36,s.bucketX-20);
      if(k==="arrowright") s.bucketX=Math.min(324,s.bucketX+20);
    }
  });
  document.addEventListener("keyup",ev=>{
    const k=ev.key.toLowerCase();
    Object.keys(ARCADE_META).forEach(id=>{
      if(SHOOTER_CFG[id]&&arcade[id]&&(k===" "||k==="shift")) arcade[id].focus=false;
    });
  });
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) arcadeLeave(); });
}

/* ---- start ---- */
arcadeInject();
arcadeBind();

"use strict";

/* =======================================================================
   ✈️ ASTRAL RUN — minigra arcade (wersja 2)
   WASD / strzałki / dotyk, auto-strzał, niszczalne meteoryty, bossowie,
   perki, power-upy i trwały hangar. Własne kształty canvas, zero assetów.
   ======================================================================= */
const F_W = 360, F_H = 520;
const FLIGHT_PERKS = [
  {id:"rapid",      icon:"⚡", name:"Szybkie strzały", desc:"+30% częstszy ogień"},
  {id:"spread",     icon:"🌐", name:"Rozrzut", desc:"+1 pocisk w bok"},
  {id:"shield",     icon:"🛡️", name:"Tarcza", desc:"+1 punkt tarczy"},
  {id:"magnet",     icon:"🧲", name:"Magnes", desc:"Monety same lecą do Ciebie"},
  {id:"pierce",     icon:"🎯", name:"Przebicie", desc:"Pocisk przebija +1 wroga"},
  {id:"heal",       icon:"❤️", name:"Naprawa", desc:"+1 HP"},
  {id:"slow",       icon:"🐌", name:"Spowolnienie", desc:"Wrogowie o 15% wolniejsi"},
  {id:"nova",       icon:"💥", name:"Nova", desc:"Zniszczenia ranią sąsiadów"},
  {id:"thruster",   icon:"🏎️", name:"Silnik", desc:"+12% prędkość ruchu"},
  {id:"lucky",      icon:"🍀", name:"Szczęście", desc:"+15% szans na drop"},
  {id:"overcharge", icon:"🔋", name:"Overcharge", desc:"+1 obrażenia pocisku"}
];
const FLIGHT_UPGRADES = [
  {id:"hull",   icon:"❤️", name:"Kadłub", desc:"+1 HP na start", max:5, base:60000},
  {id:"engine", icon:"🚀", name:"Silnik", desc:"+8% prędkość", max:5, base:90000},
  {id:"power",  icon:"⚡", name:"Działko", desc:"+1 dmg pocisku", max:5, base:140000},
  {id:"fire",   icon:"🔥", name:"Szybkość", desc:"+8% szybkość strzału", max:5, base:120000}
];
/* Rzadkie samoloty — dropią się z samolotów wroga. */
const FLIGHT_PLANES = [
  {id:"starter",  icon:"✈️", name:"Astral One",     desc:"Standardowy samolot",           color:"#ffd166", rarity:"common",   fire:1,    dmg:1, hp:0, speed:1,    spread:0, chance:0},
  {id:"swift",    icon:"⚡", name:"Szybki Jastrząb", desc:"+25% szybkość strzału",        color:"#38bdf8", rarity:"rare",     fire:1.25, dmg:1, hp:0, speed:1.05, spread:0, chance:0.045},
  {id:"heavy",    icon:"🛡️", name:"Ciężki Orzeł",   desc:"+1 dmg pocisku, +1 HP",          color:"#f59e0b", rarity:"rare",     fire:0.92, dmg:2, hp:1, speed:0.95, spread:0, chance:0.04},
  {id:"twin",     icon:"🌐", name:"Bliźniak",       desc:"+1 pocisk, +10% ogień",          color:"#a855f7", rarity:"epic",     fire:1.1,  dmg:1, hp:0, speed:1,    spread:1, chance:0.022},
  {id:"phantom",  icon:"👻", name:"Widmowy",        desc:"+35% ogień, +1 dmg",             color:"#f472b6", rarity:"legendary",fire:1.35, dmg:2, hp:0, speed:1.1,  spread:0, chance:0.012}
];
let flight = null;
let flightBound = false;
const flightKeys = {};
let flightPointer = null;
let FLIGHT_BG = null;
const FLIGHT_HUD = {};
function flightEl(sel){
  if(!FLIGHT_HUD[sel] || !FLIGHT_HUD[sel].isConnected) FLIGHT_HUD[sel]=$(sel);
  return FLIGHT_HUD[sel];
}

function flightLow(){ return !!(state.perfMode || state.reduceMotion || state.fast); }
function flightCanvas(){ return $("#flightCanvas"); }
function flightCtx(){ const c = flightCanvas(); return c ? c.getContext("2d") : null; }
function flightPerkLevel(id){ return flight ? flight.perks.filter(p=>p===id).length : 0; }
function flightUpLevel(id){ return Math.max(0, Math.min(5, numFrom(state.flightUp && state.flightUp[id]))); }
function flightUpCost(u){ return Math.round(u.base * (1 + flightUpLevel(u.id)*0.85)); }
function flightNow(){ return Date.now(); }
function flightPlaneDef(){
  const id = state.flightPlane || "starter";
  return FLIGHT_PLANES.find(p=>p.id===id) || FLIGHT_PLANES[0];
}
function flightPlaneUnlocked(id){
  return Array.isArray(state.flightPlanes) && state.flightPlanes.indexOf(id)>=0;
}
function flightRollPlane(){
  const locked = FLIGHT_PLANES.filter(p=>p.chance>0 && !flightPlaneUnlocked(p.id));
  if(!locked.length) return null;
  const total = locked.reduce((a,p)=>a+p.chance,0);
  let r = Math.random()*total;
  for(const p of locked){ r-=p.chance; if(r<=0) return p; }
  return locked[locked.length-1];
}

function flightNew(){
  const up = state.flightUp || {}, plane = flightPlaneDef();
  const hp = Math.min(9, 3 + numFrom(up.hull) + numFrom(plane.hp));
  return {
    mode:"idle", wave:1, waveTime:0, waveDur:flightLow()?13000:16000,
    score:0, combo:1, comboTimer:0, kills:0, bosses:0, nearMiss:0,
    hp, maxHp:hp,
    shield:0, invuln:0, fireCd:0, spawnCd:0, rapidUntil:0,
    focus:false, perks:[], bullets:[], enemies:[], ebullets:[], fx:[], pickups:[], banners:[],
    shake:0, flash:0, boss:null, last:0, raf:0,
    player:{x:F_W/2,y:F_H-54,spin:0}, target:null
  };
}

/* ---- rejestracja misji i osiągnięć ---- */
(function registerFlightContent(){
  if(typeof MISSION_KINDS !== "undefined" && !MISSION_KINDS.flightkill){
    MISSION_KINDS.flightkill = {g:"easy", icon:"✈️", min:12, max:28, mult:1.2, on:"flight_kill",
      txt:n=>`Zniszcz <b>${n}</b> ${plural(n,"wróg","wrogowie","wrogów")} w Astral Run`};
    MISSION_KINDS.flightboss = {g:"hard", vhard:true, icon:"👾", min:1, max:1, mult:3.2, on:"flight_boss",
      txt:()=>`Pokonaj <b>bossa</b> w Astral Run 👾`};
    MISSION_KINDS.flightscore = {g:"week", icon:"🏅", min:1, max:1, mult:2.6, on:"flight_score",
      filter:(m,d)=>(d&&d.score||0)>=8000,
      txt:()=>`Uzyskaj <b>8000 pkt</b> w jednym locie Astral Run`};
  }
  if(typeof ACHIEVEMENTS !== "undefined" && !ACHIEVEMENTS.some(a=>a.id==="flight_first")){
    ACHIEVEMENTS.push(
      {id:"flight_first", icon:"✈️", name:"Pierwszy lot", desc:"Rozegraj jedną rundę Astral Run.", target:1,
       prog:()=>numFrom(state.stats.flightRuns), done:()=>numFrom(state.stats.flightRuns)>=1, reward:{coins:25000}},
      {id:"flight_ace", icon:"🎯", name:"Astral As", desc:"Zniszcz 150 wrogów w Astral Run.", target:150,
       prog:()=>numFrom(state.stats.flightKills), done:()=>numFrom(state.stats.flightKills)>=150, reward:{coins:500000}},
      {id:"flight_boss", icon:"👾", name:"Niebo oczyszczone", desc:"Pokonaj 3 bossów w Astral Run.", target:3,
       prog:()=>numFrom(state.stats.flightBosses), done:()=>numFrom(state.stats.flightBosses)>=3, reward:{coins:1500000}},
      {id:"flight_meteor", icon:"☄️", name:"Kamienista droga", desc:"Rozbij 50 meteorytów w Astral Run.", target:50,
       prog:()=>numFrom(state.stats.flightMeteors||0), done:()=>numFrom(state.stats.flightMeteors||0)>=50, reward:{coins:750000}}
    );
  }
})();

/* ---- UI ---- */
function renderFlight(){
  if(!flight) flight = flightNew();
  const best=$("#flightBest"),runs=$("#flightRuns"),kills=$("#flightKills");
  if(best) best.textContent=fmtShort(numFrom(state.stats.flightBest));
  if(runs) runs.textContent=fmt(numFrom(state.stats.flightRuns));
  if(kills) kills.textContent=fmt(numFrom(state.stats.flightKills));
  updateFlightHUD();
  renderFlightHangar();
  const ctx=flightCtx(); if(ctx) drawFlight(ctx);
  if(flight.mode==="idle") showFlightOverlay("Gotowy do lotu?", "WASD / strzałki albo palec. Meteoryty możesz rozbijać — większe pękają na odłamki.", "🚀 Rozpocznij lot");
}
function updateFlightHUD(){
  if(!flight) return;
  const hp=flightEl("#flightHp");
  if(hp){ const v=("♥".repeat(Math.max(0,flight.hp)) + "🛡".repeat(Math.max(0,flight.shield))) || "—"; if(hp.textContent!==v) hp.textContent=v; }
  const wave=flightEl("#flightWave"); if(wave){ const v=String(flight.wave); if(wave.textContent!==v) wave.textContent=v; }
  const score=flightEl("#flightScore"); if(score){ const v=fmtShort(flight.score); if(score.textContent!==v) score.textContent=v; }
  const combo=flightEl("#flightCombo"); if(combo){ const v="×"+flight.combo; if(combo.textContent!==v) combo.textContent=v; }
  const bar=flightEl("#flightComboBar");
  if(bar){ const v=(flight.comboTimer>0 ? Math.min(100,100*flight.comboTimer/3.2) : 0)+"%"; if(bar.style.width!==v) bar.style.width=v; }
  const focus=flightEl("#flightFocusBtn");
  if(focus){
    const rapid=flight.rapidUntil>flightNow();
    focus.classList.toggle("on",!!flight.focus); focus.classList.toggle("rapid",rapid);
    const v=rapid?"⚡ Rapid":"🎯 Focus"; if(focus.textContent!==v) focus.textContent=v;
  }
  const pause=flightEl("#flightPauseBtn");
  if(pause){
    const dis=flight.mode==="idle"||flight.mode==="over"; if(pause.disabled!==dis) pause.disabled=dis;
    const v=flight.mode==="paused"?"▶ Wznów":"⏸ Pauza"; if(pause.textContent!==v) pause.textContent=v;
  }
}
function renderFlightHangar(){
  const planes=$("#flightPlaneGrid");
  if(planes){
    planes.innerHTML=FLIGHT_PLANES.map(p=>{
      const unlocked=flightPlaneUnlocked(p.id), active=state.flightPlane===p.id;
      const stats=`⚡×${p.fire} · DMG ${p.dmg}${p.spread?" · +1 strzał":""}${p.hp?" · +HP":""}`;
      return `<button class="fp-plane${active?" active":""}${unlocked?"":" locked"}" data-flight-plane="${p.id}" ${unlocked?"":"disabled"} style="--pc:${p.color}">
        <span class="fpp-ico">${unlocked?p.icon:"🔒"}</span>
        <span class="fpp-main"><b>${unlocked?p.name:"???"}</b><small>${unlocked?p.desc:"Rzadki drop z samolotu"}</small><em>${stats}</em></span>
        <span class="fpp-rarity">${p.rarity}</span>
      </button>`;
    }).join("");
  }
  const wrap=$("#flightHangar"); if(!wrap) return;
  wrap.innerHTML=FLIGHT_UPGRADES.map(u=>{
    const lv=flightUpLevel(u.id), maxed=lv>=u.max, cost=flightUpCost(u);
    const can=!maxed && state.coins>=cost;
    return `<button class="fu-card${maxed?" maxed":""}" data-flight-up="${u.id}" ${can?"":"disabled"}>
      <span class="fu-ico">${u.icon}</span>
      <span class="fu-main"><b>${u.name}</b><small>${u.desc}</small>
        <span class="fu-pips">${"●".repeat(lv)}${"○".repeat(u.max-lv)}</span></span>
      <span class="fu-cost">${maxed?"MAX":"🪙 "+fmtShort(cost)}</span>
    </button>`;
  }).join("");
}
function showFlightOverlay(title,text,btn){
  const ov=$("#flightOverlay"); if(!ov) return;
  const t=$("#flightOverlayTitle"),p=$("#flightOverlayText"),b=$("#flightStartBtn");
  if(t) t.textContent=title;
  if(p) p.textContent=text;
  if(b){ b.textContent=btn; b.style.display=""; }
  ov.hidden=false; ov.classList.add("show");
}
function hideFlightOverlay(){
  const ov=$("#flightOverlay"); if(!ov) return;
  ov.classList.remove("show"); ov.hidden=true;
}
function flightResultHTML(coins,exp){
  const best=numFrom(state.stats.flightBest);
  return `<div class="flight-result-card">
    <span class="fr-ico">${flight.score>=12000?"🏆":flight.score>=6000?"🥈":"🥉"}</span>
    <div><b>Lot zakończony · ${fmt(flight.score)} pkt</b>
    <span>Fala ${flight.wave} · zabicia ${flight.kills} · meteoryty ${flight.meteors||0} · bossy ${flight.bosses} · rekord ${fmtShort(best)}</span></div>
    <div class="fr-rew"><b>+🪙 ${fmt(coins)}</b><small>+${fmt(exp)} EXP</small></div>
  </div>`;
}

/* ---- sterowanie ---- */
function flightLeaveTab(){ if(flight && flight.mode==="playing") flightPause(true); }
function flightPause(force){
  if(!flight) return;
  if(flight.mode==="playing" || force===true){
    flight.mode="paused";
    showFlightOverlay("Lot wstrzymany","Kliknij, aby wrócić do gry.","▶ Wznów lot");
    updateFlightHUD();
  } else if(flight.mode==="paused"){
    flight.mode="playing"; hideFlightOverlay(); flight.last=performance.now(); updateFlightHUD();
  }
}
function flightStart(){
  flight=flightNew();
  flight.mode="playing"; flight.last=performance.now();
  hideFlightOverlay();
  const res=$("#flightResult"); if(res) res.innerHTML="";
  updateFlightHUD();
  if(!flight.raf) flight.raf=requestAnimationFrame(flightLoop);
  if(typeof sfxWhoosh==="function") sfxWhoosh();
}
function flightBind(){
  if(flightBound) return;
  flightBound=true;
  document.addEventListener("keydown",e=>{
    if(!flight || flight.mode!=="playing") return;
    const k=e.key.toLowerCase();
    if(["arrowup","arrowdown","arrowleft","arrowright"," ","w","a","s","d","shift"].includes(k)) e.preventDefault();
    flightKeys[k]=true;
    if(k==="shift"||k===" ") flight.focus=true;
  });
  document.addEventListener("keyup",e=>{
    if(!flight) return;
    const k=e.key.toLowerCase(); flightKeys[k]=false;
    if((k==="shift"||k===" ") && !flightKeys.shift && !flightKeys[" "]) flight.focus=false;
  });
  const cv=flightCanvas();
  if(cv){
    const pos=e=>{ const r=cv.getBoundingClientRect(); flightPointer={x:(e.clientX-r.left)*(F_W/r.width),y:(e.clientY-r.top)*(F_H/r.height)}; };
    cv.addEventListener("pointerdown",e=>{ if(flight&&flight.mode==="playing"){ cv.setPointerCapture(e.pointerId); pos(e); } });
    cv.addEventListener("pointermove",e=>{ if(flight&&flight.mode==="playing"&&e.buttons) pos(e); });
    cv.addEventListener("pointerup",()=>{ flightPointer=null; });
    cv.addEventListener("pointercancel",()=>{ flightPointer=null; });
  }
  $("#flightStartBtn")?.addEventListener("click",()=>{
    if(!flight||flight.mode==="idle"||flight.mode==="over") flightStart();
    else if(flight.mode==="paused") flightPause();
  });
  $("#flightPauseBtn")?.addEventListener("click",()=>flightPause());
  $("#flightFocusBtn")?.addEventListener("click",()=>{ if(flight) flight.focus=!flight.focus; updateFlightHUD(); });
  $("#flightPerks")?.addEventListener("click",e=>{
    const b=e.target.closest("[data-flight-perk]");
    if(!b||!flight||flight.mode!=="perks") return;
    flight.perks.push(b.dataset.flightPerk);
    if(b.dataset.flightPerk==="shield") flight.shield++;
    if(b.dataset.flightPerk==="heal") flight.hp=Math.min(flight.maxHp,flight.hp+1);
    flight.wave++; flight.waveTime=0; flight.spawnCd=0; flight.boss=null;
    flight.mode="playing"; flight.last=performance.now();
    if(flight.raf) cancelAnimationFrame(flight.raf);
    flight.raf=requestAnimationFrame(flightLoop);
    hideFlightOverlay();
    const pe=$("#flightPerks"); if(pe){ pe.hidden=true; pe.innerHTML=""; }
    if(typeof sfxCoin==="function") sfxCoin();
    updateFlightHUD();
  });
  $(".flight-hangar")?.addEventListener("click",e=>{
    const pb=e.target.closest("[data-flight-plane]");
    if(pb){
      if(pb.disabled) return;
      const id=pb.dataset.flightPlane;
      if(!flightPlaneUnlocked(id)) return;
      state.flightPlane=id; markDirty(); save(); renderFlightHangar();
      const def=FLIGHT_PLANES.find(p=>p.id===id);
      toast("✈️ Samolot ustawiony: <b>"+(def?def.name:id)+"</b>","good");
      return;
    }
    const b=e.target.closest("[data-flight-up]"); if(!b||b.disabled) return;
    const u=FLIGHT_UPGRADES.find(x=>x.id===b.dataset.flightUp); if(!u) return;
    const lv=flightUpLevel(u.id), cost=flightUpCost(u);
    if(lv>=u.max || state.coins<cost){ sfxErr(); return; }
    state.coins-=cost;
    state.flightUp=state.flightUp||{hull:0,engine:0,power:0};
    state.flightUp[u.id]=lv+1;
    markDirty(); save(); renderBalance(); renderFlightHangar();
    toast("🔧 <b>"+u.name+"</b> ulepszony do poziomu "+(lv+1)+"!", "good");
  });
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&flight&&flight.mode==="playing") flightPause(true); });
}

/* ---- logika ---- */
function flightSpawnWave(){
  const wave=flight.wave, low=flightLow();
  if(wave%3===0){
    const hp=140+wave*65;
    flight.boss={type:"boss",x:F_W/2,y:70,vx:60+wave*2,vy:0,r:34,hp,maxHp:hp,
      shootCd:1.1,phase:0,color:"#ff4fd8",hit:0,spin:0};
    flight.enemies.push(flight.boss);
    for(let i=0;i<(low?1:3);i++) flight.enemies.push(flightEnemy(i%2?"comet":"meteor",30+Math.random()*(F_W-60),-40-Math.random()*100,wave));
  } else {
    const n=(low?6:10)+Math.min(12,wave*2);
    for(let i=0;i<n;i++){
      const r=Math.random();
      const type = r<0.45 ? "comet" : r<0.72 ? "meteor" : "plane";
      flight.enemies.push(flightEnemy(type,20+Math.random()*(F_W-40),-30-Math.random()*(F_H*0.9),wave));
    }
  }
}
function flightEnemy(type,x,y,wave){
  const base=(type==="plane"?110:type==="shard"?135:type==="meteor"?72:88)+Math.min(140,wave*9);
  const e={type,x,y,vx:(Math.random()-0.5)*(type==="meteor"?42:70),vy:base,
    r:type==="meteor"?20:type==="shard"?8:type==="plane"?15:11,
    hp:type==="meteor"?4+Math.floor(wave/2):type==="plane"?3+Math.floor(wave/2):1,
    color:type==="meteor"?"#a8b4c8":type==="shard"?"#dbe4f0":type==="plane"?"#ef4444":"#38bdf8",
    shootCd:1.2+Math.random()*2,spin:Math.random()*Math.PI*2,spinV:(Math.random()-0.5)*2.4,near:false,split:false,hit:0};
  return e;
}
function flightFire(){
  const plane=flightPlaneDef();
  const lv=flightPerkLevel("rapid"), rapid=flight.rapidUntil>flightNow();
  const rate=(1+flightUpLevel("fire")*0.08)*plane.fire;
  const cd=Math.max(0.07, (0.19 - lv*0.035 - (rapid?0.06:0))/rate);
  if(flight.fireCd>0) return;
  flight.fireCd=cd;
  const spread=flightPerkLevel("spread")+numFrom(plane.spread), pierce=flightPerkLevel("pierce");
  const dmg=1+flightUpLevel("power")+flightPerkLevel("overcharge")+numFrom(plane.dmg)-1;
  const shots=1+spread;
  for(let i=0;i<shots;i++){
    const off=(i-(shots-1)/2)*12;
    flight.bullets.push({x:flight.player.x+off,y:flight.player.y-14,vy:-450,dmg,pierce,trail:true});
  }
  if(typeof beep==="function"&&!flightLow()) beep(880,0.028,"square",0.007);
}
function flightBurst(x,y,color,n,size){
  if(flightLow()) return;
  for(let i=0;i<(n||8);i++){
    const a=Math.random()*Math.PI*2, s=60+Math.random()*180;
    flight.fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:0.4+Math.random()*0.5,color,size:size||2+Math.random()*2});
  }
}
function flightBanner(text,x,y,color){
  flight.banners.push({text,x,y,life:0.85,color:color||"#fff3c4"});
}
function flightKill(e){
  if(e.dead) return; e.dead=true;
  flight.kills++;
  const val=e.type==="boss"?600:e.type==="meteor"?55:e.type==="plane"?35:e.type==="shard"?8:12;
  flight.score+=val*flight.combo;
  flightBanner("+"+(val*flight.combo),e.x,e.y-12,e.type==="boss"?"#ffb3f0":"#fff3c4");
  flightBurst(e.x,e.y,e.color,e.type==="boss"?36:e.type==="meteor"?20:10,e.type==="boss"?4:3);
  if(e.type==="meteor"){ flight.meteors=(flight.meteors||0)+1; flight.shake=Math.max(flight.shake,0.18); }
  if(e.type==="boss"){ flight.shake=0.55; flight.flash=0.35; }
  const lucky=flightPerkLevel("lucky")*0.15;
  if(Math.random()<0.1+lucky || e.type==="boss" || e.type==="meteor"){
    const r=Math.random();
    flight.pickups.push({x:e.x,y:e.y,type:r<0.28?"shield":r<0.45?"rapid":r<0.58?"bomb":"coin",vy:100});
  }
  /* Rzadki samolot wypada tylko z samolotów wroga. */
  if(e.type==="plane"){
    const plane=flightRollPlane();
    if(plane && Math.random()<0.22+flightPerkLevel("lucky")*0.1)
      flight.pickups.push({x:e.x,y:e.y,type:"plane",planeId:plane.id,vy:80});
  }
  /* meteoryt pęka na dwa odłamki */
  if(e.type==="meteor" && !e.split){
    for(let i=-1;i<=1;i+=2){
      const sh=flightEnemy("shard",e.x+i*10,e.y+4,flight.wave);
      sh.vx=i*(70+Math.random()*40); sh.vy=e.vy*0.75+40; sh.split=true;
      flight.enemies.push(sh);
    }
  }
  /* Nova — mniejsze wybuchy ranią sąsiadów */
  if(flightPerkLevel("nova") && e.type!=="shard"){
    for(const o of flight.enemies){
      if(o!==e && !o.dead && o.hp>0 && Math.hypot(o.x-e.x,o.y-e.y)<76){
        o.hp-=1; flightBurst(o.x,o.y,"#ffd166",4,2);
        if(o.hp<=0){ o.hp=0; flightKill(o); }
      }
    }
  }
  if(e.type==="boss"){
    flight.bosses++; flight.boss=null;
    if(typeof sfxWin==="function") sfxWin("special");
    if(typeof confetti==="function"&&!flightLow()) confetti(["#ff4fd8","#ffd700","#ffffff"]);
    missionTrack("flight_boss",1);
    if(typeof journalAdd==="function") journalAdd("boss","👾","Pokonano bossa w locie","Fala "+flight.wave,"🪙 "+fmtShort(flight.score));
    if(typeof funComment==="function") funComment("boss","Astral Run");
  } else if(typeof sfxTick==="function") sfxTick();
}
function flightEnd(){
  if(!flight||flight.mode==="over") return;
  flight.mode="over";
  cancelAnimationFrame(flight.raf); flight.raf=0;
  const coins=Math.round(flight.score*1.8+flight.wave*600+flight.bosses*3000+(flight.meteors||0)*40);
  const exp=Math.max(25,Math.round(flight.score/4+flight.wave*20));
  state.coins+=coins;
  state.stats.earned=numFrom(state.stats.earned)+coins;
  state.stats.flightRuns=numFrom(state.stats.flightRuns)+1;
  state.stats.flightKills=numFrom(state.stats.flightKills)+flight.kills;
  state.stats.flightBosses=numFrom(state.stats.flightBosses)+flight.bosses;
  state.stats.flightMeteors=numFrom(state.stats.flightMeteors)+(flight.meteors||0);
  const newFlightBest=flight.score>numFrom(state.stats.flightBest);
  state.stats.flightBest=Math.max(numFrom(state.stats.flightBest),flight.score);
  if(newFlightBest && typeof journalAdd==="function") journalAdd("flight","✈️","Nowy rekord lotu","Fala "+flight.wave+" · "+flight.kills+" zestrzeleń",fmt(flight.score)+" pkt");
  state.stats.flightCoins=numFrom(state.stats.flightCoins)+coins;
  if(typeof coinFlyToBalance==="function") coinFlyToBalance(coins,$("#flightResult"));
  if(typeof addExp==="function") addExp(exp,"flight");
  missionTrack("flight_kill",flight.kills);
  missionTrack("flight_score",1,{score:flight.score});
  if(typeof casinoLeagueAdd==="function") casinoLeagueAdd("flight",coins);
  if(typeof checkAchievements==="function") checkAchievements();
  markDirty(); save();
  const res=$("#flightResult"); if(res) res.innerHTML=flightResultHTML(coins,exp);
  showFlightOverlay("Koniec lotu","Meteory są niszczalne — spróbuj przetrwać dłużej i rozbić więcej!","🔁 Poleć ponownie");
  updateFlightHUD(); renderFlightMetaOnly(); renderFlightHangar();
  if(typeof sfxErr==="function") sfxErr();
}
function renderFlightMetaOnly(){
  const best=$("#flightBest"),runs=$("#flightRuns"),kills=$("#flightKills");
  if(best) best.textContent=fmtShort(numFrom(state.stats.flightBest));
  if(runs) runs.textContent=fmt(numFrom(state.stats.flightRuns));
  if(kills) kills.textContent=fmt(numFrom(state.stats.flightKills));
}
function flightOfferPerks(){
  flight.mode="perks";
  if(flight.raf) cancelAnimationFrame(flight.raf);
  flight.raf=0;
  if(typeof sfxWin==="function") sfxWin("covert");
  const pool=FLIGHT_PERKS.slice(), picks=[];
  for(let i=0;i<3&&pool.length;i++) picks.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  const pe=$("#flightPerks");
  if(pe){
    pe.hidden=false;
    pe.innerHTML=`<div class="fp-head">WYBIERZ ULEPSZENIE · FALA ${flight.wave} UKOŃCZONA</div><div class="fp-grid">`+
      picks.map(p=>`<button class="fp-card" data-flight-perk="${p.id}"><span>${p.icon}</span><b>${p.name}</b><small>${p.desc}</small></button>`).join("")+`</div>`;
  }
  showFlightOverlay("Fala ukończona!","Wybierz jedno ulepszenie na resztę lotu.","Wybierz kartę poniżej");
  const b=$("#flightStartBtn"); if(b) b.style.display="none";
  updateFlightHUD();
}
function flightLoop(now){
  if(!flight||flight.mode!=="playing"){ flight.raf=0; return; }
  const dt=Math.min(50,now-(flight.last||now))/1000;
  flight.last=now;
  flightStep(dt);
  const ctx=flightCtx(); if(ctx) drawFlight(ctx);
  updateFlightHUD();
  if(flight.mode==="playing") flight.raf=requestAnimationFrame(flightLoop);
  else flight.raf=0;
}
function flightStep(dt){
  if(flight.comboTimer>0){ flight.comboTimer-=dt; if(flight.comboTimer<=0) flight.combo=1; }
  if(flight.invuln>0) flight.invuln-=dt;
  if(flight.fireCd>0) flight.fireCd-=dt;
  if(flight.shake>0) flight.shake=Math.max(0,flight.shake-dt);
  if(flight.flash>0) flight.flash=Math.max(0,flight.flash-dt);
  for(let i=flight.banners.length-1;i>=0;i--){ flight.banners[i].life-=dt; flight.banners[i].y-=28*dt; if(flight.banners[i].life<=0) flight.banners.splice(i,1); }
  const slow=1-flightPerkLevel("slow")*0.15;
  const speed=(flight.focus?155:330)*(1+flightUpLevel("engine")*0.08+flightPerkLevel("thruster")*0.12)*flightPlaneDef().speed*dt;
  let dx=0,dy=0;
  if(flightKeys.arrowleft||flightKeys.a) dx--;
  if(flightKeys.arrowright||flightKeys.d) dx++;
  if(flightKeys.arrowup||flightKeys.w) dy--;
  if(flightKeys.arrowdown||flightKeys.s) dy++;
  if(dx||dy){ const l=Math.hypot(dx,dy)||1; flight.player.x+=dx/l*speed; flight.player.y+=dy/l*speed; }
  if(flightPointer){
    const px=flightPointer.x-flight.player.x,py=flightPointer.y-flight.player.y,d=Math.hypot(px,py);
    if(d>2){ const s=Math.min(d,speed); flight.player.x+=px/d*s; flight.player.y+=py/d*s; }
  }
  flight.player.x=Math.max(16,Math.min(F_W-16,flight.player.x));
  flight.player.y=Math.max(F_H*0.45,Math.min(F_H-24,flight.player.y));
  flightFire();
  flight.waveTime+=dt*1000;
  flight.spawnCd-=dt;
  if(flight.waveTime<flight.waveDur&&flight.spawnCd<=0){
    flight.spawnCd=Math.max(0.32,1.0-flight.wave*0.045);
    if(flight.wave%3===0&&!flight.boss) flightSpawnWave();
    else if(flight.enemies.length<(flightLow()?14:26)){
      const r=Math.random(), type=r<0.45?"comet":r<0.72?"meteor":"plane";
      flight.enemies.push(flightEnemy(type,20+Math.random()*(F_W-40),-30,flight.wave));
    }
  }
  if(flight.waveTime>=flight.waveDur&&flight.enemies.length===0&&!flight.boss){ flightOfferPerks(); return; }

  for(let i=flight.bullets.length-1;i>=0;i--){
    const b=flight.bullets[i]; b.y+=b.vy*dt;
    if(b.y<-20){ flight.bullets.splice(i,1); continue; }
    for(const e of flight.enemies){
      if(e.dead) continue;
      if(Math.abs(b.x-e.x)<e.r&&Math.abs(b.y-e.y)<e.r){
        e.hp-=b.dmg; e.hit=0.12;
        if(b.pierce>0) b.pierce--; else flight.bullets.splice(i,1);
        if(e.hp<=0){ e.hp=0; flightKill(e); }
        break;
      }
    }
  }
  for(let i=flight.enemies.length-1;i>=0;i--){
    const e=flight.enemies[i];
    if(e.dead){ flight.enemies.splice(i,1); continue; }
    e.x+=e.vx*dt*slow; e.y+=e.vy*dt*slow;
    if(e.spinV) e.spin+=e.spinV*dt;
    if(e.x<e.r||e.x>F_W-e.r) e.vx*=-1;
    const d=Math.hypot(e.x-flight.player.x,e.y-flight.player.y);
    if(!e.near && d<e.r+38 && d>e.r+11 && e.y>F_H*0.35){
      e.near=true; flight.nearMiss++; flight.combo=Math.min(9,flight.combo+1); flight.comboTimer=3.2;
      flightBanner("NEAR MISS",e.x,e.y-8,"#a7f3d0"); flight.score+=18*flight.combo;
    }
    if(e.shootCd!==undefined){
      e.shootCd-=dt;
      if(e.shootCd<=0&&e.y>20&&e.y<F_H*0.72){
        if(e.type==="boss"){
          const enrage=e.hp<e.maxHp*0.35;
          const cd=enrage?0.58:e.phase===2?0.68:0.95;
          e.shootCd=cd;
          if(e.phase===0){
            for(let k=-2;k<=2;k++) flight.ebullets.push({x:e.x,y:e.y+18,vx:k*90,vy:180,r:5,color:"#ff7ab6"});
          } else if(e.phase===1){
            for(let k=0;k<8;k++){ const a=Math.PI*2*k/8; flight.ebullets.push({x:e.x,y:e.y,vx:Math.cos(a)*150,vy:Math.sin(a)*150,r:4,color:"#ffd166"}); }
          } else {
            const dx=flight.player.x-e.x, dy=flight.player.y-e.y, l=Math.hypot(dx,dy)||1;
            for(let k=-1;k<=1;k++) flight.ebullets.push({x:e.x,y:e.y+16,vx:dx/l*150+k*45,vy:dy/l*150,r:5,color:"#ff4fd8"});
          }
          e.phase=(e.phase+1)%3;
        } else if(e.type==="plane"){
          e.shootCd=2.3;
          flight.ebullets.push({x:e.x,y:e.y+12,vx:0,vy:220,r:4,color:"#ff7a7a"});
        }
      }
    }
    if(d<e.r+11 && flight.invuln<=0){
      flightHit();
      if(e.type!=="boss"){ e.dead=true; flight.enemies.splice(i,1); }
      continue;
    }
    if(e.y>F_H+50){ if(e.type==="boss") flight.boss=null; flight.enemies.splice(i,1); }
  }
  for(let i=flight.ebullets.length-1;i>=0;i--){
    const b=flight.ebullets[i]; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.y>F_H+20||b.y<-30||b.x<-30||b.x>F_W+30){ flight.ebullets.splice(i,1); continue; }
    if(Math.hypot(b.x-flight.player.x,b.y-flight.player.y)<12&&flight.invuln<=0){ flightHit(); flight.ebullets.splice(i,1); }
  }
  const magnet=flightPerkLevel("magnet");
  for(let i=flight.pickups.length-1;i>=0;i--){
    const p=flight.pickups[i]; p.y+=p.vy*dt;
    if(magnet){ const dx=flight.player.x-p.x,dy=flight.player.y-p.y,d=Math.hypot(dx,dy)||1; if(d<190){ p.x+=dx/d*230*dt; p.y+=dy/d*230*dt; } }
    if(Math.hypot(p.x-flight.player.x,p.y-flight.player.y)<18){
      if(p.type==="shield") flight.shield++;
      else if(p.type==="plane"){
        const def=FLIGHT_PLANES.find(x=>x.id===p.planeId);
        if(def && !flightPlaneUnlocked(def.id)){
          state.flightPlanes=state.flightPlanes||["starter"];
          state.flightPlanes.push(def.id);
          markDirty(); save(); renderFlightHangar();
          flightBanner("NOWY SAMOLOT!",p.x,p.y-10,def.color);
          flight.flash=0.3;
          if(typeof confetti==="function"&&!flightLow()) confetti([def.color,"#ffffff","#ffd166"]);
          toast("✈️ <b>Nowy samolot odblokowany!</b> "+esc(def.name)+" — wybierz go w hangarze.","good");
        } else flight.score+=60*flight.combo;
      }
      else if(p.type==="rapid"){ flight.rapidUntil=flightNow()+7000; flightBanner("RAPID!",p.x,p.y,"#ffd166"); }
      else if(p.type==="bomb"){
        flight.ebullets.length=0;
        for(const e of flight.enemies){ if(!e.dead && e.type!=="boss"){ e.hp-=3; if(e.hp<=0){ e.hp=0; flightKill(e); } } }
        flight.flash=0.25; flightBanner("NUKE!",p.x,p.y,"#ff7ab6");
      } else flight.score+=30*flight.combo;
      flightBurst(p.x,p.y,"#ffd166",6,2);
      flight.pickups.splice(i,1); continue;
    }
    if(p.y>F_H+20) flight.pickups.splice(i,1);
  }
  for(let i=flight.fx.length-1;i>=0;i--){
    const f=flight.fx[i]; f.x+=f.vx*dt; f.y+=f.vy*dt; f.life-=dt;
    if(f.life<=0) flight.fx.splice(i,1);
  }
  if(flight.hp<=0) flightEnd();
}
function flightHit(){
  if(flight.invuln>0) return;
  if(flight.shield>0){ flight.shield--; flight.invuln=0.9; flightBurst(flight.player.x,flight.player.y,"#38bdf8",12,3); if(typeof sfxCoin==="function") sfxCoin(); return; }
  flight.hp--; flight.invuln=1.15; flight.combo=1; flight.shake=0.4; flight.flash=0.3;
  flightBurst(flight.player.x,flight.player.y,"#ef4444",18,4);
  if(typeof sfxErr==="function") sfxErr();
}

/* ---- rysowanie ---- */
function flightBg(){
  if(FLIGHT_BG) return FLIGHT_BG;
  const c=document.createElement("canvas"); c.width=F_W+24; c.height=F_H+24;
  const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,c.height);
  g.addColorStop(0,"#0c1b38"); g.addColorStop(0.5,"#071226"); g.addColorStop(1,"#160c24");
  x.fillStyle=g; x.fillRect(0,0,c.width,c.height);
  const neb=x.createRadialGradient(F_W*0.8,F_H*0.22,10,F_W*0.8,F_H*0.22,220);
  neb.addColorStop(0,"rgba(168,85,247,.16)"); neb.addColorStop(1,"rgba(168,85,247,0)");
  x.fillStyle=neb; x.fillRect(0,0,F_W,F_H);
  x.strokeStyle="rgba(126,155,220,.09)"; x.lineWidth=1;
  for(let px=0;px<=F_W;px+=36){ x.beginPath(); x.moveTo(px,0); x.lineTo(px,F_H); x.stroke(); }
  for(let py=0;py<=F_H;py+=36){ x.beginPath(); x.moveTo(0,py); x.lineTo(F_W,py); x.stroke(); }
  FLIGHT_BG=c; return c;
}
function drawFlight(ctx){
  ctx.save();
  if(flight&&flight.shake>0) ctx.translate((Math.random()-0.5)*7*flight.shake*4,(Math.random()-0.5)*7*flight.shake*4);
  ctx.drawImage(flightBg(),0,0);
  if(!flight){ ctx.restore(); return; }
  const t=flight.waveTime;
  const low=flightLow();
  const sh=(col,blur)=>{ if(!low){ ctx.shadowColor=col; ctx.shadowBlur=blur; } };
  for(let layer=0;layer<3;layer++){
    const n=layer===0?18:layer===1?12:7;
    ctx.fillStyle=layer===0?"rgba(255,255,255,.35)":layer===1?"rgba(165,243,252,.5)":"rgba(255,243,196,.6)";
    for(let i=0;i<n;i++){
      const sx=(i*(67+layer*29))%F_W;
      const sy=((i*(131+layer*41)+t*(0.04+layer*0.05))%F_H);
      ctx.fillRect(sx,sy,layer===2?2:1.2,layer===2?2:1.2);
    }
  }
  for(const p of flight.pickups){
    const ico=p.type==="shield"?"🛡":p.type==="rapid"?"⚡":p.type==="bomb"?"💥":p.type==="plane"?"✈️":"🪙";
    ctx.save(); ctx.translate(p.x,p.y); ctx.font="14px Segoe UI"; ctx.textAlign="center"; ctx.textBaseline="middle";
    sh(p.type==="shield"?"#38bdf8":"#ffd166",10); ctx.fillText(ico,0,0); ctx.restore();
  }
  ctx.save(); sh("#fff3c4",8); ctx.fillStyle="#fff3c4";
  for(const b of flight.bullets){
    ctx.globalAlpha=.35; ctx.fillRect(b.x-2,b.y-14,4,20);
    ctx.globalAlpha=1; ctx.fillRect(b.x-1.5,b.y-7,3,13);
  }
  ctx.restore();
  ctx.save(); sh("#ff7a7a",9);
  for(const b of flight.ebullets){ ctx.fillStyle=b.color||"#ff7a7a"; ctx.beginPath(); ctx.arc(b.x,b.y,b.r||4,0,Math.PI*2); ctx.fill(); }
  ctx.restore();
  for(const e of flight.enemies){
    if(e.dead) continue;
    ctx.save(); ctx.translate(e.x,e.y);
    if(e.type==="boss"){
      const col=e.hit>0?"#fff":e.color;
      sh(col,20);
      ctx.fillStyle=col; ctx.beginPath(); ctx.arc(0,0,e.r,0,Math.PI*2); ctx.fill();
      ctx.shadowBlur=0;
      ctx.save(); ctx.rotate(e.spin||0);
      ctx.strokeStyle="rgba(255,243,196,.75)"; ctx.lineWidth=3;
      ctx.beginPath(); ctx.ellipse(0,0,e.r+9,(e.r+9)*0.36,0,0,Math.PI*2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle="#0a1020"; ctx.font="900 18px Segoe UI"; ctx.textAlign="center"; ctx.fillText("👾",0,7);
      ctx.fillStyle="rgba(255,79,216,.35)"; ctx.fillRect(-e.r,-e.r-14,2*e.r,5);
      ctx.fillStyle="#fde68a"; ctx.fillRect(-e.r,-e.r-14,2*e.r*Math.max(0,e.hp/e.maxHp),5);
      ctx.fillStyle="#fff3c4"; ctx.font="900 8px Segoe UI"; ctx.fillText(e.phase===0?"FAN":e.phase===1?"RADIAL":"CEL",0,-e.r-19);
    } else if(e.type==="plane"){
      sh(e.color,10); ctx.fillStyle=e.hit>0?"#fff":e.color;
      ctx.beginPath(); ctx.moveTo(0,14); ctx.lineTo(-14,-10); ctx.lineTo(-5,-5); ctx.lineTo(0,-14); ctx.lineTo(5,-5); ctx.lineTo(14,-10); ctx.closePath(); ctx.fill();
      ctx.shadowBlur=0; ctx.fillStyle="#0a1020"; ctx.fillRect(-2,-4,4,8);
    } else if(e.type==="meteor"||e.type==="shard"){
      ctx.rotate(e.spin||0);
      sh(e.hit>0?"#fff":"rgba(148,163,184,.7)",e.type==="meteor"?12:6);
      ctx.fillStyle=e.hit>0?"#fff":e.color;
      const r=e.r, pts=e.type==="meteor"?7:5;
      ctx.beginPath();
      for(let i=0;i<pts;i++){
        const a=Math.PI*2*i/pts, rr=r*(0.78+((i*37)%23)/100);
        ctx[i?"lineTo":"moveTo"](Math.cos(a)*rr,Math.sin(a)*rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur=0;
      ctx.fillStyle="rgba(15,23,42,.45)";
      ctx.beginPath(); ctx.arc(-r*0.25,-r*0.2,Math.max(1.5,r*0.18),0,Math.PI*2); ctx.fill();
      if(e.type==="meteor"){ ctx.beginPath(); ctx.arc(r*0.28,r*0.18,Math.max(1.5,r*0.14),0,Math.PI*2); ctx.fill(); }
    } else {
      sh(e.color,12); ctx.strokeStyle=e.hit>0?"#fff":e.color; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(0,0,e.r,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-e.r,-e.r*0.4); ctx.lineTo(e.r*0.7,e.r*0.7); ctx.stroke();
    }
    ctx.restore();
  }
  if(flight.mode!=="over"){
    ctx.save(); ctx.translate(flight.player.x,flight.player.y);
    if(flight.invuln>0&&Math.floor(flight.invuln*14)%2===0) ctx.globalAlpha=.4;
    if(flight.shield>0){ ctx.strokeStyle="rgba(56,189,248,.9)"; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,20,0,Math.PI*2); ctx.stroke(); }
    const plane=flightPlaneDef();
    const wing=plane.id==="heavy"?18:plane.id==="swift"?10:14;
    sh(plane.color,16);
    ctx.fillStyle=plane.color;
    ctx.beginPath(); ctx.moveTo(0,-18); ctx.lineTo(-wing,14); ctx.lineTo(0,7); ctx.lineTo(wing,14); ctx.closePath(); ctx.fill();
    ctx.shadowBlur=0;
    ctx.fillStyle="#0a1020"; ctx.fillRect(-2,-7,4,10);
    ctx.fillStyle="#ff8a1e";
    ctx.beginPath(); ctx.moveTo(-4,13); ctx.lineTo(0,13+10+Math.random()*8); ctx.lineTo(4,13); ctx.closePath(); ctx.fill();
    if(flight.focus){ ctx.strokeStyle="#fff3c4"; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.stroke(); }
    ctx.restore();
  }
  for(const f of flight.fx){ ctx.globalAlpha=Math.max(0,f.life*1.8); ctx.fillStyle=f.color; const s=f.size||2; ctx.fillRect(f.x-s/2,f.y-s/2,s,s); }
  ctx.globalAlpha=1;
  for(const b of flight.banners){
    ctx.globalAlpha=Math.max(0,b.life);
    ctx.fillStyle=b.color; ctx.font="900 10px Segoe UI"; ctx.textAlign="center";
    sh(b.color,8); ctx.fillText(b.text,b.x,b.y); ctx.shadowBlur=0;
  }
  ctx.globalAlpha=1;
  if(flight.flash>0){
    ctx.fillStyle=`rgba(255,255,255,${Math.min(.45,flight.flash)})`;
    ctx.fillRect(-12,-12,F_W+24,F_H+24);
  }
  if(flight.mode==="paused"){ ctx.fillStyle="rgba(5,7,13,.6)"; ctx.fillRect(-12,-12,F_W+24,F_H+24); }
  ctx.restore();
}

/* ---- start ---- */
flightBind();

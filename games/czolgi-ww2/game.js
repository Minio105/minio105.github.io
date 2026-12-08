/* ==========================================================================
   FRONT 1943 v2 — gra: dwa tryby, punkty kontrolne, moduły, amunicja,
   dym, naprawy, taktyczne AI, progresja i radio.
   ========================================================================== */
"use strict";

const $ = id => document.getElementById(id);
const UI = {
  hud:$('hud'), menu:$('menu'), respawn:$('respawn'), gameover:$('gameover'), pause:$('pause'),
  blue:$('blueScore'), red:$('redScore'), timer:$('timer'), mission:$('mission'),
  vehName:$('vehName'), vehTag:$('vehTag'), hpBar:$('hpBar'), hpText:$('hpText'),
  speedText:$('speedText'), altText:$('altText'), statusText:$('statusText'),
  radar:$('radar'), killfeed:$('killfeed'), weaponName:$('weaponName'), ammoText:$('ammoText'),
  reloadBar:$('reloadBar'), reloadText:$('reloadText'), msg:$('msg'),
  hitmark:$('hitmark'), damage:$('damageVignette'), preview:$('preview'),
  grid:$('vehicleGrid'), detail:$('detailCard'), diff:$('diffButtons'),
  mode:$('modeButtons'), weather:$('weatherButtons'), profile:$('profileBox'),
  blueTickets:$('blueTickets'), redTickets:$('redTickets'), zoneList:$('zoneList'),
  blueTicketsTxt:$('blueTicketsTxt'), redTicketsTxt:$('redTicketsTxt'), objPanel:$('objPanel'),
  modules:$('moduleList'), kit:$('kitStatus'), armorStatus:$('armorStatus'),
  deathReason:$('deathReason'), respawnCount:$('respawnCount'), respawnChoices:$('respawnChoices'),
  endTitle:$('endTitle'), endKicker:$('endKicker'), endStats:$('endStats'),
  xpGain:$('xpGain'), rankLine:$('rankLine')
};
const RCTX = UI.radar.getContext('2d');

/* ------------------------------- STAN ----------------------------------- */
let state='menu', difficulty=1, selected='t34', pendingChoice=null;
let mode='capture', weather='day';
let entities=[], shells=[], bombs=[], rockets=[], tracers=[], smokeFields=[], feed=[], zones=[], wrecks=[], blasts=[];
let player=null, camMode=0, score={blue:0,red:0}, tickets={blue:100,red:100};
let roundTime=480, elapsed=0, gameTime=0, msgTimer=0, hitTimer=0, dmgFlash=0, crack=0;
let shake=0, waveTimer=0, endStats=null, lastTime=0, radioTimer=0;
let playerAmmo='AP', nextId=1;
let aimAssist=true, aimTarget=null, aimScreen=null, aimShot=null;
const keys={}, mouse={x:.5,y:.5,down:false};
const LIMIT=()=>18+difficulty*4;
const TEAM_COLOR={blue:[.86,1.06,1.22],red:[1.22,.72,.62]};

/* ----------------------------- PROFILES --------------------------------- */
const PKEY='front1943.profile.v1';
let profile={xp:0,matches:0,wins:0,bestKills:0,bestDamage:0,medals:[]};
function loadProfile(){
  try{const p=JSON.parse(localStorage.getItem(PKEY));if(p&&typeof p.xp==='number')profile=Object.assign(profile,p)}catch(e){}
}
function saveProfile(){try{localStorage.setItem(PKEY,JSON.stringify(profile))}catch(e){}}
const RANKS=[[0,'SZEREGOWIEC'],[250,'KAPRAL'],[600,'SŁUŻBOWY'],[1100,'PORUCZNIK'],[1800,'KAPITAN'],[2800,'MAJOR'],[4200,'PUŁKOWNIK'],[6500,'GENERAŁ']];
function rankOf(xp){let r=RANKS[0];for(const q of RANKS)if(xp>=q[0])r=q;return r[1]}
function nextRank(xp){for(const q of RANKS)if(xp<q[0])return q;return null}
function isUnlocked(id){const need=UNLOCKS[id]||0;return profile.xp>=need}
function renderProfile(){
  let idx=0;for(let i=0;i<RANKS.length;i++)if(profile.xp>=RANKS[i][0])idx=i;
  const nr=RANKS[idx+1]||null;
  const pct=nr?clamp((profile.xp-RANKS[idx][0])/(nr[0]-RANKS[idx][0]),0,1):1;
  UI.profile.innerHTML='<div class="lbl">KARTA ŻOŁNIERZA</div>'+
    '<div class="rank">'+rankOf(profile.xp)+'</div>'+
    '<div class="xpbar"><i style="width:'+(pct*100)+'%"></i></div>'+
    '<div class="xptext">'+profile.xp+' XP'+(nr?' · '+nr[1]+' za '+(nr[0]-profile.xp)+' XP':' · MAKSYMALNY RANG')+'</div>'+
    '<div class="pstats">BITWY <b>'+profile.matches+'</b> · WYGRANE <b>'+profile.wins+'</b> · REKORD ZABIĆ <b>'+profile.bestKills+'</b></div>'+
    '<div class="pstats">MEDALE <b>'+profile.medals.length+'</b> '+(profile.medals.slice(-2).map(m=>'· '+m).join(''))+'</div>';
}
loadProfile();

/* ------------------------------- AUDIO ---------------------------------- */
let AC=null,noiseBuf=null,engineOsc=null,engineGain=null,engineFilter=null;
function audioInit(){
  if(AC)return;
  try{
    AC=new(window.AudioContext||window.webkitAudioContext)();
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }catch(e){AC=null}
}
function tone(f,dur,type,vol,slide){
  if(!AC||muted)return;
  try{
    const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;
    o.type=type||'sine';o.frequency.setValueAtTime(f,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+dur);
    g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+.02);
  }catch(e){}
}
function noise(dur,cut,vol){
  if(!AC||muted||!noiseBuf)return;
  try{
    const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;
    s.buffer=noiseBuf;f.type='lowpass';f.frequency.setValueAtTime(cut||900,t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80,cut*.25),t+dur);
    g.gain.setValueAtTime(vol||.3,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+dur+.02);
  }catch(e){}
}
let muted=false;
function soundShot(kind){
  if(kind==='tank'){noise(.34,520,.44);tone(86,.32,'sawtooth',.3,32)}
  else if(kind==='mg'){noise(.06,2400,.15);tone(190,.05,'square',.05,90)}
  else if(kind==='rocket'){noise(.5,1200,.3);tone(240,.45,'sawtooth',.12,60)}
  else noise(.2,340,.22);
}
function soundExplosion(){noise(.9,760,.52);tone(62,.75,'sawtooth',.28,24)}
function soundRadio(){tone(1180,.07,'square',.07);setTimeout(()=>tone(920,.07,'square',.06),90)}
function engineStart(){
  if(!AC||engineOsc)return;
  try{
    engineOsc=AC.createOscillator();engineOsc.type='sawtooth';
    engineFilter=AC.createBiquadFilter();engineFilter.type='lowpass';engineFilter.frequency.value=260;
    engineGain=AC.createGain();engineGain.gain.value=0;
    engineOsc.connect(engineFilter);engineFilter.connect(engineGain);engineGain.connect(AC.destination);engineOsc.start();
  }catch(e){}
}
function engineUpdate(speed,kind){
  if(!AC||!engineOsc)return;
  const t=AC.currentTime,base=kind==='plane'?70:42;
  engineOsc.frequency.setTargetAtTime(base+speed*.55,t,.12);
  engineFilter.frequency.setTargetAtTime(kind==='plane'?180+speed*4:140+speed*6,t,.12);
  engineGain.gain.setTargetAtTime(muted?0:(kind==='plane'?.035:.026),t,.2);
}
function engineStop(){if(engineGain&&AC)engineGain.gain.setTargetAtTime(0,AC.currentTime,.2)}

/* --------------------------- MODELE I WARIANTY -------------------------- */
const modelCache={};
function splitTank(model,cut){
  const hull=[],turret=[];
  for(const f of model){
    if(f.spin){turret.push(f);continue}
    const avg=f.pts.reduce((s,p)=>s+p[1],0)/f.pts.length;
    (avg>=cut?turret:hull).push(f);
  }
  return {hull,turret};
}
function getRenderModel(veh){
  if(modelCache[veh.id])return modelCache[veh.id];
  let m=veh.model();
  if(veh.kind==='tank'){
    const cut={t34:1.35,tiger:1.95,sherman:1.85,is2:2.0}[veh.id]||1.7;
    m=splitTank(m,cut);
  }
  modelCache[veh.id]=m;return m;
}
function muzzleLocal(veh){
  return {t34:[0,1.68,4.05],tiger:[0,2.35,5.2],sherman:[0,2.05,3.8],is2:[0,2.25,5.65],
    stuka:[0,-.5,4.4],spitfire:[0,0,5.9],bf109:[0,0,4.8],mustang:[0,0,5.5],fw190:[0,0,5.1]}[veh.id]||[0,0,5];
}
const AMMO={
  AP:{name:'AP',pen:1.35,dmg:1.15,splash:0,label:'PRZECIWPANCERNA'},
  HE:{name:'HE',pen:.55,dmg:.78,splash:1,label:'ODŁAMKOWA'}
};

/* ------------------------------- SPAWN ---------------------------------- */
const BLUE_NAMES=['ORZEŁ','SOKÓŁ','JASKÓŁKA','PIAST','KRAKUS','SIEWIER'];
const RED_NAMES=['WILK','TYGRYS','ORCZYK','SZAKAL','KOS','BOREASZ'];
function spawnPoint(team,kind){
  const z=team==='blue'?-155:155,x=(Math.random()-.5)*120;
  return vec(x,(kind==='tank'?groundH(x,z)+1:groundH(x,z)+62),z);
}
function freshModules(kind){
  return kind==='tank'?{engine:100,tracks:100,turret:100}:{engine:100,controls:100};
}
function spawnVehicle(vehId,team,isPlayer,pos,yaw){
  const veh=VEH_BY_ID[vehId]||VEHICLES[0],st=veh.stats;
  const p=pos||spawnPoint(team,veh.kind);
  const names=team==='blue'?BLUE_NAMES:RED_NAMES;
  const e={
    id:nextId++,veh,vehId,kind:veh.kind,team,isPlayer:!!isPlayer,
    name:isPlayer?'TY':names[(nextId*3)%names.length]+' '+String(nextId).padStart(2,'0'),
    p:vec(p.x,p.y,p.z),prev:vec(p.x,p.y,p.z),v:vec(0,0,0),basis:basisFromYaw(yaw||0,0),
    yaw:yaw||0,pitch:0,roll:0,speed:0,turretYaw:yaw||0,gunPitch:0,
    hp:st.hp,maxHp:st.hp,alive:true,respawnIn:0,reload:0,flash:0,hitFlash:0,
    modules:freshModules(veh.kind),burning:0,smokeTimer:0,bombCd:0,rocketCd:0,
    bombs:veh.bombs||(veh.kind==='plane'?2:0),rockets:veh.kind==='plane'?4:0,
    smoke:veh.kind==='tank'?3:0,repair:2,repairCd:0,extinguish:1,ammo:'AP',
    crew:new Array((ARMOR[veh.id]&&ARMOR[veh.id].crew)||1).fill(100),
    ammoRack:100,fuel:(ARMOR[veh.id]&&ARMOR[veh.id].fuel)||100,fire:0,
    hits:0,pens:0,bounces:0,crits:0,dmgMarks:[],knockedOut:false,catastrophic:false,lastAttacker:null,
    spawnProtect:3,
    target:null,aiTimer:0,aiState:'advance',strafe:Math.random()<.5?1:-1,kills:0,damageTaken:0,
    fireTimer:0,evade:0
  };
  return entities.push(e),e;
}
function makeZones(){
  zones=[
    {name:'A',p:vec(0,0,-62),radius:30,progress:0,owner:'neutral', contested:false},
    {name:'B',p:vec(0,0,0),radius:34,progress:0,owner:'neutral', contested:false},
    {name:'C',p:vec(0,0,62),radius:30,progress:0,owner:'neutral', contested:false}
  ];
  for(const z of zones)z.p.y=groundH(z.p.x,z.p.z);
}
function resetRound(){
  entities=[];shells=[];bombs=[];rockets=[];tracers=[];smokeFields=[];feed=[];wrecks=[];blasts=[];
  clearParticles();clearDecals();clearCraters();clearPropDamage();
  if(!setPropDestroyedCB.__set){setPropDestroyedCB(p=>{spawnExplosion(p,true,[255,150,60]);soundExplosion();damagePropsAt(p,9)});setPropDestroyedCB.__set=true}
  score={blue:0,red:0};tickets={blue:100,red:100};roundTime=mode==='capture'?480:300;
  elapsed=0;waveTimer=0;camMode=0;shake=0;dmgFlash=0;crack=0;hitTimer=0;playerAmmo='AP';
  makeZones();
  const choice=VEH_BY_ID[pendingChoice||selected]||VEHICLES[0];
  player=spawnVehicle(choice.id,'blue',true,vec(0,groundH(0,-155)+(choice.kind==='tank'?1:62),-155),0);
  const allies=['t34','sherman','spitfire','is2'];
  for(let i=0;i<2;i++)spawnVehicle(allies[(i+(choice.id==='t34'?1:0))%allies.length],'blue',false,vec(-32+i*64,0,-140),0);
  const enemies=['tiger','bf109','sherman','stuka','t34','mustang','fw190','is2'];
  const count=3+difficulty;
  for(let i=0;i<count;i++)spawnVehicle(enemies[(i+difficulty*2)%enemies.length],'red',false,
    vec(-60+i*(120/Math.max(1,count-1)),0,0),Math.PI);
  endStats={kills:0,deaths:0,damage:0,assists:0,captures:0,hits:0,pens:0,bounces:0,crits:0,dets:0,startXP:profile.xp};
  updateCamera(1);
}

/* ------------------------------- UI MENU -------------------------------- */
function renderGrid(){
  UI.grid.innerHTML='';
  for(const v of VEHICLES){
    const locked=!isUnlocked(v.id),need=UNLOCKS[v.id]||0;
    const card=document.createElement('div');
    card.className='card'+(v.id===selected?' on':'')+(locked?' locked':'');
    const s=v.stats;
    const bars=[clamp(s.hp/240,0,1),clamp(s.speed/105,0,1),clamp(s.armor/2,0,1),clamp(1-s.reload/3.8,0,1)];
    card.innerHTML=(locked?'<div class="lock">🔒 '+need+' XP</div>':'')+
      '<div class="tag">'+v.tag+'</div><div class="icon">'+v.icon+'</div>'+
      '<div class="name">'+v.name+'</div><div class="nation">'+v.nation+'</div>'+
      '<div class="mini">'+bars.map(b=>'<i class="'+(b>.45?'on':'')+'"></i>').join('')+'</div>';
    card.onclick=()=>{if(locked){showMsg('WYMAGANE '+need+' XP',1.4);tone(180,.2,'square',.1,90);return}selectVehicle(v.id)};
    UI.grid.appendChild(card);
  }
}
function selectVehicle(id){selected=id;renderGrid();renderDetail();if(window.Preview)Preview.show(UI.preview,VEH_BY_ID[id])}
function renderDetail(){
  const v=VEH_BY_ID[selected],s=v.stats;
  const rows=[['WYTRZYMAŁOŚĆ',s.hp,clamp(s.hp/240,0,1)],['PRĘDKOŚĆ',s.speed,clamp(s.speed/105,0,1)],
    ['PANCERZ',s.armor.toFixed(2),clamp(s.armor/2,0,1)],['SZYBKOSTRZ.',(1/s.reload).toFixed(1),clamp(1-s.reload/3.8,0,1)]];
  UI.detail.innerHTML='<div class="big">'+v.name+'</div><div class="nation2">'+v.nation+' · '+v.tag+'</div>'+
    '<div class="desc">'+v.desc+'</div><div class="specs">'+
    rows.map(r=>'<div class="spec"><span>'+r[0]+'</span><div class="track"><div class="fill" style="width:'+(r[2]*100)+'%"></div></div><span class="val">'+r[1]+'</span></div>').join('')+
    '</div><div class="hint">'+(v.kind==='tank'?'1 / 2 — AP i HE · G — dym · R — naprawa. Pancerz działa najlepiej od przodu.':'1 — karabiny · 2 — rakiety · B — bomby · pilotuj A/D/W/S.')+'</div>';
}
function show(el,on){el.classList.toggle('hidden',!on)}
function openMenu(){
  state='menu';show(UI.menu,true);show(UI.respawn,false);show(UI.gameover,false);show(UI.pause,false);
  UI.hud.classList.remove('on');engineStop();renderProfile();renderGrid();renderDetail();
  if(window.Preview)Preview.show(UI.preview,VEH_BY_ID[selected]);
}
function startGame(){
  audioInit();engineStart();setWeather(weather);
  if(!isUnlocked(selected)){selected='t34'}
  pendingChoice=selected;resetRound();
  show(UI.menu,false);show(UI.respawn,false);show(UI.gameover,false);show(UI.pause,false);
  UI.hud.classList.add('on');state='playing';
  show(UI.objPanel,mode==='capture');
  showMsg(mode==='capture'?'ZDOBĄDŹ PUNKTY KONTROLNE A · B · C':'BITWA ZNISZCZENIA — ZACZYNAMY',2.6);
  radio(mode==='capture'?'Dowódca: punkty A, B i C wyczerpują biletów wroga.':'Dowódca: zniszczcie czerwonych. Powodzenia, bracia.');
}
let msgTimer2=0;
function showMsg(text,dur){UI.msg.textContent=text;UI.msg.classList.add('on');msgTimer=dur||1.8}
function radio(text,dur){
  UI.msg.textContent='⌁ '+text;UI.msg.classList.add('on','radio');msgTimer=dur||3;
  soundRadio();
}
function pushFeed(html){feed.unshift(html);if(feed.length>7)feed.pop()}

/* ------------------------------- WEJŚCIE -------------------------------- */
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  keys[k]=true;
  if([' ','tab','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  if(k==='p'&&(state==='playing'||state==='paused')){
    state=state==='playing'?'paused':'playing';show(UI.pause,state==='paused');return;
  }
  if(k==='v'&&state==='playing')camMode=(camMode+1)%3;
  if(k==='m'){muted=!muted;showMsg(muted?'DŹWIĘK WYŁĄCZONY':'DŹWIĘK WŁĄCZONY',1)}
  if(state==='playing'){
    if(k==='1')switchAmmo('AP');
    if(k==='2')switchAmmo('ROCKET');
    if(k==='g')useSmoke();
    if(k==='r')useRepair();
    if(k==='e')useExtinguisher();
    if(k==='q'){
      aimAssist=!aimAssist;
      radio(aimAssist?'Wspomaganie celu: WŁĄCZONE':'Wspomaganie celu: WYŁĄCZONE',1.6);
    }
  }
  if(k==='tab'&&state==='playing'){
    state='switch';renderSwitchChoices(UI.respawnChoices);show(UI.respawn,true);
    UI.deathReason.textContent='ZMIANA POJAZDU';
    $('respawnCount').parentElement.innerHTML='Wybierz maszynę i wróć na pole bitwy.';
    $('respawnBtn').textContent='▶ WRÓĆ NOWYM POJAZDEM';
  }
});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
window.addEventListener('mousemove',e=>{mouse.x=e.clientX/window.innerWidth;mouse.y=e.clientY/window.innerHeight});
window.addEventListener('mousedown',e=>{if(e.button===0)mouse.down=true});
window.addEventListener('mouseup',e=>{if(e.button===0)mouse.down=false});
window.addEventListener('contextmenu',e=>{if(state==='playing')e.preventDefault()});

UI.diff.querySelectorAll('button').forEach(b=>b.onclick=()=>{
  UI.diff.querySelectorAll('button').forEach(x=>x.classList.remove('on'));
  b.classList.add('on');difficulty=parseInt(b.dataset.diff,10);
});
UI.mode.querySelectorAll('button').forEach(b=>b.onclick=()=>{
  UI.mode.querySelectorAll('button').forEach(x=>x.classList.remove('on'));
  b.classList.add('on');mode=b.dataset.mode;
});
UI.weather.querySelectorAll('button').forEach(b=>b.onclick=()=>{
  UI.weather.querySelectorAll('button').forEach(x=>x.classList.remove('on'));
  b.classList.add('on');weather=b.dataset.weather;setWeather(weather);
  if(window.Preview)Preview.setWeather(weather);
});
$('startBtn').onclick=startGame;$('againBtn').onclick=startGame;$('menuBtn').onclick=openMenu;
$('resumeBtn').onclick=()=>{state='playing';show(UI.pause,false)};
$('quitBtn').onclick=openMenu;
$('respawnBtn').onclick=()=>{if(state==='respawn'||state==='switch')doRespawn()};
function renderSwitchChoices(container){
  container.innerHTML='';
  for(const v of VEHICLES){
    if(!isUnlocked(v.id))continue;
    const b=document.createElement('button');
    b.textContent=v.icon+' '+v.name;b.className=(v.id===(pendingChoice||selected)?'on':'');
    b.onclick=()=>{pendingChoice=v.id;selected=v.id;renderSwitchChoices(container)};
    container.appendChild(b);
  }
}
function doRespawn(){
  if(!player)return;
  const choice=VEH_BY_ID[pendingChoice||selected]||player.veh;
  if(choice!==player.veh||!player.alive){
    const old=player;
    player=spawnVehicle(choice.id,'blue',true,spawnPoint('blue',choice.kind),0);
    const idx=entities.indexOf(old);if(idx>=0)entities.splice(idx,1);
  }else{
    const p=spawnPoint('blue',choice.kind);
    player.p=vec(p.x,p.y,p.z);player.alive=true;player.hp=player.maxHp=choice.stats.hp;
    player.speed=0;player.pitch=0;player.yaw=0;player.basis=basisFromYaw(0,0);player.turretYaw=0;
    player.modules=freshModules(choice.kind);player.burning=0;player.smoke=choice.kind==='tank'?3:0;
    player.repair=2;player.bombs=choice.bombs||(choice.kind==='plane'?2:0);player.rockets=choice.kind==='plane'?4:0;
    player.spawnProtect=3;player.fire=0;player.ammoRack=100;player.fuel=ARMOR[choice.id]?.fuel||100;
  }
  show(UI.respawn,false);state='playing';radio('Dowódca: wracaj do walki. Nie damy im ani metra.',2);
  updateCamera(1);
}

/* --------------------------- BRON I SYSTEMY ----------------------------- */
function angleDiff(a,b){let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d}
function switchAmmo(type){
  if(!player||!player.alive)return;
  if(player.kind==='tank'){
    if(type==='ROCKET')return;
    playerAmmo=type;player.ammo=type;
    radio('Amunicja: '+AMMO[type].label+' załadowana.',1.4);
  }else if(type==='ROCKET'){
    if(player.rockets<=0){showMsg('BRAK RAKIET',1);return}
    fireRocket(player);
  }
}
function useSmoke(){
  const e=player;if(!e||!e.alive||e.kind!=='tank'||e.smoke<=0)return;
  e.smoke--;
  smokeFields.push({p:vec(e.p.x,e.p.y,e.p.z),life:7,max:7,r:2});
  for(let i=0;i<26;i++)spawnSmoke(vec(e.p.x+rnd(-3,3),e.p.y+rnd(0,2),e.p.z+rnd(-3,3)),1);
  tone(340,.3,'sawtooth',.12,120);radio('Zasłona dymna postawiona.',1.4);
}
function useRepair(){
  const e=player;if(!e||!e.alive||e.repair<=0||e.repairCd>0)return;
  e.repair--;e.repairCd=16;
  e.hp=Math.min(e.maxHp,e.hp+24);
  for(const k in e.modules)e.modules[k]=Math.min(100,e.modules[k]+32);
  e.fire=Math.max(0,e.fire-.5);e.burning=Math.min(e.burning,1.5);
  spawnSmoke(vec(e.p.x,e.p.y+1,e.p.z),4);
  tone(520,.2,'sine',.1,760);radio('Naprawa polowa wykonana.',1.4);
}
function useExtinguisher(){
  const e=player;if(!e||!e.alive||e.extinguish<=0)return;
  if(e.fire<=0&&e.burning<=0){showMsg('NIE MA POŻARU',1);return}
  e.extinguish--;e.fire=0;e.burning=0;
  spawnSmoke(vec(e.p.x,e.p.y+1,e.p.z),10);
  tone(300,.35,'sawtooth',.14,90);radio('Pożar ugaszony. Gaśnica: 0.',1.8);
}
function fireWeapon(e,typeOverride){
  if(!e.alive||e.reload>0||e.knockedOut)return;
  const st=e.veh.stats,type=typeOverride||e.ammo||'AP';
  const crewAlive=e.crew?e.crew.filter(c=>c>0).length:1;
  const crewPenalty=1+Math.max(0,3-crewAlive)*.28;
  if(e.kind==='tank'){
    const b=basisFromYaw(e.turretYaw,e.gunPitch);
    const m=toWorld({p:e.p,...b},muzzleLocal(e.veh));
    const am=AMMO[type]||AMMO.AP,arm=ARMOR[e.vehId]||ARMOR.t34;
    shells.push({p:vec(m.x,m.y,m.z),v:vmul(b.F,178),life:3.5,owner:e,team:e.team,
      dmg:st.dmg*am.dmg,pen:am.pen*arm.pen,splash:am.splash,cal:arm.cal,range:st.range,
      r:.6,type,trail:[]});
    e.reload=st.reload*(type==='HE'?1.12:1)*crewPenalty;
    e.flash=.12;soundShot('tank');shake=e.isPlayer?8:0;
    spawnSmoke(vec(m.x,m.y,m.z),2);
  }else{
    const spread=.010;
    const dir=vnorm(vadd(e.basis.F,vec(rnd(-spread,spread),rnd(-spread,spread),rnd(-spread,spread))));
    const m=toWorld({p:e.p,...e.basis},muzzleLocal(e.veh));
    let best=null,bestT=st.range;
    for(const t of entities){
      if(!t.alive||t.team===e.team||t===e||inSmoke(t.p))continue;
      const rel=vsub(t.p,m),dist=vlen(rel);
      if(dist>st.range||dist<1)continue;
      const along=vdot(rel,dir);if(along<0)continue;
      const perp=vlen(vsub(rel,vmul(dir,along)));
      if(perp<(t.kind==='tank'?2.8:3.8)+along*.012&&along<bestT){best=t;bestT=along}
    }
    const end=best?best.p:vadd(m,vmul(dir,st.range));
    tracers.push({a:vec(m.x,m.y,m.z),b:vec(end.x,end.y,end.z),life:.09,team:e.team});
    if(best){
      applyDamage(best,st.dmg*(e.ammo==='HE'?1.2:1),e,dir,{kind:'mg'});
      if(e.isPlayer){hitTimer=.12;tone(880,.05,'square',.05,1200);endStats.damage+=st.dmg}
      spawnSparks(best.p,5);
    }
    e.reload=st.reload;e.flash=.045;
    if(e.isPlayer||player&&vlen(vsub(e.p,player.p))<150)soundShot('mg');
  }
}
function fireRocket(e){
  if(e.reload>0||e.rockets<=0)return;
  e.rockets--;e.reload=1.1;
  const m=toWorld({p:e.p,...e.basis},[rnd(-2,2),-.7,-1]);
  rockets.push({p:vec(m.x,m.y,m.z),v:vmul(e.basis.F,110),life:5,owner:e,team:e.team,trail:[]});
  soundShot('rocket');if(e.isPlayer)showMsg('RAKIETA ODpalONA',.7);
}
function dropBomb(e){
  if(!e.alive||e.bombs<=0||e.bombCd>0)return;
  e.bombs--;e.bombCd=.7;
  const p=toWorld({p:e.p,...e.basis},[0,-1.3,0]);
  bombs.push({p:vec(p.x,p.y,p.z),v:vec(e.basis.F.x*e.speed,-2,e.basis.F.z*e.speed),life:12,owner:e,team:e.team});
  if(e.isPlayer)showMsg('BOMBA ZRZUCONA',.8);
}
function inSmoke(p){
  for(const s of smokeFields)if(vlen(vsub(p,s.p))<s.r+8)return true;
  return false;
}
function modulePenalty(e){
  let speed=1,turn=1;
  if(e.knockedOut)return {speed:0,turn:0};
  if(e.kind==='tank'){
    if(e.modules.tracks<35)speed*=.38;else if(e.modules.tracks<70)speed*=.7;
    if(e.modules.engine<35)speed*=.5;
    if(e.modules.turret<40)turn*=.5;
  }else{
    if(e.modules.engine<40)speed*=.6;
    if(e.modules.controls<40)turn*=.55;
  }
  if(e.fire>.2)speed*=.85;
  return {speed,turn};
}
/* -------------------------- REALISTYCZNE TRAFIENIA ---------------------- */
const MOD_NAME={tracks:'GĄSIENICE',turret:'WIEŻA',engine:'SILNIK',controls:'STER',ammo:'MAGAZYN',fuel:'PALIWO',crew:'ZAŁOGA'};
function armorHitInfo(t,hitPoint,dir,info){
  const arm=ARMOR[t.vehId]||ARMOR.t34;
  if(t.kind==='plane'||!arm.hf)return {part:'airframe',side:'—',thickness:0,cos:1,eff:0,pierced:true,ricochet:false,residual:0};
  const rel=vsub(hitPoint,t.p);
  const lx=vdot(rel,t.basis.R),ly=vdot(rel,t.basis.U),lz=vdot(rel,t.basis.F);
  const turretY={t34:1.25,sherman:1.8,tiger:2.05,is2:2.1}[t.vehId]||1.6;
  if(Math.abs(lx)>1.35&&ly<1.1)return {part:'track',side:'side',thickness:28,cos:1,eff:28,pierced:true,ricochet:false,residual:0,local:[lx,ly,lz]};
  const part=ly>=turretY&&Math.abs(lz)<2.7?'turret':'hull';
  const fx=vdot(dir,t.basis.F),rx=vdot(dir,t.basis.R),uy=vdot(dir,t.basis.U);
  let side,comp;
  if(Math.abs(uy)>.62){side='top';comp=Math.abs(uy)}
  else if(Math.abs(fx)>=Math.abs(rx)){side=fx<0?'front':'rear';comp=Math.abs(fx)}
  else{side='side';comp=Math.abs(rx)}
  const key=(part==='turret'?'t':'h')+({front:'f',rear:'r',side:'s',top:'t'}[side]);
  let thickness=arm[key]||arm.hs;
  const cos=clamp(comp,.12,1);
  let eff=thickness/cos;
  if((info.cal||0)>thickness*1.15)eff*=.82;
  const pen=info.pen||0;
  const ricochet=info.type==='AP'&&Math.acos(cos)>1.08&&(info.cal||0)<thickness*1.1;
  const pierced=!ricochet&&pen>=eff;
  return {part,side,thickness,cos,eff,pierced,ricochet,residual:pen-eff,
    local:[lx,ly,lz],onTurret:part==='turret'};
}
function addDamageMark(t,info,type){
  if(!info.local||t.dmgMarks.length>14)return;
  t.dmgMarks.push({local:info.local.slice(),onTurret:!!info.onTurret,type,
    r:type==='pen'?.55:type==='bounce'?.85:1.1,life:45});
}
function woundCrew(t,dmg,label){
  const alive=t.crew.map((hp,i)=>hp>0?i:-1).filter(i=>i>=0);
  if(!alive.length)return;
  const i=alive[(Math.random()*alive.length)|0];
  t.crew[i]-=dmg*rnd(.6,1.3);
  if(t.crew[i]<=0){
    t.crew[i]=0;
    if(t.isPlayer)radio('✖ ZAŁOGA: '+label+' poległ.',2);
  }
  if(t.crew.filter(c=>c>0).length<2&&!t.knockedOut){
    t.knockedOut=true;
    if(t.isPlayer)radio('⚠ JEDNOSTKA WYŁĄCZONA Z WALKI — załoga niezdolna.',3);
  }
}
function applyDamage(t,amount,src,dir,info){
  if(!t||!t.alive||amount<=0)return;
  const inf=info||{},dmg0=amount;
  if(t.spawnProtect>0&&inf.kind!=='fire')return;
  if(src)t.lastAttacker=src;
  /* odłamki / wybuchy — brak przebicia, ale odpryski i pożar */
  if(inf.kind==='splash'||inf.kind==='fire'){
    const dmg=dmg0*(t.kind==='tank'?.72:1);
    if(t.isPlayer){dmgFlash=Math.min(1,dmgFlash+dmg/65);crack=Math.min(1,crack+dmg/160);endStats.damage+=dmg}
    t.hp-=dmg;t.hitFlash=.14;t.damageTaken+=dmg;
    if(t.kind==='tank'&&Math.random()<.45)t.modules.tracks=Math.max(0,t.modules.tracks-dmg*1.1);
    if(Math.random()<.4){t.fuel-=dmg*.7;if(t.fuel<65)t.fire=Math.max(t.fire,.35)}
    if(Math.random()<.35)woundCrew(t,dmg*.4,'członek załogi');
    if(t.hp<=0)killEntity(t,src,{reason:'WYBUCH'});
    return;
  }
  /* trafienie pociskiem */
  const hi=armorHitInfo(t,inf.hitPoint||t.p,dir,inf);
  const dist=src?vlen(vsub(t.p,src.p)):0;
  if(inf.pen&&inf.range)hi.penAt=inf.pen*(1-.32*clamp(dist/inf.range,0,1));
  if(t.kind==='tank')hi.pierced=(hi.penAt||0)>=hi.eff&&!hi.ricochet;
  if(src&&src.isPlayer&&endStats){endStats.hits++;if(hi.ricochet)endStats.bounces++;if(hi.pierced)endStats.pens++}
  t.hits++;if(hi.pierced)t.pens++;if(hi.ricochet)t.bounces++;
  /* rykoszet / brak przebicia — tylko odpryski */
  if(!hi.pierced){
    const spall=dmg0*(hi.ricochet?.05:.14);
    t.hp-=spall;t.damageTaken+=spall;t.hitFlash=.12;
    if(t.isPlayer){dmgFlash=Math.min(1,dmgFlash+spall/70);endStats.damage+=spall}
    if(Math.random()<.22)woundCrew(t,spall*1.4,'członek załogi');
    addDamageMark(t,hi,hi.ricochet?'bounce':'spall');
    if(src&&src.isPlayer){
      hitTimer=.1;UI.hitmark.classList.add('miss');setTimeout(()=>UI.hitmark.classList.remove('miss'),180);
      if(hi.ricochet)radio('RYKOSZET! Pocisk odbił się od pancerza.',1.6);
    }else if(t.isPlayer)radio('⚠ Pocisk odbił się — pancerz wytrzymał.',1.6);
    if(hi.ricochet)spawnSparks(inf.hitPoint||t.p,14,[255,236,160]);
    if(t.hp<=0)killEntity(t,src,{reason:'ODPRYSKI'});
    return;
  }
  /* przebicie */
  const residual=Math.max(0,(hi.penAt||0)-hi.eff);
  const rf=clamp(residual/Math.max(25,hi.eff),0,1.6);
  let dmg=dmg0*(.75+.8*rf);
  if(hi.part==='track'){
    t.modules.tracks=Math.max(0,t.modules.tracks-dmg*1.8);
    dmg*=.18;spawnSparks(inf.hitPoint||t.p,12);
    if(t.isPlayer)radio('⚠ GĄSIENICA TRAFIONA — mobilność ograniczona.',2);
  }else{
    const roll=Math.random();
    let mod=null;
    if(hi.part==='turret'){
      if(roll<.34)mod='ammo';else if(roll<.68)mod='turret';else mod='crew';
    }else if(hi.side==='front'){
      if(roll<.27)mod='engine';else if(roll<.52)mod='crew';else if(roll<.72)mod='fuel';else if(roll<.88)mod='ammo';else mod='turret';
    }else if(hi.side==='top'){
      if(roll<.48)mod='crew';else if(roll<.74)mod='engine';else mod='ammo';
    }else{
      if(roll<.34)mod='ammo';else if(roll<.60)mod='fuel';else if(roll<.84)mod='crew';else mod='engine';
    }
    if(mod==='ammo'){
      t.ammoRack=Math.max(8,t.ammoRack-dmg*1.45);t.crits++;
      if(t.ammoRack<=0){
        killEntity(t,src,{reason:'DETONACJA MAGAZYNU',catastrophic:true});
        if(src&&src.isPlayer)endStats.dets++;
        if(src&&src.isPlayer)radio('KATASTROFA! Magazyn amunicji odstrzelił wieżę!',3);
        return;
      }else if(t.isPlayer)radio('⚠ Trafienie w magazyn amunicji!',2);
    }else if(mod==='fuel'){
      t.fuel-=dmg*1.7;t.crits++;
      if(t.fuel<70){t.fire=Math.max(t.fire,clamp((70-t.fuel)/70,.25,1));t.burning=4}
      if(t.isPlayer)radio('⚠ Układ paliwowy uszkodzony — pożar!',2.4);
    }else if(mod==='crew'){
      woundCrew(t,dmg,'członek załogi');t.crits++;
    }else{
      t.modules[mod]=Math.max(0,t.modules[mod]-dmg*1.5);t.crits++;
      if(t.isPlayer&&t.modules[mod]<40)radio('⚠ Uszkodzony: '+MOD_NAME[mod]+' — użyj R.',2);
    }
    spawnSparks(inf.hitPoint||t.p,10,[255,210,120]);
  }
  addDamageMark(t,hi,'pen');
  if(t.isPlayer){dmgFlash=Math.min(1,dmgFlash+dmg/60);crack=Math.min(1,crack+dmg/150);endStats.damage+=dmg}
  t.hp-=dmg;t.damageTaken+=dmg;t.hitFlash=.16;
  if(src&&src.isPlayer){hitTimer=.14;UI.hitmark.classList.add('pen');setTimeout(()=>UI.hitmark.classList.remove('pen'),180);
    tone(720,.07,'square',.06,1020)}
  if(t.kind==='plane'&&t.crew.filter(c=>c>0).length===0)killEntity(t,src,{reason:'ZABIĆ PILOT'});
  else if(t.hp<=0)killEntity(t,src,{reason:'ZNISZCZONY'});
}
function killEntity(t,killer,opts){
  if(!t.alive)return;
  const o=opts||{},cat=!!o.catastrophic;
  t.alive=false;t.hp=0;t.knockedOut=true;t.fire=0;
  const at=vec(t.p.x,t.p.y+(t.kind==='tank'?1:0),t.p.z);
  spawnExplosion(at,true,cat?[255,138,48]:[255,176,74]);
  soundExplosion();shake=Math.max(shake,cat?26:(t.isPlayer?18:(player&&vlen(vsub(t.p,player.p))<70?6:0)));
  addCrater(t.p.x,t.p.z,cat?6:3.6,130);
  damagePropsAt(t.p,cat?18:9);
  spawnDust(vec(t.p.x,groundH(t.p.x,t.p.z)+1,t.p.z),16);
  /* wrak zostaje na polu bitwy */
  wrecks.push({p:vec(t.p.x,groundH(t.p.x,t.p.z)+.7,t.p.z),
    basis:{F:{...t.basis.F},R:{...t.basis.R},U:{...t.basis.U}},
    veh:t.veh,team:t.team,kind:t.kind,
    burn:cat?70:rnd(20,46),turretOff:cat||Math.random()<.28,
    tilt:rnd(-.28,.28),yaw:t.yaw,age:0});
  if(cat&&t.kind==='tank'){
    for(let k=0;k<5;k++)blasts.push({p:vec(t.p.x+rnd(-3,3),t.p.y+rnd(0,3),t.p.z+rnd(-3,3)),t:rnd(.3,2.2),owner:t.lastAttacker||killer,team:t.team});
    for(let k=0;k<16;k++)addParticle({p:vec(t.p.x+rnd(-1,1),t.p.y+2,t.p.z+rnd(-1,1)),
      v:vec(rnd(-1,1)*12,rnd(4,16)*3,rnd(-1,1)*12),life:rnd(1.2,3),max:3,
      r:rnd(.5,1.6),c:[120,112,96],type:'debris'});
  }
  if(t.isPlayer&&endStats)endStats.deaths++;
  if(killer&&killer!==t){
    killer.kills++;
    score[killer.team]=(score[killer.team]||0)+1;
    if(killer.isPlayer&&endStats)endStats.kills++;
    if(mode==='capture')tickets[t.team]=Math.max(0,tickets[t.team]-4);
  }
  const who=killer?killer.name:'TEREN';
  pushFeed('<span class="'+(killer&&killer.team==='blue'?'b':'r')+'">'+who+'</span> → <span class="'+
    (t.team==='blue'?'b':'r')+'">'+t.name+'</span> <em>'+(o.reason||(t.kind==='tank'?'ZNISZCZONY':'ZESTRZELONY'))+'</em>');
  if(killer&&killer.isPlayer&&killer.kills>0&&killer.kills%5===0){
    radio('Pięć zniszczeń! Jesteś asem, '+killer.kills+'.',3);
    if(profile.medals.length<20)profile.medals.push('AS '+killer.kills+' ZABICIA');
  }
  if(t.isPlayer){
    pendingChoice=t.vehId;
    UI.deathReason.textContent=t.damageTaken>70?'PANCERZ PRZEBITY':'JEDNOSTKA ZNISZCZONA';
    renderSwitchChoices(UI.respawnChoices);
    $('respawnCount').parentElement.innerHTML='Powrót na pozycję wyjściową za <b id="respawnCount">4</b> s.';
    $('respawnBtn').textContent='ZMIANA POJAZDU / WRÓĆ WCZEŚNIEJ';
    show(UI.respawn,true);state='respawn';t.respawnIn=4;
  }else t.respawnIn=rnd(6,11);
}
function updateProjectiles(dt){
  for(let i=shells.length-1;i>=0;i--){
    const s=shells[i];s.life-=dt;s.v.y-=12*dt;
    const np=vadd(s.p,vmul(s.v,dt));
    s.trail.push(vec(s.p.x,s.p.y,s.p.z));if(s.trail.length>6)s.trail.shift();
    let hit=null;
    for(const t of entities){
      if(!t.alive||t.team===s.team||t.owner===t)continue;
      if(vlen(vsub(np,t.p))<(t.kind==='tank'?3.2:4)){hit=t;break}
    }
    const gh=groundH(np.x,np.z);
    if(hit||np.y<=gh+.5||s.life<=0){
      const at=hit?hit.p:vec(np.x,Math.max(np.y,gh),np.z);
      spawnExplosion(at,!s.splash,[255,196,92]);soundExplosion();
      if(s.splash||!hit){addCrater(at.x,at.z,s.splash?3.4:1.6,90);damagePropsAt(at,s.splash?7:3)}
      if(!hit)spawnDust(at,7);
      for(const t of entities){
        if(!t.alive||t===s.owner||t===hit)continue;
        const d=vlen(vsub(at,t.p));
        if(s.splash&&d<13)applyDamage(t,s.dmg*.8*(1-d/16),s.owner,vsub(at,t.p),{kind:'splash',hitPoint:at});
        else if(!s.splash&&hit&&d<7)applyDamage(t,s.dmg*.3*(1-d/8),s.owner,vsub(at,t.p),{kind:'splash',hitPoint:at});
      }
      if(hit&&hit.alive)applyDamage(hit,s.dmg,s.owner,vnorm(s.v),
        {pen:s.pen,cal:s.cal,range:s.range,type:s.type,hitPoint:vec(np.x,np.y,np.z)});
      if(player&&vlen(vsub(at,player.p))<80)shake=Math.max(shake,5);
      shells.splice(i,1);continue;
    }
    s.p=np;
  }
  function dirOf(a,b){return vnorm(vsub(b,a))}
  for(let i=bombs.length-1;i>=0;i--){
    const b=bombs[i];b.life-=dt;b.v.y-=24*dt;
    const np=vadd(b.p,vmul(b.v,dt));
    let hit=null;
    for(const t of entities){if(!t.alive||t.team===b.team||t.owner===t)continue;
      if(vlen(vsub(np,t.p))<(t.kind==='tank'?3.4:4.4)){hit=t;break}}
    const gh=groundH(np.x,np.z);
    if(hit||np.y<=gh+.4||b.life<=0){
      const at=hit?hit.p:vec(np.x,Math.max(np.y,gh),np.z);
      spawnExplosion(at,true,[255,150,60]);soundExplosion();spawnDust(at,12);
      addCrater(at.x,at.z,6,120);damagePropsAt(at,14);
      for(const t of entities){if(!t.alive||t===b.owner)continue;
        const d=vlen(vsub(at,t.p));if(d<15)applyDamage(t,78*(1-d/20),b.owner,vsub(at,t.p),{kind:'splash'})}
      if(player&&vlen(vsub(at,player.p))<100)shake=Math.max(shake,7);
      bombs.splice(i,1);continue;
    }
    b.p=np;
  }
  for(let i=rockets.length-1;i>=0;i--){
    const r=rockets[i];r.life-=dt;
    r.trail.push(vec(r.p.x,r.p.y,r.p.z));if(r.trail.length>8)r.trail.shift();
    const np=vadd(r.p,vmul(r.v,dt));
    let hit=null;
    for(const t of entities){if(!t.alive||t.team===r.team||t.owner===t)continue;
      if(vlen(vsub(np,t.p))<(t.kind==='tank'?3.6:4.4)){hit=t;break}}
    if(hit||np.y<groundH(np.x,np.z)+.4||r.life<=0){
      const at=hit?hit.p:np;
      spawnExplosion(at,true,[255,172,72]);soundExplosion();
      addCrater(at.x,at.z,4.5,110);damagePropsAt(at,11);
      for(const t of entities){if(!t.alive||t===r.owner)continue;
        const d=vlen(vsub(at,t.p));if(d<9)applyDamage(t,46*(1-d/12),r.owner,vsub(at,t.p),{kind:'splash'})}
      rockets.splice(i,1);continue;
    }
    r.p=np;
  }
  for(let i=blasts.length-1;i>=0;i--){
    const b=blasts[i];b.t-=dt;
    if(b.t<=0){
      spawnExplosion(b.p,true,[255,150,60]);soundExplosion();
      addCrater(b.p.x,b.p.z,2.4,60);damagePropsAt(b.p,7);
      for(const e of entities){if(!e.alive||e.team===b.team)continue;
        const d=vlen(vsub(b.p,e.p));if(d<8){e.hp-=22*(1-d/9);e.fire=Math.max(e.fire,.3);
          if(e.hp<=0)killEntity(e,b.owner,{reason:'WTÓRNY WYBUCH'})}}
      blasts.splice(i,1);
    }
  }
  for(let i=tracers.length-1;i>=0;i--){tracers[i].life-=dt;if(tracers[i].life<=0)tracers.splice(i,1)}
  for(let i=smokeFields.length-1;i>=0;i--){
    const s=smokeFields[i];s.life-=dt;
    if(Math.random()<dt*20)spawnSmoke(vec(s.p.x+rnd(-s.r,s.r),s.p.y+rnd(0,3),s.p.z+rnd(-s.r,s.r)),1);
    if(s.life<=0)smokeFields.splice(i,1);
  }
}

/* ---------------------------- CELNIK / POMOC ---------------------------- */
function updateAim(dt){
  aimTarget=null;aimScreen=null;aimShot=null;
  if(!player||!player.alive||state!=='playing')return;
  const cone=player.kind==='tank'?118:145;
  let best=null,bestS=1e9;
  for(const e of entities){
    if(!e.alive||e===player||e.team===player.team)continue;
    const s=project(vec(e.p.x,e.p.y+(e.kind==='tank'?1.5:1),e.p.z));
    if(!s||s.z>player.veh.stats.range*1.7)continue;
    const sd=Math.hypot(s.x-W/2,s.y-H/2);
    if(sd<bestS){bestS=sd;best={e,s}}
  }
  if(!best||bestS>cone)return;
  aimTarget=best.e;aimScreen=best.s;
  const e=player,t=aimTarget,st=e.veh.stats,dist=vlen(vsub(t.p,e.p));
  if(e.kind==='tank'){
    const armP=ARMOR[e.vehId]||ARMOR.t34,armT=ARMOR[t.vehId];
    const am=AMMO[e.ammo]||AMMO.AP;
    const pen=am.pen*armP.pen*(1-.32*clamp(dist/st.range,0,1));
    let eff=0,ric=false;
    if(t.kind==='tank'&&armT&&armT.hf){
      const dir=vnorm(vsub(t.p,e.p));
      const fx=Math.abs(vdot(dir,t.basis.F)),rx=Math.abs(vdot(dir,t.basis.R));
      const front=fx>=rx,th=front?armT.hf:armT.hs,cos=clamp(Math.max(fx,rx),.12,1);
      eff=th/cos;ric=Math.acos(cos)>1.08&&armP.cal<th*1.1;
    }
    const chance=t.kind==='plane'?1:clamp((pen-eff)/Math.max(20,eff)*1.5+.45,0,1);
    const travel=dist/178,drop=.5*12*travel*travel;
    aimShot={dist,pen,eff,chance,ric,drop,travel};
  }else{
    aimShot={dist,aligned:bestS<42};
  }
}
function drawTrajectory(){
  const e=player;if(!e||!e.alive||e.kind!=='tank')return;
  const b=basisFromYaw(e.turretYaw,e.gunPitch);
  const m=toWorld({p:e.p,...b},muzzleLocal(e.veh));
  let p=vec(m.x,m.y,m.z),v=vmul(b.F,178),last=null;
  for(let i=0;i<18;i++){
    const s=project(p);
    if(s&&i%2===0)pushGlow(s,clamp(1.4/s.z*focal,1,6),'rgba(255,224,150,'+(.5-i*.022)+')',s.z-.25,.75);
    last=p;
    p=vadd(p,vmul(v,.05));v.y-=12*.05;
    if(p.y<groundH(p.x,p.z)+.3){
      const si=project(p);
      if(si)pushRing(si.x,si.y,clamp(5/si.z*focal,3,24),'rgba(255,214,130,.75)',si.z-.3,1.6);
      break;
    }
  }
}
function drawReticle(){
  const e=player;if(!e||!e.alive)return;
  ctx.save();ctx.translate(W/2,H/2);ctx.lineCap='round';
  const moving=clamp(Math.abs(e.speed)/45,0,1);
  const spread=9+(e.reload>0?5:0)+moving*(e.kind==='plane'?9:4)-(aimTarget?4:0);
  const col=aimTarget?(aimTarget.team==='red'?'#ff7562':'#7cc5ff'):'#e6eed8';
  ctx.strokeStyle=col;ctx.globalAlpha=.9;ctx.lineWidth=1.4;
  for(const [x1,y1,x2,y2] of [[-spread-9,0,-spread,0],[spread,0,spread+9,0],
      [0,-spread-9,0,-spread],[0,spread,0,spread+9]]){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  ctx.beginPath();ctx.arc(0,0,spread*.62,0,TAU);ctx.globalAlpha=.35;ctx.stroke();
  ctx.globalAlpha=1;ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,1.8,0,TAU);ctx.fill();
  if(aimTarget&&aimScreen&&aimShot){
    const sx=aimScreen.x-W/2,sy=aimScreen.y-H/2;
    const r=clamp(260/aimShot.dist,20,68),h=r*.72;
    ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.globalAlpha=.92;
    for(const a of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      ctx.beginPath();
      ctx.moveTo(sx+a[0]*r,sy+a[1]*h-a[1]*h*.4);ctx.lineTo(sx+a[0]*r,sy+a[1]*h);
      ctx.lineTo(sx+a[0]*r-a[0]*r*.4,sy+a[1]*h);ctx.stroke();
    }
    ctx.globalAlpha=1;ctx.textAlign='center';
    ctx.font='900 11px Impact,"Arial Narrow",sans-serif';
    const nm=aimTarget.veh.name.toUpperCase();
    ctx.fillStyle=col;ctx.fillText(nm+' · '+Math.round(aimShot.dist)+' m',sx,sy-h-16);
    if(e.kind==='tank'){
      const pc=Math.round(aimShot.chance*100);
      const pcCol=aimShot.ric?'#ffb04a':pc>60?'#a8f078':pc>30?'#ffd166':'#ff6b5a';
      ctx.fillStyle=pcCol;ctx.font='900 13px Impact';
      ctx.fillText(aimShot.ric?'RYKOSZET':AMMO[e.ammo].name+' PRZEBICIE '+pc+'%',sx,sy+h+18);
      // kropka kompensaty opadania pocisku
      const dy=clamp(aimShot.drop/aimShot.dist*focal,0,120);
      if(dy>5){
        ctx.strokeStyle='rgba(255,214,130,.8)';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(-7,dy);ctx.lineTo(7,dy);ctx.stroke();
        ctx.fillStyle='rgba(255,214,130,.9)';ctx.font='900 9px Impact';
        ctx.fillText('KOREKTA '+Math.round(dy)+' px',0,dy+13);
      }
    }else{
      ctx.fillStyle=aimShot.aligned?'#a8f078':'#ffd166';ctx.font='900 12px Impact';
      ctx.fillText(aimShot.aligned?'CEL W OŚI — PAL':'NAWEDUJ CEL',sx,sy+h+18);
    }
    ctx.textAlign='left';
  }
  ctx.font='900 9px Impact';ctx.fillStyle=aimAssist?'rgba(168,240,120,.75)':'rgba(160,166,150,.6)';
  ctx.fillText('WSPOMAGANIE '+(aimAssist?'ON [Q]':'OFF [Q]'),spread+16,spread+14);
  ctx.restore();
}

/* ------------------------------- GRACZ --------------------------------- */
function updatePlayer(dt){
  const e=player;if(!e||!e.alive)return;
  e.prev=vec(e.p.x,e.p.y,e.p.z);
  const st=e.veh.stats,pen=modulePenalty(e);
  if(e.kind==='tank'){
    const max=st.speed*pen.speed*(keys['shift']?1.35:1);
    const want=keys['w']?max:(keys['s']?-max*.42:0);
    e.speed+=(want-e.speed)*Math.min(1,dt*2.6);
    const steer=(keys['d']?1:0)-(keys['a']?1:0);
    e.yaw+=steer*st.turn*pen.turn*dt*(.28+.72*clamp(Math.abs(e.speed)/12,0,1))*(e.speed<0?-1:1);
    e.basis=basisFromYaw(e.yaw,0);
    e.p=vadd(e.p,vmul(e.basis.F,e.speed*dt));
    e.p.y+=(groundH(e.p.x,e.p.z)+.95-e.p.y)*Math.min(1,dt*8);
    const ah=groundH(e.p.x+e.basis.F.x*4,e.p.z+e.basis.F.z*4);
    const bh=groundH(e.p.x-e.basis.F.x*4,e.p.z-e.basis.F.z*4);
    e.pitch=lerp(e.pitch,clamp(Math.atan2(bh-ah,8),-.3,.3),Math.min(1,dt*5));
    e.basis=basisFromYaw(e.yaw,e.pitch);
    let turretWant=e.yaw+clamp((mouse.x-.5)*TAU*.62,-2.6,2.6);
    let gunWant=-clamp((mouse.y-.5)*.7,-.18,.28);
    if(aimAssist&&aimTarget&&aimShot){
      const tb=Math.atan2(aimTarget.p.x-e.p.x,aimTarget.p.z-e.p.z);
      turretWant=lerp(turretWant,tb,.62);
      if(aimTarget.kind==='tank'){
        gunWant=clamp(Math.atan2(aimShot.drop+aimTarget.p.y-e.p.y-1.7,Math.max(10,aimShot.dist)),-.2,.42);
      }
    }
    e.turretYaw+=clamp(angleDiff(turretWant,e.turretYaw),-dt*5,dt*5);
    e.gunPitch=lerp(e.gunPitch,gunWant,Math.min(1,dt*7));
    if(mouse.down||keys[' '])fireWeapon(e);
    if(e.hp<e.maxHp*.4)spawnSmoke(vec(e.p.x,e.p.y+2,e.p.z),Math.random()<dt*16?1:0);
    if(Math.abs(e.speed)>9&&Math.random()<dt*22)addTrack(e.p.x,e.p.z,e.yaw,1.6);
  }else{
    const cruise=st.speed*pen.speed*(keys['shift']?1.5:(keys['control']?.55:1));
    e.speed+=(cruise-e.speed)*Math.min(1,dt*1.2);
    const steer=(keys['d']?1:0)-(keys['a']?1:0);
    e.yaw+=steer*st.turn*pen.turn*dt*(.55+e.speed/220);
    e.roll=lerp(e.roll,-steer*.6,Math.min(1,dt*4));
    const pi=(keys['s']?1:0)-(keys['w']?1:0);
    if(pi)e.pitch+=pi*1.15*dt;else e.pitch-=e.pitch*Math.min(1,dt*.45);
    e.pitch=clamp(e.pitch,-.85,.85);
    if(aimAssist&&aimTarget&&aimShot){
      const rel=vsub(aimTarget.p,e.p);
      const bear=Math.atan2(rel.x,rel.z);
      const elev=Math.atan2(rel.y,Math.hypot(rel.x,rel.z)||1);
      const pull=clamp(1-aimShot.dist/(st.range*1.2),0,1)*.85;
      e.yaw+=clamp(angleDiff(bear,e.yaw),-1,1)*dt*1.9*pull;
      e.pitch+=clamp(elev-e.pitch,-.5,.5)*dt*1.5*pull;
      e.pitch=clamp(e.pitch,-.85,.85);
    }
    e.basis=basisFromYaw(e.yaw,e.pitch);rotBasis(e.basis,e.basis.F,e.roll*.25);
    e.p=vadd(e.p,vmul(e.basis.F,e.speed*dt));
    const gh=groundH(e.p.x,e.p.z)+10;
    if(e.p.y<gh){e.p.y=gh;e.pitch=Math.max(e.pitch,.18);applyDamage(e,12,null,vec(0,1,0),{kind:'splash'})}
    if(e.p.y>240){e.p.y=240;e.pitch=Math.min(e.pitch,-.05)}
    if(mouse.down||keys[' '])fireWeapon(e);
    if(keys['b'])dropBomb(e);
  }
  commonTick(e,dt);
}
function commonTick(e,dt){
  if(e.spawnProtect>0)e.spawnProtect=Math.max(0,e.spawnProtect-dt);
  e.v=vmul(vsub(e.p,e.prev),1/Math.max(dt,.001));
  if(e.reload>0)e.reload=Math.max(0,e.reload-dt);
  if(e.flash>0)e.flash-=dt;
  if(e.hitFlash>0)e.hitFlash-=dt;
  if(e.bombCd>0)e.bombCd=Math.max(0,e.bombCd-dt);
  if(e.rocketCd>0)e.rocketCd=Math.max(0,e.rocketCd-dt);
  if(e.repairCd>0)e.repairCd=Math.max(0,e.repairCd-dt);
  if(e.burning>0)e.burning=Math.max(0,e.burning-dt);
  if(e.fire>0){
    if(Math.random()<dt*(8+e.fire*22))spawnFire(vec(e.p.x+rnd(-.7,.7),e.p.y+rnd(.5,1.5),e.p.z+rnd(-.7,.7)));
    if(Math.random()<dt*(5+e.fire*10))spawnSmoke(vec(e.p.x,e.p.y+1.5,e.p.z),1);
    applyDamage(e,dt*(3+e.fire*7),null,vec(0,1,0),{kind:'fire'});
    e.fuel=Math.max(0,e.fuel-dt*e.fire*6);
    e.ammoRack=Math.max(0,e.ammoRack-dt*e.fire*2.4);
    if(e.ammoRack<=0&&e.alive&&!e.catastrophic){
      e.catastrophic=true;
      killEntity(e,e.lastAttacker||null,{reason:'DETONACJA MAGAZYNU',catastrophic:true});
    }
    if(e.fuel<=0&&e.alive)killEntity(e,e.lastAttacker||null,{reason:'WYPALENIE'});
    if(e.isPlayer&&Math.random()<dt*.5)radio('⚠ POŻAR! Naciśnij E, aby ugasić.',2);
  }
  for(let i=e.dmgMarks.length-1;i>=0;i--){e.dmgMarks[i].life-=dt;if(e.dmgMarks[i].life<=0)e.dmgMarks.splice(i,1)}
  if(e.smokeTimer>0)e.smokeTimer-=dt;
}

/* --------------------------------- AI ---------------------------------- */
function pickTarget(e){
  let best=null,bestD=1e9;
  for(const t of entities){
    if(!t.alive||t.team===e.team)continue;
    if(inSmoke(t.p)&&vlen(vsub(t.p,e.p))>45)continue;
    let d=vlen(vsub(t.p,e.p));
    if(e.team==='red'&&t.isPlayer)d*=.72;
    if(t.kind==='plane'&&e.kind==='tank')d*=1.3;
    if(e.aiState==='defend'&&t.kind==='tank')d*=.8;
    if(d<bestD){bestD=d;best=t}
  }
  return best;
}
function nearestZoneConflict(e){
  let best=null,bestD=1e9;
  for(const z of zones){
    const d=Math.hypot(z.p.x-e.p.x,z.p.z-e.p.z);
    const need=z.owner!==e.team||z.contested;
    if(need&&d<bestD){bestD=d;best=z}
  }
  return best;
}
function updateAI(e,dt){
  if(!e.alive){
    e.respawnIn-=dt;
    if(e.respawnIn<=0){
      const p=spawnPoint(e.team,e.kind),max=e.veh.stats.hp;
      e.p=vec(p.x,p.y,p.z);e.alive=true;e.hp=max;e.speed=0;
      e.yaw=e.team==='blue'?0:Math.PI;e.basis=basisFromYaw(e.yaw,0);e.pitch=0;e.v=vec(0,0,0);
      e.modules=freshModules(e.kind);e.burning=0;e.fire=0;e.spawnProtect=3;
      e.ammoRack=100;e.fuel=(ARMOR[e.vehId]&&ARMOR[e.vehId].fuel)||100;e.knockedOut=false;e.catastrophic=false;
    }
    return;
  }
  e.prev=vec(e.p.x,e.p.y,e.p.z);
  e.aiTimer-=dt;
  if(e.aiTimer<=0||!e.target||!e.target.alive){e.target=pickTarget(e);e.aiTimer=rnd(.5,1.1)}
  const t=e.target,st=e.veh.stats,pen=modulePenalty(e);
  const hpRatio=e.hp/e.maxHp;
  e.aiState=hpRatio<.28?'retreat':(t&&vlen(vsub(t.p,e.p))<130?'attack':(mode==='capture'?'objective':'advance'));
  if(e.aiState==='retreat'&&e.smoke>0&&Math.random()<dt*.5){
    e.smoke--;smokeFields.push({p:vec(e.p.x,e.p.y,e.p.z),life:6,max:6,r:2});
  }
  if(e.kind==='tank'){
    const zone=e.aiState==='objective'?nearestZoneConflict(e):null;
    const goal=t&&e.aiState!=='objective'?t.p:(zone?zone.p:null);
    const desire=st.speed*pen.speed*(e.aiState==='retreat'?1.1:.86);
    e.speed+=(desire-e.speed)*Math.min(1,dt*1.5);
    if(goal){
      const rel=vsub(goal,e.p),dist=vlen(rel),bearing=Math.atan2(rel.x,rel.z);
      let dir=angleDiff(bearing,e.yaw);
      // flanka: gdy wróg patrzy wprost, zjeżdżaj na bok
      if(t&&e.aiState==='attack'&&dist>35&&hpRatio>.5)dir+=Math.sin(gameTime*.4+e.id)*.22;
      if(e.aiState==='retreat')dir+=Math.PI*.85;
      e.yaw+=clamp(dir*2.2,-1,1)*st.turn*pen.turn*dt*.85;
      const lead=dist/178;
      const aim=vec(t?t.p.x+t.v.x*lead*.7:goal.x,t?t.p.y+t.v.y*lead*.5+.5*12*lead*lead+1.7:goal.y+1.7,
                    t?t.p.z+t.v.z*lead*.7:goal.z);
      const tb=Math.atan2(aim.x-e.p.x,aim.z-e.p.z);
      e.turretYaw+=clamp(angleDiff(tb,e.turretYaw),-2.3*pen.turn*dt,2.3*pen.turn*dt);
      e.gunPitch=clamp(Math.atan2(aim.y-e.p.y-1.7,Math.max(10,dist))-.03,-.15,.24);
      if(t&&dist<st.range&&!inSmoke(t.p)&&Math.abs(angleDiff(tb,e.turretYaw))<.10&&e.reload<=0){
        e.ammo=(t.kind==='plane'||hpRatio<.35)?'HE':'AP';
        fireWeapon(e,e.ammo);
      }
      if(dist<24)e.speed*=.5;
    }else{e.yaw+=dt*.3;e.turretYaw=e.yaw}
    e.basis=basisFromYaw(e.yaw,0);
    e.p=vadd(e.p,vmul(e.basis.F,e.speed*dt));
    e.p.y=groundH(e.p.x,e.p.z)+.95;
    if(Math.abs(e.speed)>9&&Math.random()<dt*14)addTrack(e.p.x,e.p.z,e.yaw,1.5);
    if(hpRatio<.4&&Math.random()<dt*8)spawnSmoke(vec(e.p.x,e.p.y+1.8,e.p.z),1);
  }else{
    const desire=st.speed*pen.speed*(e.vehId==='stuka'?.82:.9);
    e.speed+=(desire-e.speed)*Math.min(1,dt*1.1);
    let wantYaw=e.yaw,wantPitch=e.pitch*.5;
    if(t){
      const rel=vsub(t.p,e.p),dist=vlen(rel),horiz=Math.hypot(rel.x,rel.z)||1;
      const lead=clamp(dist/320,0,.8);
      const aim=vec(t.p.x+t.v.x*lead,t.p.y+t.v.y*lead,t.p.z+t.v.z*lead);
      wantYaw=Math.atan2(aim.x-e.p.x,aim.z-e.p.z);
      wantPitch=clamp(Math.atan2(aim.y-e.p.y,horiz),-.75,.55);
      if(e.vehId==='stuka'&&dist<120&&e.p.y<groundH(e.p.x,e.p.z)+100&&e.bombs>0)dropBomb(e);
      if(e.rockets>0&&dist<130&&dist>45&&Math.abs(angleDiff(wantYaw,e.yaw))<.1&&e.reload<=0)fireRocket(e);
      if(!inSmoke(t.p)&&dist<st.range&&Math.abs(angleDiff(wantYaw,e.yaw))<.13&&
         Math.abs(wantPitch-e.pitch)<.16&&e.reload<=0)fireWeapon(e);
      // unik, gdy wróg za plecami
      const behind=vdot(vnorm(vsub(t.p,e.p)),e.basis.F)<-.4;
      if(behind&&dist<80){e.strafe*=-1;wantYaw+=e.strafe*.7}
    }else if(mode==='capture'){
      const z=nearestZoneConflict(e);
      if(z)wantYaw=Math.atan2(z.p.x-e.p.x,z.p.z-e.p.z);
    }
    e.yaw+=clamp(angleDiff(wantYaw,e.yaw),-st.turn*pen.turn*dt*.9,st.turn*pen.turn*dt*.9);
    e.pitch+=clamp(wantPitch-e.pitch,-1.1*dt,1.1*dt);
    const gh=groundH(e.p.x,e.p.z)+26;
    if(e.p.y<gh){e.pitch=Math.max(e.pitch,.38);e.p.y=gh}
    if(e.p.y>200)e.pitch=Math.min(e.pitch,-.12);
    e.basis=basisFromYaw(e.yaw,e.pitch);
    e.p=vadd(e.p,vmul(e.basis.F,e.speed*dt));
    if(hpRatio<.4&&Math.random()<dt*10)spawnSmoke(vec(e.p.x,e.p.y+.5,e.p.z),1);
  }
  commonTick(e,dt);
}

/* -------------------------- PUNKTY KONTROLNE ---------------------------- */
function updateZones(dt){
  if(mode!=='capture')return;
  for(const z of zones){
    let b=0,r=0;
    for(const e of entities){
      if(!e.alive||e.kind!=='tank')continue;
      if(Math.hypot(e.p.x-z.p.x,e.p.z-z.p.z)<z.radius&&e.p.y<z.p.y+14){
        if(e.team==='blue')b+=1;else r+=1;
      }
    }
    const prev=z.owner;
    z.contested=b>0&&r>0;
    z.progress=clamp(z.progress+(b-r)*dt*.11,-1,1);
    z.owner=z.progress>=1?'blue':z.progress<=-1?'red':'neutral';
    if(prev!==z.owner&&z.owner!=='neutral'){
      if(z.owner==='blue')endStats.captures++;
      radio((z.owner==='blue'?'Dowódca: ':'Uwaga: wrogowie zajęli ')+
        'punkt '+z.name+(z.owner==='blue'?' zdobyty!':'!'),2.6);
      tone(z.owner==='blue'?880:220,.3,'square',.1,z.owner==='blue'?1200:160);
    }
    if(z.owner!=='neutral')tickets[z.owner==='blue'?'red':'blue']=Math.max(0,tickets[z.owner==='blue'?'red':'blue']-dt*.62);
  }
}

/* ------------------------------- KAMERA --------------------------------- */
function updateCamera(dt){
  if(!player)return;
  const e=player,F=e.basis.F,U=e.basis.U;
  let want,look;
  if(camMode===0){
    const back=e.kind==='tank'?17:22,up=e.kind==='tank'?5.5:6.5;
    want=vec(e.p.x-F.x*back+U.x*up,e.p.y-F.y*back+U.y*up,e.p.z-F.z*back+U.z*up);
    look=vadd(e.p,vmul(F,e.kind==='tank'?14:24));
  }else if(camMode===1){
    const off=e.kind==='tank'?[0,2.7,.4]:[0,1.7,1.2];
    want=toWorld({p:e.p,...e.basis},off);
    look=vadd(want,vmul(F,50));
  }else{
    want=vec(e.p.x,e.p.y+58,e.p.z-8);
    look=vec(e.p.x+F.x*10,e.p.y,e.p.z+F.z*10);
  }
  const k=1-Math.exp(-dt*5.5);
  cam.p=vadd(cam.p,vmul(vsub(want,cam.p),k));
  const wantF=vnorm(vsub(look,cam.p));
  cam.F=vnorm(vadd(cam.F,vmul(vsub(wantF,cam.F),Math.min(1,dt*7))));
  const up={x:0,y:1,z:0};cam.U=vnorm(vsub(up,vmul(cam.F,vdot(up,cam.F))));
  cam.R=vnorm(vcross(cam.U,cam.F));
  if(shake>0){
    cam.p.x+=rnd(-shake,shake)*.08;cam.p.y+=rnd(-shake,shake)*.08;
    shake=Math.max(0,shake-dt*24);
  }
}

/* ------------------------------ AKTUALIZACJA ---------------------------- */
function update(dt){
  gameTime+=dt;elapsed+=dt;
  if(msgTimer>0){msgTimer-=dt;if(msgTimer<=0){UI.msg.classList.remove('on','radio')}}
  if(hitTimer>0){hitTimer-=dt;UI.hitmark.classList.toggle('on',hitTimer>0)}
  dmgFlash=Math.max(0,dmgFlash-dt*1.4);crack=Math.max(0,crack-dt*.5);
  UI.damage.style.opacity=dmgFlash.toFixed(2);
  updateDecals(dt);
  if(state==='respawn'){
    player.respawnIn-=dt;
    const rc=$('respawnCount');if(rc)rc.textContent=Math.max(0,Math.ceil(player.respawnIn));
    if(player.respawnIn<=0)doRespawn();
    updateCamera(dt);updateParticles(dt);return;
  }
  if(state!=='playing'){updateParticles(dt);return}
  roundTime-=dt;
  const over=mode==='capture'?(tickets.blue<=0||tickets.red<=0):(score.blue>=LIMIT()||score.red>=LIMIT());
  if(roundTime<=0||over){finishRound();return}
  updateAim(dt);
  updatePlayer(dt);
  for(const e of entities)if(!e.isPlayer)updateAI(e,dt);
  updateZones(dt);
  updateProjectiles(dt);
  updateWrecks(dt);
  updateCraters(dt);
  updateParticles(dt);
  updateCamera(dt);
  waveTimer+=dt;
  if(waveTimer>17){
    waveTimer=0;
    const blues=entities.filter(e=>e.alive&&e.team==='blue').length;
    const reds=entities.filter(e=>e.alive&&e.team==='red').length;
    if(blues<3)spawnVehicle(['sherman','spitfire','t34','is2'][nextId%4],'blue',false,spawnPoint('blue','tank'),0);
    if(reds<4+difficulty)spawnVehicle(['tiger','bf109','stuka','mustang','fw190'][nextId%5],'red',false,spawnPoint('red','tank'),Math.PI);
    if(reds>6+difficulty){const ex=entities.filter(e=>e.alive&&e.team==='red');if(ex.length)killEntity(ex[0],null)}
  }
  if(player&&player.alive)engineUpdate(player.speed,player.kind);
}
function finishRound(){
  const win=mode==='capture'?tickets.blue>tickets.red:score.blue>score.red;
  const xp=Math.round(40+endStats.kills*45+endStats.captures*55+endStats.damage*.18+(win?110:20)+difficulty*25);
  const before=rankOf(profile.xp);
  profile.xp+=xp;profile.matches++;if(win)profile.wins++;
  profile.bestKills=Math.max(profile.bestKills,endStats.kills);
  profile.bestDamage=Math.max(profile.bestDamage,Math.round(endStats.damage));
  if(endStats.kills>=8&&profile.medals.length<20)profile.medals.push('CZOŁGOWY AS');
  if(endStats.captures>=2&&profile.medals.length<20)profile.medals.push('ZDOBYWCA PRZYCZÓŁKA');
  saveProfile();engineStop();state='over';
  UI.endKicker.textContent=win?'FRONT PRZEŁAMANY':'PRZEGRANA';
  UI.endTitle.textContent=win?'ZWYCIĘSTWO':'KLĘSKA';
  UI.endTitle.style.color=win?'#b6d06a':'#ff6b5a';
  UI.endStats.innerHTML='<div><b>'+(mode==='capture'?Math.round(tickets.blue)+':'+Math.round(tickets.red):score.blue+':'+score.red)+'</b><span>'+(mode==='capture'?'BILETY':'WYNIK')+'</span></div>'+
    '<div><b>'+endStats.kills+'</b><span>ZABICIA</span></div>'+
    '<div><b>'+endStats.hits+'</b><span>TRAFIENIA</span></div>'+
    '<div><b>'+endStats.pens+'</b><span>PRZEBICIA</span></div>'+
    '<div><b>'+endStats.crits+'</b><span>KRYTYCZNE</span></div>'+
    '<div><b>'+Math.round(endStats.damage)+'</b><span>OBRAŻENIA</span></div>';
  const after=rankOf(profile.xp);
  UI.xpGain.textContent='+'+xp+' XP · '+profile.xp+' XP łącznie';
  UI.rankLine.textContent=after!==before?'AWANS: '+before+' → '+after:'RANG: '+after;
  show(UI.gameover,true);
}

/* ------------------------------- RYSOWANIE ----------------------------- */
function drawZones(){
  if(mode!=='capture')return;
  for(const z of zones){
    const col=z.owner==='blue'?'rgba(105,185,255,':z.owner==='red'?'rgba(255,107,90,':'rgba(220,210,150,';
    // krąg naziemny
    const pts=[];
    for(let i=0;i<20;i++){
      const a=i*TAU/20,x=z.p.x+Math.cos(a)*z.radius,zz=z.p.z+Math.sin(a)*z.radius;
      pts.push({x,y:groundH(x,zz)+.3,z:zz});
    }
    const sp=projectPoly(pts,4);
    if(sp){let zz=0;for(const q of sp)zz+=q.z;zz/=sp.length;
      pushPoly(sp,col+(z.contested?'.16':'.09')+')',zz)}
    // słup świetlny
    const a={x:z.p.x,y:z.p.y,z:z.p.z},b={x:z.p.x,y:z.p.y+42,z:z.p.z};
    const pa=project(a),pb=project(b);
    if(pa&&pb){
      pushLine(pa,pb,col+'.55)',3,pa.z-.3);
      pushGlow(pb,clamp(24/pb.z*focal,4,90),col+'.3)',pb.z-.4,.7);
    }
    pushLabel(vec(z.p.x,z.p.y+52,z.p.z),z.name,z.owner==='blue'?'#8ccbff':z.owner==='red'?'#ff8a76':'#efe0a8',15);
    if(Math.abs(z.progress)>.05){
      pushLabel(vec(z.p.x,z.p.y+44,z.p.z),Math.round(Math.abs(z.progress)*100)+'%',z.progress>0?'#8ccbff':'#ff8a76',10);
    }
  }
}
function updateWrecks(dt){
  for(let i=wrecks.length-1;i>=0;i--){
    const w=wrecks[i];w.age+=dt;
    if(w.burn>0){
      w.burn-=dt;
      if(Math.random()<dt*(8+w.burn*.05))spawnFire(vec(w.p.x+rnd(-1.2,1.2),w.p.y+rnd(.4,2),w.p.z+rnd(-1.2,1.2)));
      if(Math.random()<dt*5)spawnSmoke(vec(w.p.x+rnd(-1,1),w.p.y+1.5,w.p.z+rnd(-1,1)),1);
    }
    if(w.burn<=0&&w.age>75)wrecks.splice(i,1);
  }
}
function drawWrecks(){
  for(const w of wrecks){
    const dist=player?vlen(vsub(w.p,player.p)):999;
    if(dist>620)continue;
    const m=getRenderModel(w.veh),char=[.34,.32,.29];
    pushShadow(w.p,w.kind==='tank'?3.6:4.4,.4);
    const b={p:w.p,F:{...w.basis.F},R:{...w.basis.R},U:{...w.basis.U}};
    rotBasis(b,b.R,w.tilt);
    if(w.kind==='tank'){
      pushModel(b,m.hull,1,char,false,0);
      if(w.turretOff){
        const tp=vec(w.p.x+w.basis.R.x*5,w.p.y+3,w.p.z+w.basis.R.z*5);
        const tb={p:tp,...basisFromYaw(w.yaw+1.1,.45)};
        pushModel(tb,m.turret,1,char,false,0);
      }else pushModel(b,m.turret,1,char,false,0);
    }else{
      pushModel(b,m,1,char,false,0);
    }
    if(w.burn>0){
      const s=project(vec(w.p.x,w.p.y+1.4,w.p.z));
      if(s)pushGlow(s,clamp(12/s.z*focal,3,70),'rgba(255,110,32,.28)',s.z-.3,.6);
    }
  }
}
function drawDamageMarks(){
  for(const e of entities){
    if(!e.alive||!e.dmgMarks.length)continue;
    const dist=player?vlen(vsub(e.p,player.p)):999;if(dist>450)continue;
    const hb={p:e.p,...e.basis},tb={p:e.p,...basisFromYaw(e.turretYaw,e.gunPitch)};
    for(const m of e.dmgMarks){
      const wp=toWorld(m.onTurret?tb:hb,m.local);
      const s=project(wp);if(!s)continue;
      const r=clamp(m.r/s.z*focal,2,16);
      const a=clamp(m.life/12,0,1);
      if(m.type==='pen'){
        pushGlow(s,r,'rgba(12,10,8,'+(a*.8)+')',s.z-.6,1);
        pushRing(s.x,s.y,r*1.15,'rgba(205,180,120,'+(a*.45)+')',s.z-.7,1.4);
      }else if(m.type==='bounce'){
        pushGlow(s,r,'rgba(20,18,14,'+(a*.45)+')',s.z-.6,1);
      }else{
        pushGlow(s,r*1.3,'rgba(30,24,18,'+(a*.35)+')',s.z-.6,1);
      }
    }
  }
}
function drawEntities(){
  for(const e of entities){
    if(!e.alive||e===player&&camMode===1)continue;
    const dist=player?vlen(vsub(e.p,player.p)):999;
    if(dist>650)continue;
    if(e.kind==='tank')pushShadow(e.p,3.2,.34);else pushShadow(e.p,4.5,.22);
    const m=getRenderModel(e.veh),tint=TEAM_COLOR[e.team];
    const flash=e.hitFlash>0?[1.9,1.9,1.9]:tint,spin=gameTime*(e.kind==='plane'?26:0)+(e.id||0);
    if(e.kind==='tank'){
      const hb={p:e.p,...e.basis};
      pushModel(hb,m.hull,1,flash,false,0);
      const pen=modulePenalty(e);
      const tb={p:e.p,...basisFromYaw(e.turretYaw,e.gunPitch+(e.flash>0?-.03*Math.sin(e.flash*90):0))};
      pushModel(tb,m.turret,1,flash,false,0);
      if(e.flash>0){const ms=project(toWorld(tb,muzzleLocal(e.veh)));
        if(ms)pushGlow(ms,clamp(8/ms.z*focal,3,56),'rgba(255,224,130,.95)',ms.z-.5,1)}
    }else{
      pushModel({p:e.p,...e.basis},m,1,flash,e.flash>0,spin);
      if(e.flash>0){const ms=project(toWorld({p:e.p,...e.basis},muzzleLocal(e.veh)));
        if(ms)pushGlow(ms,clamp(3/ms.z*focal,2,16),'rgba(255,240,180,.95)',ms.z-.5,1)}
    }
    if(e.burning>0)spawnFire(vec(e.p.x,e.p.y+.7,e.p.z));
    const mp=vec(e.p.x,e.p.y+(e.kind==='tank'?4.4:3.8),e.p.z);
    marker(mp,e.team==='blue'?'rgba(105,185,255,.85)':'rgba(255,107,90,.85)',0);
  }
}
function drawShots(){
  const line=(arr,col,w)=>{
    for(const s of arr){
      for(let i=1;i<s.trail.length;i++)pushLine(project(s.trail[i-1]),project(s.trail[i]),col,w,project(s.trail[i])?.z||0);
      const p=project(s.p);if(p)pushGlow(p,clamp(1.5/p.z*focal,2,16),col,p.z-.4,1);
    }
  };
  line(shells,'rgba(255,214,132,.85)',2);
  line(rockets,'rgba(255,160,90,.9)',2);
  for(const b of bombs){const p=project(b.p);if(p)pushGlow(p,clamp(1.1/p.z*focal,2,10),'rgba(54,58,62,.95)',p.z-.4,1)}
  for(const t of tracers){const a=project(t.a),b=project(t.b);
    pushLine(a,b,t.team==='blue'?'rgba(180,235,255,.9)':'rgba(255,180,120,.9)',1.7,b?b.z-.4:0)}
}
function drawRadar(){
  const c=RCTX,S=184,R=S/2-7;
  c.clearRect(0,0,S,S);c.fillStyle='rgba(9,17,12,.95)';
  c.beginPath();c.arc(S/2,S/2,R,0,TAU);c.fill();
  c.strokeStyle='rgba(120,180,120,.28)';c.lineWidth=1;
  for(const rr of [R*.33,R*.66,R]){c.beginPath();c.arc(S/2,S/2,rr,0,TAU);c.stroke()}
  c.beginPath();c.moveTo(S/2,7);c.lineTo(S/2,S-7);c.moveTo(7,S/2);c.lineTo(S-7,S/2);c.stroke();
  if(!player)return;
  const yaw=player.yaw,range=400;
  const plot=(p,col,size)=>{
    const dx=p.x-player.p.x,dz=p.z-player.p.z;
    const rx=dx*Math.cos(yaw)-dz*Math.sin(yaw),rz=dx*Math.sin(yaw)+dz*Math.cos(yaw);
    if(Math.hypot(rx,rz)>range)return;
    c.fillStyle=col;c.beginPath();c.arc(S/2+rx/range*R,S/2-rz/range*R,size,0,TAU);c.fill();
  };
  if(mode==='capture')for(const z of zones){
    const d=Math.hypot(z.p.x-player.p.x,z.p.z-player.p.z);if(d>range)continue;
    const dx=z.p.x-player.p.x,dz=z.p.z-player.p.z;
    const rx=dx*Math.cos(yaw)-dz*Math.sin(yaw),rz=dx*Math.sin(yaw)+dz*Math.cos(yaw);
    c.strokeStyle=z.owner==='blue'?'#69b9ff':z.owner==='red'?'#ff6b5a':'#e8d98a';
    c.lineWidth=1.5;c.strokeRect(S/2+rx/range*R-5,S/2-rz/range*R-5,10,10);
  }
  for(const e of entities){if(!e.alive||e===player)continue;
    plot(e.p,e.team==='blue'?'#69b9ff':e.kind==='tank'?'#ff6b5a':'#ffb060',e.kind==='tank'?3.4:2.6)}
  c.save();c.translate(S/2,S/2);c.fillStyle='#e9f5d8';
  c.beginPath();c.moveTo(0,-8);c.lineTo(5,7);c.lineTo(0,3);c.lineTo(-5,7);c.closePath();c.fill();c.restore();
}
function updateHUD(){
  if(!player)return;
  const e=player,st=e.veh.stats;
  UI.vehName.textContent=e.veh.name;UI.vehTag.textContent=e.veh.tag+' · '+e.veh.nation;
  const hp=clamp(e.hp/e.maxHp,0,1);
  UI.hpBar.style.width=(hp*100)+'%';UI.hpBar.classList.toggle('low',hp<.35);
  UI.hpText.textContent=Math.max(0,Math.round(e.hp))+' / '+e.maxHp;
  UI.speedText.textContent=Math.round(e.kind==='tank'?e.speed*3.6:e.speed*3.2)+' km/h';
  UI.altText.textContent=e.kind==='plane'?Math.max(0,Math.round(e.p.y-groundH(e.p.x,e.p.z)))+' m':((e.turretYaw*180/Math.PI)|0)+'° wieża';
  const weak=Object.entries(e.modules).filter(m=>m[1]<40).map(m=>({tracks:'GĄSIENICE',turret:'WIEŻA',engine:'SILNIK',controls:'STER'}[m[0]]));
  UI.statusText.textContent=weak.length?'⚠ '+weak.join(', '):(e.kind==='plane'&&e.p.y<groundH(e.p.x,e.p.z)+18?'⚠ ZA NISKO — WYCIĄGNIJ':'');
  UI.modules.innerHTML=Object.entries(e.modules).map(m=>{
    const n={tracks:'GĄS',turret:'WIEŻ',engine:'SILN',controls:'STER'}[m[0]]||m[0];
    return '<span class="mod'+(m[1]<40?' bad':'')+'">'+n+' '+Math.round(m[1])+'%</span>'}).join('');
  UI.kit.textContent=e.kind==='tank'?('DYM '+e.smoke+' · NAPRAWA '+e.repair+(e.repairCd>0?' ('+Math.ceil(e.repairCd)+'s)':''))
    :('RAKIETY '+e.rockets+' · BOMBY '+e.bombs);
  const arm=ARMOR[e.vehId]||ARMOR.t34,crewAlive=e.crew.filter(c=>c>0).length;
  UI.armorStatus.textContent=(e.kind==='tank'?('PANCERZ '+arm.hf+' mm · '):'')+
    'ZAŁOGA '+crewAlive+'/'+e.crew.length+' · MAGAZYN '+Math.round(e.ammoRack)+'% · PALIWO '+Math.round(e.fuel)+'%'+
    (e.fire>0?' · 🔥 POŻAR '+Math.round(e.fire*100)+'%':'');
  UI.armorStatus.classList.toggle('fire',e.fire>0);
  UI.weaponName.textContent=e.kind==='tank'?('DZIAŁO '+(e.vehId==='tiger'?'88':e.vehId==='is2'?'122':e.vehId==='sherman'?'75':'76')+' mm · '+playerAmmo):'KARABINY · RAKIETY';
  UI.ammoText.textContent=e.kind==='tank'?(playerAmmo==='AP'?'AP ✦':'HE ✸'):(e.rockets+' R / '+e.bombs+' B');
  const rp=e.reload>0?1-e.reload/st.reload:1;
  UI.reloadBar.style.width=(rp*100)+'%';
  UI.reloadText.textContent=e.reload>0?'PRZEŁADOWANIE':'GOTOWE';
  UI.blue.textContent=score.blue;UI.red.textContent=score.red;
  const tt=Math.max(0,Math.ceil(roundTime));
  UI.timer.textContent=String(Math.floor(tt/60)).padStart(2,'0')+':'+String(tt%60).padStart(2,'0');
  UI.mission.textContent=mode==='capture'?'OPERACJA: PRZEŁAMANIE FRONTU · BILETY':'BITWA ZNISZCZENIA · LIMIT '+LIMIT();
  UI.blueTickets.style.width=(clamp(tickets.blue,0,100))+'%';
  UI.redTickets.style.width=(clamp(tickets.red,0,100))+'%';
  UI.blueTicketsTxt.textContent=Math.ceil(tickets.blue);
  UI.redTicketsTxt.textContent=Math.ceil(tickets.red);
  UI.zoneList.innerHTML=zones.map(z=>'<div class="z '+(z.owner||'neutral')+(z.contested?' fight':'')+'"><b>'+z.name+'</b><span>'+
    (z.contested?'⚔ WALKA':z.owner==='blue'?'◉ NIEBIESCY':z.owner==='red'?'◉ CZERWONI':'○ NEUTRALNY')+'</span>'+
    '<i style="width:'+(Math.abs(z.progress)*100)+'%"></i></div>').join('');
  UI.killfeed.innerHTML=feed.map(f=>'<div>'+f+'</div>').join('');
  drawRadar();
}
function render(){
  drawSky(gameTime);
  drawTerrain();
  drawProps(gameTime);
  drawZones();
  drawWrecks();
  drawEntities();
  drawDamageMarks();
  drawShots();
  drawTrajectory();
  drawParticles();
  flushDL();
  drawLabels();
  if(state==='menu')return;
  if(player&&player.alive){
    if(camMode===1&&player.kind==='plane')drawCockpit(player,gameTime);
    if(player.kind==='plane')speedLines(clamp((player.speed-60)/70,0,1),gameTime);
  }
  screenDamage(dmgFlash,crack);
  if(state!=='menu')drawReticle();
  updateHUD();
}
function frame(now){
  const dt=Math.min(.05,(now-lastTime)/1000||.016);lastTime=now;
  if(state!=='menu'&&state!=='paused'&&state!=='over')update(dt);else updateParticles(dt);
  render();requestAnimationFrame(frame);
}

/* ------------------------------- START --------------------------------- */
engineInit($('scene'));
renderGrid();renderDetail();renderProfile();
if(window.Preview)Preview.show(UI.preview,VEH_BY_ID[selected]);
requestAnimationFrame(frame);

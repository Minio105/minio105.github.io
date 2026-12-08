"use strict";

/* =======================================================================
   🎄 CHOINKA Z BOMBKAMI — sezonowy progres całego grudnia
   -----------------------------------------------------------------------
   Bombki wypadają przy dropach ze skrzynek i jako nagroda w minigrze
   „Śnieżki". Złożone bombki wieszamy na choince — każda daje +2% EXP,
   co 6 bombek +1% szansy na efekt broni, a progi 6/12/18/24 odblokowują
   nagrody. Wszystko to wirtualne nagrody w symulatorze.
   ======================================================================= */

const TREE_MAX = 24;
const TREE_TIERS = [
  {need:6,  icon:"🪙", name:"Skarbonka",    desc:"+25 000 monet i 3 min koniczyny"},
  {need:12, icon:"💎", name:"Diament",      desc:"+1 diament i skrzynka eventowa"},
  {need:18, icon:"🎲", name:"Fart",         desc:"+3 spiny i +60 EXP"},
  {need:24, icon:"🌟", name:"Gwiazda",      desc:"+500 000 monet, 3 diamenty, 5 spinów i darmowy event Mroźny"}
];
const TREE_COLORS = ["#ef4444","#ffd166","#4ade80","#38bdf8","#a855f7","#f472b6","#fb923c","#fde047"];

/* -------------------------- rejestracja treści -------------------------- */
(function registerTreeContent(){
  if(typeof MISSION_KINDS !== "undefined" && !MISSION_KINDS.ornament){
    MISSION_KINDS.ornament = {g:"easy", icon:"🎄", min:3, max:9, mult:1.3, on:"ornament",
      txt:n=>`Zbierz <b>${n}</b> ${plural(n,"bombkę","bombki","bombek")} na choinkę`};
  }
  if(typeof ACHIEVEMENTS !== "undefined" && !ACHIEVEMENTS.some(a=>a.id==="tree_first")){
    ACHIEVEMENTS.push(
      {id:"tree_first", icon:"🎄", name:"Pierwsza bombka", desc:"Zbierz pierwszą bombkę na choinkę.",
        target:1, prog:()=>numFrom(state.treeOrnaments), done:()=>numFrom(state.treeOrnaments)>=1,
        reward:{coins:10000}},
      {id:"tree_half", icon:"🎄", name:"Połowa choinki", desc:"Zawieś 12 bombek na choince.",
        target:12, prog:()=>numFrom(state.treePlaced), done:()=>numFrom(state.treePlaced)>=12,
        reward:{coins:75000}},
      {id:"tree_full", icon:"🌟", name:"Gwiazda choinki", desc:"Zawieś wszystkie 24 bombki.",
        target:24, prog:()=>numFrom(state.treePlaced), done:()=>numFrom(state.treePlaced)>=24,
        reward:{coins:250000}}
    );
  }
})();

/* ----------------------------- bonusy ---------------------------------- */
function treeExpMult(){ return 1 + Math.min(0.48, 0.02 * numFrom(state.treePlaced)); }
function treeFxLuck(){ return Math.min(0.04, 0.01 * Math.floor(numFrom(state.treePlaced) / 6)); }
function treeDropChance(){ return 0.18 + Math.min(0.12, 0.02 * Math.floor(numFrom(state.treePlaced) / 4)); }
function treePlaced(){ return Math.min(TREE_MAX, numFrom(state.treePlaced)); }
function treeLoose(){ return numFrom(state.treeLoose); }

/* ----------------------------- nagrody ---------------------------------- */
function treeSave(){
  markDirty();
  if(typeof save === "function") save({kind:"event"});
}
function treeAddOrnament(n, opts){
  n = Math.max(0, Math.floor(numFrom(n)));
  if(!n) return 0;
  opts = opts || {};
  const room = TREE_MAX - treePlaced();
  const loose = Math.min(n, Math.max(0, room - treeLoose()));
  if(loose <= 0) return 0;
  state.treeLoose = treeLoose() + loose;
  state.treeOrnaments = Math.max(numFrom(state.treeOrnaments), treePlaced() + treeLoose());
  if(typeof missionTrack === "function") missionTrack("ornament", loose);
  treeSave();
  renderTreeBadge();
  if(typeof currentView !== "undefined" && currentView === "tree") renderTree();
  if(!opts.silent){
    if(typeof sfxCoin === "function") sfxCoin();
    if(typeof toast === "function") toast("🎄 <b>Bombka!</b> Masz "+fmt(treeLoose())+" do zawieszenia na choince.","good");
  }
  if(typeof checkAchievements === "function") checkAchievements();
  return loose;
}
function treePlace(){
  if(treeLoose() <= 0){ if(typeof toast === "function") toast("🎄 Nie masz bombek do zawieszenia.","bad"); return; }
  if(treePlaced() >= TREE_MAX){ if(typeof toast === "function") toast("🌟 Choinka jest już pełna!","bad"); return; }
  state.treeLoose = treeLoose() - 1;
  state.treePlaced = treePlaced() + 1;
  if(typeof sfxCoin === "function") sfxCoin();
  if(typeof confetti === "function") confetti(["#ef4444","#4ade80","#ffd166"], 18);
  treeSave();
  renderTreeBadge(); renderTree();
  if(typeof journalAdd === "function") journalAdd("tree","🎄","Bombka na choince","Zawieszono bombkę",treePlaced()+" / "+TREE_MAX);
  if(typeof funComment === "function") funComment("tree","place");
  if(typeof checkAchievements === "function") checkAchievements();
  if(typeof toast === "function") toast("🎄 Bombka wisi! Choinka: <b>"+treePlaced()+" / "+TREE_MAX+"</b> · +2% EXP.","good");
}
function treeGrantTier(tier){
  const info = TREE_TIERS.find(t=>t.need===tier);
  if(!info) return;
  state.treeClaimed = (state.treeClaimed && typeof state.treeClaimed === "object" && !Array.isArray(state.treeClaimed)) ? state.treeClaimed : {};
  if(state.treeClaimed[tier]) return;
  state.treeClaimed[tier] = true;
  let txt = "";
  if(tier===6){
    const gain=25000;
    state.coins = numFrom(state.coins)+gain;
    state.stats.earned = numFrom(state.stats.earned)+gain;
    state.cloverUntil = Math.max(Date.now(),numFrom(state.cloverUntil))+3*60000;
    state.stats.clovers = numFrom(state.stats.clovers)+1;
    txt = "🪙 "+fmt(gain)+" i 🍀 3 minuty";
  } else if(tier===12){
    state.diamonds = numFrom(state.diamonds)+1;
    const c = (typeof CASES!=="undefined") ? CASES.find(x=>x.id==="ev_xmas") : null;
    if(c){
      state.caseStock = (state.caseStock && typeof state.caseStock === "object" && !Array.isArray(state.caseStock)) ? state.caseStock : {};
      state.caseStock[c.id] = numFrom(state.caseStock[c.id])+1;
    }
    txt = "💎 1 diament i 🎟️ skrzynka eventowa";
  } else if(tier===18){
    state.freeSpins = numFrom(state.freeSpins)+3;
    if(typeof addExp === "function") addExp(60,"tree_tier"); else state.exp = numFrom(state.exp)+60;
    txt = "🎲 3 spiny i +60 EXP";
  } else if(tier===24){
    const gain=500000;
    state.coins = numFrom(state.coins)+gain;
    state.stats.earned = numFrom(state.stats.earned)+gain;
    state.diamonds = numFrom(state.diamonds)+3;
    state.freeSpins = numFrom(state.freeSpins)+5;
    state.fxEvents = (state.fxEvents && typeof state.fxEvents === "object" && !Array.isArray(state.fxEvents)) ? state.fxEvents : {};
    state.fxEvents.frost = Math.max(Date.now(),numFrom(state.fxEvents.frost)) + (typeof FX_EVENT_DUR!=="undefined"?FX_EVENT_DUR:10*60000);
    txt = "🪙 "+fmt(gain)+" · 💎 3 · 🎲 5 · ❄️ event Mroźny";
  }
  if(typeof journalAdd === "function") journalAdd("tree","🌟","Nagroda choinki",info.name,txt);
  treeSave();
  renderTree();
  if(typeof confetti === "function") confetti(["#ffd166","#4ade80","#ffffff","#ef4444"],70);
  if(typeof sfxBell === "function") sfxBell(); else if(typeof sfxWin === "function") sfxWin("special");
  if(typeof toast === "function") toast("🌟 <b>Nagroda choinki:</b> "+txt,"good");
  if(typeof renderBalance === "function") renderBalance();
  if(typeof renderShop === "function") renderShop(true);
  if(typeof checkAchievements === "function") checkAchievements();
}

/* ------------------------------- UI ------------------------------------ */
function renderTreeBadge(){
  const b = document.getElementById("treeCount");
  if(!b) return;
  const n = treeLoose();
  b.textContent = n ? String(n) : "";
  b.style.display = n ? "" : "none";
  b.classList.toggle("ready", n>0);
}
function renderTree(){
  const el = document.getElementById("treeBody");
  if(!el) return;
  const placed = treePlaced(), loose = treeLoose(), pct = Math.round(100*placed/TREE_MAX);
  const bonusExp = Math.round((treeExpMult()-1)*100), bonusFx = Math.round(treeFxLuck()*1000)/10;
  const hint = document.getElementById("treeHint");
  if(hint) hint.textContent = loose>0 ? loose+" bombek do zawieszenia" : placed+" / "+TREE_MAX+" bombek na choince";
  const lights = [];
  for(let i=0;i<TREE_MAX;i++){
    lights.push('<span class="tree-light'+(i<placed?" on":"")+'" style="--c:'+TREE_COLORS[i%TREE_COLORS.length]+'"></span>');
  }
  const tiers = TREE_TIERS.map(t=>{
    const ready = placed>=t.need, claimed = !!state.treeClaimed[t.need];
    return '<div class="tree-tier'+(ready&&!claimed?" ready":"")+(claimed?" claimed":"")+'">'+
      '<span class="tt-ico">'+t.icon+'</span><b class="tt-name">'+esc(t.name)+'</b>'+
      '<span class="tt-need">'+t.need+' bombek</span><span class="tt-need">'+esc(t.desc)+'</span>'+
      (claimed ? '<button class="tb-btn" disabled>✔ odebrane</button>'
               : '<button class="btn" data-tree-claim="'+t.need+'"'+(ready?"":" disabled")+'>'+(ready?"Odbierz":"Zablokowane")+'</button>')+
      '</div>';
  }).join("");
  const grand = placed>=TREE_MAX
    ? '<div class="tree-grand done">🌟 <b>Wielka Gwiazda!</b> Choinka kompletna — wszystkie progi odblokowane.</div>'
    : '<div class="tree-grand">🌟 Zawieś <b>'+(TREE_MAX-placed)+'</b> bombek więcej, żeby odblokować Wielką Gwiazdę.</div>';
  el.innerHTML = '<div class="world-card tree-card'+(placed>0?" active":"")+'">'+
    '<div class="tree-top"><div><div class="wa-kicker">🎄 SEZON ŚWIĄTECZNY</div><h3>Choinka z bombkami</h3></div>'+
      '<span class="hc-badge">'+(placed>=TREE_MAX?"KOMPLETNA":"GRUDZIEŃ · 24 DNIA")+'</span></div>'+
    '<p class="muted">Bombki wypadają przy <b>otwieraniu skrzynek</b> i w minigrze <b>❄️ Śnieżki</b> (kasyno → arcade). '+
      'Kliknij „Wieszaj bombkę", żeby zawiesić jedną na choince. Każda daje trwale <b>+2% EXP</b>, '+
      'a co 6 bombek <b>+1% szansy na efekt broni</b>. Progi 6/12/18/24 dają dodatkowe nagrody.</p>'+
    '<div class="tree-toolbar">'+
      '<button class="btn primary" data-tree="place"'+(loose<=0||placed>=TREE_MAX?" disabled":"")+'>🎄 Wieszaj bombkę ('+loose+')</button>'+
      '<div class="tree-progress"><i style="width:'+pct+'%"></i></div>'+
      '<span class="advent-count">'+fmt(placed)+' / '+TREE_MAX+'</span>'+
    '</div>'+
    '<div class="tree-stats">'+
      '<span>Bombki do zawieszenia: <b>'+fmt(loose)+'</b></span>'+
      '<span>Bonus EXP: <b>+'+bonusExp+'%</b></span>'+
      '<span>Szansa na efekt: <b>+'+bonusFx+'%</b></span>'+
      '<span>Szansa na bombkę z dropu: <b>'+Math.round(treeDropChance()*100)+'%</b></span>'+
    '</div>'+
    '<div class="tree-stage"><div class="tree-glow"></div><span class="tree-star">🌟</span>'+
      '<span class="tree-emoji">'+(placed>=TREE_MAX?"🎄":"🌲")+'</span>'+
      '<div class="tree-lights">'+lights.join("")+'</div></div>'+
    '<h3 class="sub-title">🎁 Progi nagród</h3><div class="tree-tier-grid">'+tiers+'</div>'+grand+
    '</div>';
}

/* ------------------------------ zdarzenia ------------------------------ */
document.addEventListener("click", (e)=>{
  if(!e.target || !e.target.closest) return;
  const place = e.target.closest("[data-tree]");
  if(place){ treePlace(); return; }
  const claim = e.target.closest("[data-tree-claim]");
  if(claim){ treeGrantTier(Number(claim.dataset.treeClaim)); }
});

/* -------------------------------- start -------------------------------- */
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", ()=>{ renderTree(); renderTreeBadge(); });
else { renderTree(); renderTreeBadge(); }

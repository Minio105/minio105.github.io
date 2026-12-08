"use strict";

/* =======================================================================
   📜 DZIENNIK + MAPA CELÓW
   Timeline wydarzeń, przypinanie momentu i wizualna mapa postępu.
   ======================================================================= */
let journalFilter = "all";
const JOURNAL_FILTERS = [
  ["all","Wszystko"], ["drop","Dropy"], ["record","Rekordy"], ["boss","Bossowie"],
  ["battle","Bitwy"], ["arcade","Arcade"], ["flight","Lot"], ["rank","Rangi"], ["case","Skrzynki"], ["tree","Choinka"]
];

function journalAdd(type, icon, title, desc, extra){
  state.journal = state.journal || {events:[],pinned:null};
  if(!Array.isArray(state.journal.events)) state.journal.events=[];
  const e = {
    id: Date.now()+"_"+Math.random().toString(36).slice(2,7),
    ts: Date.now(), type: String(type||"other"), icon: icon||"✦",
    title: String(title||""), desc: String(desc||""), extra: extra||null
  };
  state.journal.events.unshift(e);
  state.journal.events = state.journal.events.slice(0,250);
  markDirty();
  return e;
}

function journalPin(id){
  state.journal = state.journal || {events:[],pinned:null};
  state.journal.pinned = state.journal.pinned && state.journal.pinned.id===id ? null :
    (state.journal.events.find(e=>e.id===id)||null);
  markDirty(); save();
  if(typeof renderStart==="function") renderStart();
  renderJournal();
}

function renderGoalMap(){
  const el = $("#goalMap"); if(!el) return;
  const ultra = CASES.filter(c=>c.ultra).reduce((a,c)=>a+numFrom(state.stats.cases&&state.stats.cases[c.id]),0);
  const seasonXP = numFrom(state.season && state.season.xp);
  const seasonDone = (typeof SEASON_TIERS!=="undefined") ? SEASON_TIERS.filter(t=>seasonXP>=numFrom(t.xp)).length : 0;
  const bossCount = (typeof BOSSES!=="undefined") ? BOSSES.length : 3;
  const goals = [
    {icon:"🎖️", name:"Ranga", cur:numFrom(state.rank), max:RANKS.length, color:"#ffd166"},
    {icon:"📖", name:"Album", cur:albumHave(), max:ALBUM_TOTAL, color:"#38bdf8"},
    {icon:"🌟", name:"Skrzynki ULTRA", cur:ultra, max:50, color:"#f472b6"},
    {icon:"⚔️", name:"Wygrane bitwy", cur:numFrom(state.stats.battleWins), max:1000, color:"#a7f3d0"},
    {icon:"👹", name:"Pokonani bossowie", cur:Object.keys(state.bossKills||{}).length, max:bossCount, color:"#ef4444"},
    {icon:"🎰", name:"Liga kasyna", cur:numFrom(state.casinoLeague&&state.casinoLeague.score), max:10000000, color:"#fbbf24"},
    {icon:"🕹️", name:"Gry arcade", cur:Object.keys(ARCADE_META).filter(g=>numFrom((state.arcade||{})[g]&&state.arcade[g].plays)>0).length, max:Object.keys(ARCADE_META).length, color:"#22d3ee"},
    {icon:"🎄", name:"Bombki na choince", cur:numFrom(state.treePlaced), max:24, color:"#4ade80"},
    {icon:"🏆", name:"Poziomy sezonu", cur:seasonDone, max:Math.max(1,typeof SEASON_TIERS!=="undefined"?SEASON_TIERS.length:1), color:"#c4b5fd"},
    {icon:"💎", name:"Diamenty", cur:numFrom(state.diamonds), max:1000, color:"#a855f7"}
  ];
  el.innerHTML=`<div class="goal-grid">${goals.map(g=>{
    const pct=Math.max(0,Math.min(100,Math.round(100*g.cur/Math.max(1,g.max))));
    return `<div class="goal-card${pct>=100?" done":""}">
      <div class="goal-top"><span class="goal-ico">${g.icon}</span><div><b>${g.name}</b><small>${fmtShort(g.cur)} / ${fmtShort(g.max)}</small></div><em>${pct}%</em></div>
      <div class="goal-bar"><i style="width:${pct}%;background:${g.color}"></i></div></div>`;
  }).join("")}</div>`;
}

function renderJournal(){
  const hint=$("#journalHint"), body=$("#journalBody"), filters=$("#journalFilters");
  if(!body) return;
  renderGoalMap();
  state.journal=state.journal||{events:[],pinned:null};
  const events=state.journal.events||[];
  if(hint) hint.textContent=`${fmt(events.length)} zapisanych momentów · kliknij 📌, żeby przypiąć wpis na Start`;
  if(filters) filters.innerHTML=JOURNAL_FILTERS.map(([k,label])=>`<button class="j-filter${journalFilter===k?" active":""}" data-j-filter="${k}">${label}</button>`).join("");
  const list=journalFilter==="all"?events:events.filter(e=>e.type===journalFilter);
  if(!list.length){ body.innerHTML=`<div class="journal-empty"><span>📜</span><b>Brak wpisów w tym filtrze</b><small>Rzadkie dropy, rekordy i wygrane zapisują się tutaj same.</small></div>`; return; }
  const pinned=state.journal.pinned&&state.journal.pinned.id;
  body.innerHTML=`<div class="journal-list">${list.map(e=>{
    const d=new Date(e.ts||Date.now());
    const time=d.toLocaleDateString("pl-PL",{day:"2-digit",month:"short"})+" · "+d.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"});
    return `<div class="j-entry${pinned===e.id?" pinned":""}">
      <span class="j-ico">${e.icon||"✦"}</span>
      <div class="j-main"><div class="j-head"><b>${esc(e.title)}</b><span>${time}</span></div>
        ${e.desc?`<div class="j-desc">${esc(e.desc)}</div>`:""}
        ${e.extra?`<div class="j-extra">${e.extra}</div>`:""}</div>
      <button class="j-pin" data-j-pin="${e.id}" title="Przypnij na Start" aria-label="Przypnij wpis">📌</button>
    </div>`;
  }).join("")}</div>`;
}

document.addEventListener("click",e=>{
  const f=e.target.closest("[data-j-filter]");
  if(f){ journalFilter=f.dataset.jFilter; renderJournal(); return; }
  const p=e.target.closest("[data-j-pin]");
  if(p){ journalPin(p.dataset.jPin); }
});

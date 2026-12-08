"use strict";

/* =======================================================================
   🎁 KALENDARZ ADWENTOWY — 24 okienka z nagrodami
   -----------------------------------------------------------------------
   Okienko dnia N jest dostępne 1–24 grudnia, gdy bieżący dzień miesiąca >= N.
   4 grudnia = 4 otwarte okienka. Nagrody można odebrać raz na rok
   (zapis w localStorage). Wszystko to wirtualne nagrody w symulatorze.
   ======================================================================= */

const ADVENT_KEY = "caseOpenerAdvent_v1";
let adventState = { year: new Date().getFullYear(), claimed: {} };

const ADVENT_REWARDS = [
  { icon:"🪙", name:"Drobniaki na start",        kind:"coins", amount:2500 },
  { icon:"🍀", name:"Koniczyna",                 kind:"clover", minutes:3 },
  { icon:"🪙", name:"Świąteczne kupony",         kind:"coins", amount:5000 },
  { icon:"📦", name:"Skrzynka Świąteczna",       kind:"case", caseId:"ev_xmas" },
  { icon:"✨", name:"Dawka doświadczenia",       kind:"exp", amount:10 },
  { icon:"🪙", name:"Monety z komina",           kind:"coins", amount:9000 },
  { icon:"🎄", name:"Broń Mikołaja",             kind:"weapon" },
  { icon:"🍀", name:"Długa koniczyna",           kind:"clover", minutes:5 },
  { icon:"💎", name:"Błyszczący diament",        kind:"diamond", amount:1 },
  { icon:"🪙", name:"Prezent od admina",         kind:"coins", amount:15000 },
  { icon:"🎟️", name:"Zapomniana skrzynka",       kind:"case", caseId:"ev_xmas" },
  { icon:"🎲", name:"Darmowe spiny",             kind:"spin", amount:2 },
  { icon:"🪙", name:"Worek monet",               kind:"coins", amount:25000 },
  { icon:"✨", name:"Podwójna nauka",            kind:"exp", amount:25 },
  { icon:"❄️", name:"Mroźna broń",               kind:"weapon" },
  { icon:"🍀", name:"Szczęście z choinki",       kind:"clover", minutes:8 },
  { icon:"🪙", name:"Złota bombka",              kind:"coins", amount:40000 },
  { icon:"🎁", name:"Skrzynka Mikołaja",         kind:"case", caseId:"ev_santa" },
  { icon:"💎", name:"Dwa diamenty",              kind:"diamond", amount:2 },
  { icon:"🪙", name:"Duży prezent",              kind:"coins", amount:75000 },
  { icon:"🎲", name:"Trzy spiny",                kind:"spin", amount:3 },
  { icon:"✨", name:"Doświadczenie mistrza",     kind:"exp", amount:50 },
  { icon:"🍀", name:"Koniczyna z Wigilii",       kind:"clover", minutes:12 },
  { icon:"🎄", name:"Wielki finał",              kind:"grand" }
];

function adventSeason(now){
  const d = new Date(now || Date.now());
  return d.getMonth() === 11 || (typeof xmasState !== "undefined" && xmasState.force === true);
}
function adventOpenCount(now){
  const d = new Date(now || Date.now());
  if(!adventSeason(now)) return 0;
  return Math.max(0, Math.min(24, d.getDate()));
}
function adventLoad(){
  try{
    const raw = localStorage.getItem(ADVENT_KEY);
    if(raw){
      const o = JSON.parse(raw);
      if(o && typeof o === "object" && !Array.isArray(o)){
        adventState.year = Number.isFinite(o.year) ? o.year : new Date().getFullYear();
        adventState.claimed = (o.claimed && typeof o.claimed === "object" && !Array.isArray(o.claimed)) ? o.claimed : {};
      }
    }
  }catch(e){}
  const year = new Date().getFullYear();
  if(adventState.year !== year){ adventState = { year, claimed: {} }; adventSave(); }
}
function adventSave(){
  try{ localStorage.setItem(ADVENT_KEY, JSON.stringify(adventState)); }catch(e){}
}
function adventReset(){
  try{ localStorage.removeItem(ADVENT_KEY); }catch(e){}
  adventState = { year: new Date().getFullYear(), claimed: {} };
  renderAdventPanel();
}

/* --------------------------- nagrody --------------------------- */
function adventCoins(amount){
  state.coins += amount;
  state.stats.earned = numFrom(state.stats.earned) + amount;
  if(typeof renderBalance === "function") renderBalance();
  return "🪙 <b>" + fmt(amount) + "</b> monet";
}
function adventCase(caseId){
  const c = (typeof CASES !== "undefined") ? CASES.find(x => x.id === caseId) : null;
  if(!c) return adventCoins(5000);
  state.caseStock = (state.caseStock && typeof state.caseStock === "object" && !Array.isArray(state.caseStock)) ? state.caseStock : {};
  state.caseStock[c.id] = numFrom(state.caseStock[c.id]) + 1;
  if(typeof renderShop === "function") renderShop(true);
  if(typeof renderBots === "function") renderBots();
  return c.icon + " <b>" + esc(c.name) + "</b> — limitowana skrzynka w zapasie";
}
function adventApply(day){
  const r = ADVENT_REWARDS[day - 1];
  if(!r) return "nic";
  switch(r.kind){
    case "coins": return adventCoins(r.amount);
    case "clover": {
      const ms = r.minutes * 60000;
      state.cloverUntil = Math.max(Date.now(), numFrom(state.cloverUntil)) + ms;
      state.stats.clovers = numFrom(state.stats.clovers) + 1;
      if(typeof updateClover === "function") updateClover();
      if(typeof sfxClover === "function") sfxClover();
      return "🍀 <b>" + r.minutes + " min</b> koniczyny";
    }
    case "exp":
      if(typeof addExp === "function") addExp(r.amount, "advent");
      return "✨ <b>+" + r.amount + "</b> EXP";
    case "diamond":
      state.diamonds = numFrom(state.diamonds) + r.amount;
      return "💎 <b>" + r.amount + "</b> diament(y)";
    case "spin":
      state.freeSpins = numFrom(state.freeSpins) + r.amount;
      if(typeof currentView !== "undefined" && currentView === "casino" && typeof renderCoinflip === "function") renderCoinflip();
      return "🎲 <b>" + r.amount + "</b> darmowe spiny w coinflipie";
    case "case": return adventCase(r.caseId);
    case "weapon":
      return (typeof xmasGiftWeapon === "function")
        ? xmasGiftWeapon()
        : adventCoins(15000);
    case "grand": {
      const coins = adventCoins(250000);
      const c = adventCase("ev_santa");
      const w = (typeof xmasGiftWeapon === "function") ? xmasGiftWeapon() : "";
      return coins + "<br>" + c + (w ? "<br>" + w : "");
    }
    default: return adventCoins(1000);
  }
}
function adventClaim(day, quiet){
  day = Number(day) | 0;
  if(!adventSeason() || day < 1 || day > 24) return;
  if(day > adventOpenCount()){
    if(!quiet && typeof sfxErr === "function") sfxErr();
    if(!quiet) toast("🔒 To okienko otworzy się <b>" + day + " grudnia</b>.", "bad");
    return;
  }
  if(adventState.claimed[day]){
    if(!quiet && typeof sfxErr === "function") sfxErr();
    if(!quiet) toast("🎁 Okienko <b>" + day + "</b> jest już odebrane.", "bad");
    return;
  }
  const text = adventApply(day);
  adventState.claimed[day] = true;
  adventSave();
  markDirty();
  if(typeof save === "function") save({ kind: "event" });
  renderAdventPanel();
  if(!quiet){
    if(typeof confetti === "function") confetti(["#ef4444", "#22c55e", "#ffd700", "#ffffff"], 30);
    if(typeof sfxWin === "function") sfxWin("special");
    toast("🎁 <b>Adwent · dzień " + day + "</b><br>" + text, "good");
  }
  if(typeof checkAchievements === "function") checkAchievements();
}

/* --------------------------- panel --------------------------- */
function renderAdventPanel(now){
  const el = document.getElementById("adventPanel");
  if(!el) return;
  now = now || Date.now();
  const active = adventSeason(now);
  const open = adventOpenCount(now);
  const claimed = adventState.claimed || {};
  let ready = 0;
  for(let d = 1; d <= open; d++) if(!claimed[d]) ready++;

  let nextTxt = "wszystkie okienka otwarte";
  if(active && open < 24){
    const next = new Date(new Date(now).getFullYear(), 11, open + 1).getTime();
    const left = Math.max(0, next - now);
    nextTxt = typeof weMmss === "function" ? weMmss(left) : Math.ceil(left / 1000) + " s";
  }else if(!active){
    nextTxt = "wraca 1 grudnia";
  }

  const doors = ADVENT_REWARDS.map((r, i) => {
    const day = i + 1;
    const isClaimed = !!claimed[day];
    const locked = !active || day > open;
    const cls = isClaimed ? "claimed" : locked ? "locked" : "ready";
    const icon = isClaimed ? "✔" : locked ? "🔒" : r.icon;
    return '<button class="advent-door ' + cls + '" type="button" data-advent-day="' + day + '"' +
      (locked || isClaimed ? " disabled" : "") +
      ' aria-label="Dzień ' + day + ': ' + esc(r.name) + (isClaimed ? " — odebrane" : locked ? " — zamknięte" : " — dostępne") + '">' +
      '<span class="ad-day">' + day + '</span>' +
      '<span class="ad-ico">' + icon + '</span>' +
      '<span class="ad-name">' + esc(r.name) + '</span>' +
      '</button>';
  }).join("");

  el.innerHTML = '<div class="world-card advent-card' + (active ? " active" : "") + '">' +
    '<div class="hc-head"><div><div class="wa-kicker">🎁 KALENDARZ ADWENTOWY</div><h3>24 dni, 24 prezenty</h3></div>' +
      '<span class="hc-badge">' + (active ? (open + " / 24 OTWARTE") : "SEZON OD 1 GRUDNIA") + '</span></div>' +
    '<p class="muted">Każdego dnia od 1 do 24 grudnia otwiera się jedno okienko z nagrodą — monety, koniczyna, EXP, diamenty, darmowe spiny, ' +
      '<b>limitowane skrzynki</b> i wyjątkowa broń. Dziś możesz odebrać <b>' + ready + '</b> z <b>' + open + '</b> dostępnych. ' +
      'Następne okienko za <b>' + nextTxt + '</b>.</p>' +
    '<div class="advent-toolbar">' +
      '<button class="btn gold" data-advent-all="1"' + (ready > 0 ? "" : " disabled") + '>🧹 Odbierz dostępne (' + ready + ')</button>' +
      '<span class="advent-progress"><i style="width:' + Math.round((Object.keys(claimed).length / 24) * 100) + '%"></i></span>' +
      '<span class="advent-count">Odebrane: <b>' + Object.keys(claimed).length + ' / 24</b></span>' +
    '</div>' +
    '<div class="advent-grid">' + doors + '</div>' +
    '</div>';
}

/* --------------------------- start modułu --------------------------- */
adventLoad();
renderAdventPanel();

setInterval(() => {
  if(typeof currentView !== "undefined" && currentView === "events") renderAdventPanel();
}, 5000);

document.addEventListener("click", (e) => {
  if(!e.target || !e.target.closest) return;
  const door = e.target.closest("[data-advent-day]");
  if(door){ adventClaim(door.dataset.adventDay); return; }
  if(e.target.closest("[data-advent-all]")){
    const open = adventOpenCount();
    let n = 0;
    for(let d = 1; d <= open; d++){
      if(!adventState.claimed[d]){ adventClaim(d, true); n++; }
    }
    if(n > 0){
      if(typeof confetti === "function") confetti(["#ef4444", "#22c55e", "#ffd700"], 36);
      if(typeof sfxWin === "function") sfxWin("special");
      toast("🎁 Odebrano <b>" + n + "</b> świątecznych okienek!", "good");
      if(typeof save === "function") save({ kind: "event" });
    }
    renderAdventPanel();
    return;
  }
  if(e.target.closest("#startAdvent")){
    if(typeof switchView === "function") switchView("events");
    setTimeout(() => {
      const panel = document.getElementById("adventPanel");
      if(panel) panel.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }
});

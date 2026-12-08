"use strict";

/* =======================================================================
   🎄 SEZON ŚWIĄTECZNY — CAŁY GRUDZIEŃ
   -----------------------------------------------------------------------
   Śnieg w tle,🎅 Mikołaj przelatujący nad grą i klikalny prezent:
   monety / limitowana skrzynka / limitowana broń. Działa od 1 do 31
   grudnia czasu lokalnego. Wszystko to grafika CSS i emoji — zero
   cudzych assetów, zero prawdziwych pieniędzy.
   ======================================================================= */

const XMAS_STORE_KEY = "caseOpenerXmas_v1";
const XMAS_COOLDOWN_MS = 45000;      // Mikołaj odpoczywa 45 s po prezentcie
const XMAS_DAILY_LIMIT = 6;          // limit prezentów na jeden dzień

let xmasState = { on: true, force: false, nextGiftAt: 0, byDate: {}, last: null };
let xmasRoot = null;
let xmasBubbleTimer = 0;

/* 🎅 Co mówi Mikołaj po kliknięciu. */
const XMAS_SANTA_LINES = [
  "Ho ho ho! 🎅",
  "Wesołych Świąt! 🎄",
  "Masz prezent! 🎁",
  "Zimowa niespodzianka! ❄️",
  "Grudniowa magia! ✨",
  "Śnieżny uśmiech! 😊"
];
const XMAS_SANTA_REST = [
  "Hoho! Chwila oddechu… 🛷",
  "Sanie jeszcze się rozgrzewają! ⏳",
  "Zaraz z powrotem! 🎅"
];
const XMAS_SANTA_DONE = [
  "Dziś prezenty się skończyły… do jutra! 🌙",
  "Worek pusty, Mikołaj zmęczony! 🎁"
];

function xmasSeason(now){ return new Date(now || Date.now()).getMonth() === 11; }
function xmasEnabled(){ return xmasState.on !== false && (xmasState.force === true || xmasSeason(Date.now())); }
function xmasDateKey(ts){
  const d = new Date(ts || Date.now());
  return String(d.getFullYear()) + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function xmasLoad(){
  try{
    const raw = localStorage.getItem(XMAS_STORE_KEY);
    if(raw){
      const o = JSON.parse(raw);
      if(o && typeof o === "object" && !Array.isArray(o)){
        xmasState.on = o.on !== false;
        xmasState.force = !!o.force;
        xmasState.nextGiftAt = Number.isFinite(o.nextGiftAt) ? o.nextGiftAt : 0;
        xmasState.byDate = (o.byDate && typeof o.byDate === "object" && !Array.isArray(o.byDate)) ? o.byDate : {};
        xmasState.last = o.last || null;
      }
    }
  }catch(e){}
}
function xmasSave(){
  try{ localStorage.setItem(XMAS_STORE_KEY, JSON.stringify(xmasState)); }catch(e){}
}
function xmasReset(){
  try{ localStorage.removeItem(XMAS_STORE_KEY); }catch(e){}
  xmasState = { on: true, force: false, nextGiftAt: 0, byDate: {}, last: null };
  if(xmasRoot){ xmasRoot.remove(); xmasRoot = null; }
  document.body.classList.remove("xmas-season", "xmas-skin");
  if(typeof adventReset === "function") adventReset();
  renderXmasPanel();
  xmasSync();
}

/* --------------------------- warstwa wizualna --------------------------- */
function xmasBuild(){
  if(xmasRoot) return;
  xmasRoot = document.createElement("div");
  xmasRoot.id = "xmasFx";
  xmasRoot.innerHTML =
    '<div class="xmas-snow" id="xmasSnow" aria-hidden="true"></div>' +
    '<button class="xmas-santa" id="xmasSanta" type="button" aria-label="Kliknij Mikołaja po świąteczny prezent" title="🎁 Kliknij Mikołaja po prezent">' +
      '<span class="xs-bubble" id="xmasBubble" aria-live="polite"></span>' +
      '<span class="xs-spark">✨</span><span class="xs-sleigh">🛷</span>' +
      '<span class="xs-body">🎅</span><span class="xs-bag">🎁</span>' +
    '</button>';
  document.body.appendChild(xmasRoot);

  const snow = xmasRoot.querySelector("#xmasSnow");
  const count = (typeof state !== "undefined" && state.perfMode) ? 20 : 70;
  let html = "";
  for(let i = 0; i < count; i++){
    const size = 9 + Math.random() * 17;
    const dur = 9 + Math.random() * 13;
    const delay = -Math.random() * 22;
    const drift = (Math.random() * 2 - 1) * 90;
    html += '<i class="xmas-flake" style="--x:' + (Math.random() * 100).toFixed(2) + '%;' +
      '--s:' + size.toFixed(1) + 'px;--dur:' + dur.toFixed(1) + 's;--d:' + delay.toFixed(1) + 's;' +
      '--drift:' + drift.toFixed(0) + 'px;--o:' + (0.35 + Math.random() * 0.6).toFixed(2) + '">❄</i>';
  }
  if(snow) snow.innerHTML = html;

  const santa = xmasRoot.querySelector("#xmasSanta");
  if(santa){
    santa.style.setProperty("--fly", (22 + Math.random() * 12).toFixed(1) + "s");
    santa.style.animationDelay = (-Math.random() * 20).toFixed(1) + "s";
    santa.style.setProperty("--y", (10 + Math.random() * 10).toFixed(1) + "vh");
    santa.addEventListener("click", xmasGiftClick);
  }
}
function xmasSync(){
  /* 🎄 Motyw ŚWIĄTECZNY trwa cały grudzień niezależnie od śniegu i Mikołaja —
     przełącznik w panelu wyłącza tylko efekty w tle, nie wygląd gry. */
  const season = xmasSeason(Date.now());
  document.body.classList.toggle("xmas-skin", season || xmasState.force === true);

  const on = xmasEnabled();
  if(on){
    xmasBuild();
    if(xmasRoot) xmasRoot.classList.add("on");
    document.body.classList.add("xmas-season");
  }else{
    if(xmasRoot) xmasRoot.classList.remove("on");
    document.body.classList.remove("xmas-season");
  }
}

/* --------------------------- prezenty --------------------------- */
function xmasGiftCoins(){
  const gain = Math.max(4000, Math.min(400000,
    Math.round(numFrom(state.coins) * 0.01) + Math.floor(Math.random() * 16000)));
  state.coins += gain;
  state.stats.earned = numFrom(state.stats.earned) + gain;
  markDirty();
  if(typeof save === "function") save({ kind: "event" });
  if(typeof renderBalance === "function") renderBalance();
  return "🪙 <b>" + fmt(gain) + "</b> monet";
}
function xmasGiftCase(){
  const a = (typeof CASES !== "undefined") ? CASES.find(c => c.id === "ev_xmas") : null;
  const b = (typeof CASES !== "undefined") ? CASES.find(c => c.id === "ev_santa") : null;
  const c = Math.random() < 0.6 ? (a || b) : (b || a);
  if(!c) return xmasGiftCoins();
  state.caseStock = (state.caseStock && typeof state.caseStock === "object" && !Array.isArray(state.caseStock)) ? state.caseStock : {};
  state.caseStock[c.id] = numFrom(state.caseStock[c.id]) + 1;
  markDirty();
  if(typeof save === "function") save({ kind: "event" });
  if(typeof renderShop === "function") renderShop(true);
  if(typeof renderBots === "function") renderBots();
  return c.icon + " <b>" + esc(c.name) + "</b> — limitowana skrzynka w zapasie (zakładka Skrzynki)";
}
function xmasGiftWeapon(){
  const c = (typeof CASES !== "undefined") ? (CASES.find(x => x.id === "ev_santa") || CASES.find(x => x.id === "ev_xmas")) : null;
  if(!c || !c.items || !c.items.covert) return xmasGiftCoins();
  const forced = pick(c.items.covert);
  const it = makeItem(c, "covert", forced);
  const fx = (typeof EVENT_FX_BY_ID !== "undefined") ? EVENT_FX_BY_ID.xmas : null;
  it.fx = "xmas";
  it.value = Math.round(itemValue(c, "covert", forced[0] + "|" + forced[1]) * valueBoost() * (fx ? fx.mult : 1));
  it.giftXmas = true;
  addToInv(it);
  if(typeof currentView !== "undefined" && currentView === "inv" && typeof renderInv === "function") renderInv();
  return "🎄 <b>" + esc(it.w) + " | " + esc(it.n) + "</b> — limitowana broń z efektem ❄ Świątecznym (ekwipunek)";
}
function xmasSay(text){
  const bubble = xmasRoot ? xmasRoot.querySelector("#xmasBubble") : null;
  if(!bubble) return;
  bubble.textContent = text;
  bubble.classList.remove("show");
  void bubble.offsetWidth;          // wymuszenie restartu animacji
  bubble.classList.add("show");
  if(xmasBubbleTimer) clearTimeout(xmasBubbleTimer);
  xmasBubbleTimer = setTimeout(() => { bubble.classList.remove("show"); }, 2600);
}
function xmasGiftClick(){
  if(!xmasEnabled()) return;
  const now = Date.now();
  const left = numFrom(xmasState.nextGiftAt) - now;
  if(left > 0){
    xmasSay(pick(XMAS_SANTA_REST));
    const txt = typeof weMmss === "function" ? weMmss(left) : Math.ceil(left / 1000) + " s";
    toast("🎅 Mikołaj właśnie odpoczywa. Następny prezent za <b>" + txt + "</b>.", "bad");
    return;
  }
  const day = xmasDateKey(now);
  const given = numFrom(xmasState.byDate[day]);
  if(given >= XMAS_DAILY_LIMIT){
    xmasSay(pick(XMAS_SANTA_DONE));
    toast("🎁 Dziś Mikołaj rozdał już wszystkie prezenty. Wróć jutro!", "bad");
    return;
  }
  xmasSay(pick(XMAS_SANTA_LINES));
  const roll = Math.random();
  const text = roll < 0.50 ? xmasGiftCoins() : roll < 0.80 ? xmasGiftCase() : xmasGiftWeapon();
  xmasState.byDate[day] = given + 1;
  xmasState.nextGiftAt = now + XMAS_COOLDOWN_MS;
  xmasState.last = { at: now, day, text };
  xmasSave();
  renderXmasPanel(now);
  if(typeof confetti === "function") confetti(["#ef4444", "#22c55e", "#ffd700", "#ffffff"], 34);
  if(typeof sfxWin === "function") sfxWin("special");
  toast("🎅 <b>Prezent od Mikołaja!</b><br>" + text, "good");
  if(typeof checkAchievements === "function") checkAchievements();
}

/* --------------------------- panel w zakładce Eventy --------------------------- */
function renderXmasPanel(now){
  const el = document.getElementById("xmasPanel");
  if(!el) return;
  now = now || Date.now();
  const season = xmasSeason(now);
  const on = xmasEnabled();
  const day = xmasDateKey(now);
  const given = numFrom(xmasState.byDate[day]);
  const left = Math.max(0, numFrom(xmasState.nextGiftAt) - now);
  const leftTxt = left > 0 ? (typeof weMmss === "function" ? weMmss(left) : Math.ceil(left / 1000) + " s") : "możesz kliknąć!";
  const status = !season && !xmasState.force ? "SEZON OD 1 GRUDNIA" : (on ? "AKTYWNE DO 31 GRUDNIA" : "WYŁĄCZONE");
  const toggleTxt = season
    ? (xmasState.on === false ? "▶ Włącz śnieg i Mikołaja" : "⏸ Wyłącz śnieg i Mikołaja")
    : (xmasState.force ? "⏸ Wyłącz próbny tryb" : "🎄 Włącz próbnie (poza grudniem)");
  el.innerHTML = '<div class="world-card xmas-card' + (on ? " active" : "") + '">' +
    '<div class="hc-head"><div><div class="wa-kicker">🎄 SEZON ŚWIĄTECZNY</div><h3>Śnieg, Mikołaj i prezenty</h3></div>' +
      '<span class="hc-badge">' + status + '</span></div>' +
    '<p class="muted">Przez <b>cały grudzień</b> w tle gry pada śnieg, a co kilkanaście sekund przelatuje ' +
      '<b>🎅 Mikołaj</b>. Kliknij go — podaruje ci losowo <b>🪙 monety</b>, <b>🎟️ limitowaną skrzynkę</b> ' +
      'albo <b>🎄 limitowaną broń</b> z efektem Świątecznym. Prezentów jest '+ XMAS_DAILY_LIMIT + ' dziennie, ' +
      'a Mikołaj odpoczywa ' + Math.round(XMAS_COOLDOWN_MS / 1000) + ' s po każdym.</p>' +
    '<div class="xmas-stats">' +
      '<span>Prezenty dziś: <b>' + given + " / " + XMAS_DAILY_LIMIT + '</b></span>' +
      '<span>Następny: <b>' + leftTxt + '</b></span>' +
      '<span>Ostatni: <b>' + (xmasState.last ? esc(String(xmasState.last.text).replace(/<[^>]+>/g, "")) : "—") + '</b></span>' +
    '</div>' +
    '<div class="xmas-legend"><span>🎅 klikalny Mikołaj</span><span>❄️ śnieg w tle</span><span>🎁 3 rodzaje prezentów</span></div>' +
    '<button class="btn ghost xmas-toggle" data-xmas-toggle="1">' + toggleTxt + '</button>' +
    '</div>';
}

/* --------------------------- start modułu --------------------------- */
xmasLoad();
xmasSync();
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => renderXmasPanel());
else renderXmasPanel();

setInterval(() => {
  xmasSync();
  if(typeof currentView !== "undefined" && currentView === "events") renderXmasPanel();
}, 2000);

document.addEventListener("click", (e) => {
  const btn = e.target && e.target.closest ? e.target.closest("[data-xmas-toggle]") : null;
  if(!btn) return;
  if(xmasSeason(Date.now())){
    xmasState.on = xmasState.on === false ? true : false;
  }else{
    xmasState.force = !xmasState.force;
  }
  xmasSave();
  xmasSync();
  renderXmasPanel();
  if(typeof sfxCoin === "function") sfxCoin();
});

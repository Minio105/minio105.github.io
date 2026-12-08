"use strict";

/* =======================================================================
   🌍 EVENTY ŚWIATA + ✨ MINI EVENTY + 👑 ADMIN ABUSE W ŚWIĘTA
   -----------------------------------------------------------------------
   Losowe eventy włączają się same co 18–42 min i dają bonusy do dropów,
   sprzedaży albo wartości przedmiotów. Mini eventy wpadają co 3–8 min
   i dają drobiazgi: koniczynę, kilka monet, EXP albo uszkodzoną skrzynkę.
   W polskie święta (16:00–19:00) uruchamia się ADMIN ABUSE: dodatkowe
   monety, darmowe skrzynki i wszystkie efekty eventowe.
   ======================================================================= */

const WORLD_EVENT_KEY = "caseOpenerWorldEvents_v1";
const WE_MIN = 60 * 1000;
const WE_TICK_MS = 5000;
const WE_FIRST_DELAY = 45 * 1000;
const WE_GAP_MIN = 18 * WE_MIN;
const WE_GAP_MAX = 42 * WE_MIN;

const FIXED_HOLIDAYS = {
  "01-01": "Nowy Rok",
  "01-06": "Trzech Króli",
  "02-14": "Walentynki",
  "04-01": "Prima Aprilis",
  "05-01": "Majówka",
  "05-03": "Święto Konstytucji 3 Maja",
  "06-01": "Dzień Dziecka",
  "08-15": "Wniebowzięcie NMP",
  "10-31": "Halloween",
  "11-01": "Wszystkich Świętych",
  "11-11": "Święto Niepodległości",
  "12-06": "Mikołajki",
  "12-24": "Wigilia",
  "12-25": "Boże Narodzenie",
  "12-26": "Drugi dzień świąt",
  "12-31": "Sylwester"
};

const WORLD_EVENTS = [
  {
    id: "gold_rush", name: "Złota Gorączka", icon: "🪙", color: "#ffd700",
    desc: "Rynek płaci premium — każdy sprzedany skin jest wart więcej.",
    short: "+25% wartości sprzedaży",
    sell: 0.25, weight: 3, dur: 30 * WE_MIN, party: true
  },
  {
    id: "fx_storm", name: "Burza Efektów", icon: "✨", color: "#38e08a",
    desc: "Efekty na broniach sypią się jak confetti, a eventowe wykończenia wracają do puli.",
    short: "+10% szansy na efekt · eventowe efekty",
    luck: 0.10, fx: ["neon", "gold", "diamond", "xmas", "hallow", "ny", "easter"],
    weight: 3, dur: 25 * WE_MIN
  },
  {
    id: "lucky_hour", name: "Godzina Szczęścia", icon: "🍀", color: "#45e6ff",
    desc: "Wszystko układa się po Twojej myśli — więcej efektów i cenniejsze dropy.",
    short: "+6% luck · +10% wartości",
    luck: 0.06, value: 0.10, weight: 2, dur: 30 * WE_MIN
  },
  {
    id: "value_boom", name: "Boom Cenowy", icon: "📈", color: "#ff8a1e",
    desc: "Ceny skinów wystrzeliły. Każdy przedmiot ma wyższą wartość bazową.",
    short: "+20% wartości przedmiotów",
    value: 0.20, weight: 2, dur: 25 * WE_MIN
  },
  {
    id: "event_night", name: "Noc Eventowych Efektów", icon: "🎆", color: "#a855f7",
    desc: "Limitowane efekty eventowe pojawiają się na broniach.",
    short: "eventowe efekty · +5% luck",
    luck: 0.05, fx: ["xmas", "hallow", "ny", "easter"],
    weight: 2, dur: 35 * WE_MIN
  },
  {
    id: "chaos", name: "Chaos Losu", icon: "🌀", color: "#f472b6",
    desc: "Los postanowił kręcić gałkami. Krótki, ale bardzo mocny event.",
    short: "+35% sprzedaży · +15% wartości · +10% luck",
    sell: 0.35, value: 0.15, luck: 0.10,
    fx: ["xmas", "hallow", "ny", "easter"],
    weight: 1, dur: 20 * WE_MIN, party: true
  },
  {
    id: "sniper_mode", name: "Tryb Snajpera", icon: "🎯", color: "#fb7185",
    desc: "Celownik na rzadkie dropy. Efekty premium wpadają częściej.",
    short: "+12% luck · +10% wartości · efekty premium",
    luck: 0.12, value: 0.10,
    fx: ["diamond", "rainbow", "cosmic"],
    weight: 2, dur: 20 * WE_MIN
  },
  {
    id: "market_fever", name: "Gorączka Rynku", icon: "📈", color: "#22c55e",
    desc: "Kupcy płacą jak szaleni — sprzedaż i wartość rosną jednocześnie.",
    short: "+30% sprzedaży · +12% wartości",
    sell: 0.30, value: 0.12, weight: 2, dur: 25 * WE_MIN, party: true
  },
  {
    id: "album_fever", name: "Gorączka Albumów", icon: "📖", color: "#38bdf8",
    desc: "Każdy skin ma dziś większą szansę być unikatem.",
    short: "+8% luck · +15% wartości · efekty klasyczne",
    luck: 0.08, value: 0.15,
    fx: ["neon", "gold", "diamond"],
    weight: 2, dur: 25 * WE_MIN
  },
  {
    id: "clover_rain", name: "Deszcz Koniczyny", icon: "🍀", color: "#4ade80",
    desc: "Szczęście wisi w powietrzu — częstsze błyski i lepsze wartości.",
    short: "+15% luck · +5% wartości",
    luck: 0.15, value: 0.05,
    fx: ["neon", "xmas", "gold"],
    weight: 2, dur: 20 * WE_MIN
  },
  {
    id: "midnight_glow", name: "Północny Błysk", icon: "🌙", color: "#818cf8",
    desc: "Krótki, ale potężny event z efektami z nowej nocy.",
    short: "+9% luck · +18% wartości · efekty nocne",
    luck: 0.09, value: 0.18,
    fx: ["ny", "cosmic", "rainbow"],
    weight: 1, dur: 15 * WE_MIN
  },
  {
    id: "brainrot", name: "Inwazja Brainrotu", icon: "🧠", color: "#a855f7",
    desc: "Internetowy absurd wchodzi do serwera. Odbierz limitowaną skrzynkę i trochę szczęścia — bez cudzych grafik i dźwięków.",
    short: "+5% luck · limitowana skrzynka Bębna Sahura",
    luck: 0.05, weight: 1, dur: 20 * WE_MIN, party: true
  },
  {
    id: "brain67", name: "Sześć-Siedem", icon: "🔢", color: "#22d3ee",
    desc: "Liczba bez sensu, ale szczęście rośnie. Limitowana skrzynka 67 czeka na odbiór.",
    short: "+7% luck · limitowana skrzynka 67",
    luck: 0.07, weight: 1, dur: 15 * WE_MIN
  },
  {
    id: "brain_sigma", name: "Tryb Sigmy", icon: "🐺", color: "#94a3b8",
    desc: "Samotny wilk najlepiej sprzedaje skiny. Trochę więcej wartości i skrzynka Sahura.",
    short: "+10% wartości · limitowana skrzynka Sahura",
    value: 0.10, weight: 1, dur: 20 * WE_MIN
  },
  {
    id: "brain_ohio", name: "Ohio Raid", icon: "🌀", color: "#f97316",
    desc: "Chaos z innego stanu. Kupcy płacą więcej, a w zapasie ląduje skrzynka 67.",
    short: "+12% sprzedaży · limitowana skrzynka 67",
    sell: 0.12, weight: 1, dur: 18 * WE_MIN, party: true
  },
  {
    id: "chill", name: "Chill Session", icon: "🎧", color: "#45e6ff",
    desc: "Spokojny rytm, miękkie światło i drobny bonus. Żadnego basu, żadnego chaosu — tylko wyluzowana muzyka.",
    short: "+8% wartości · +4% luck · chill muzyka",
    value: 0.08, luck: 0.04, weight: 2, dur: 25 * WE_MIN, chill: true
  },
  {
    id: "cosmos", name: "Kosmos: Ziemia", icon: "🌍", color: "#38bdf8",
    desc: "Niebieska planeta rozświetla serwer. Spokojny luck i równy zwrot, a z nieba spadają meteory.",
    short: "Ziemia · +6% luck · +4% wartości · meteory",
    luck: 0.06, value: 0.04, sell: 0.00, weight: 2, dur: 30 * WE_MIN, cosmic: true, planetId:"terra"
  },
  {
    id: "cosmos_mars", name: "Kosmos: Mars", icon: "🔴", color: "#ef4444",
    desc: "Czerwony pył nad serwerem podbija wartość skinów. Meteorytów nikt nie liczy.",
    short: "Mars · +10% wartości · +4% sprzedaży · meteory",
    luck: 0.02, value: 0.10, sell: 0.04, weight: 2, dur: 30 * WE_MIN, cosmic: true, planetId:"mars"
  },
  {
    id: "cosmos_jupiter", name: "Kosmos: Jowisz", icon: "🪐", color: "#f59e0b",
    desc: "Gazowy olbrzym handluje lepiej niż niejeden bot. Nad głową lecą meteory.",
    short: "Jowisz · +10% sprzedaży · meteory",
    luck: 0.03, value: 0.06, sell: 0.10, weight: 2, dur: 30 * WE_MIN, cosmic: true, planetId:"jupiter"
  },
  {
    id: "cosmos_saturn", name: "Kosmos: Saturn", icon: "🪐", color: "#fde68a",
    desc: "Pierścienie Saturna kręcą szczęściem. Dosłownie. W tle deszcz meteorytów.",
    short: "Saturn · +10% luck · meteory",
    luck: 0.10, value: 0.02, sell: 0.02, weight: 2, dur: 30 * WE_MIN, cosmic: true, planetId:"saturn"
  },
  {
    id: "cosmos_neptune", name: "Kosmos: Neptun", icon: "🔵", color: "#22d3ee",
    desc: "Niebieski gigant daje wszystkiego po trochu, a niebo przecinają meteory.",
    short: "Neptun · zbalansowany bonus · meteory",
    luck: 0.05, value: 0.08, sell: 0.05, weight: 2, dur: 30 * WE_MIN, cosmic: true, planetId:"neptune"
  },
  {
    id: "penguin_invasion", name: "Inwazja Pingwinów", icon: "🐧", color: "#67e8f9",
    desc: "Pingwiny przejęły serwer i komentują każdy drop. Nikt nie wie, skąd przyszły.",
    short: "+3% luck · 🐧",
    luck: 0.03, weight: 2, dur: 20 * WE_MIN, party: true
  },
  /* 🎄 EVENTY ŚWIĄTECZNE — aktywne w grudniu, z śniegiem i Mikołajem w tle. */
  {
    id: "xmas_snow", name: "Śnieżna Noc", icon: "❄️", color: "#bae6fd",
    desc: "Za oknem sypie śnieg, a efekty świąteczne wpadają częściej. Idealny moment na zimowe dropy.",
    short: "+6% luck · +8% wartości · efekt 🎄",
    luck: 0.06, value: 0.08, fx: ["xmas"], weight: 3, dur: 25 * WE_MIN, xmas: true
  },
  {
    id: "santa_flight", name: "Lot Mikołaja", icon: "🎅", color: "#ef4444",
    desc: "Mikołaj przelatuje nad serwerem. Kliknij go w tle gry, a podaruje ci monetę, limitowaną skrzynkę albo wyjątkową broń.",
    short: "+8% luck · 🎁 prezenty od Mikołaja",
    luck: 0.08, weight: 3, dur: 20 * WE_MIN, party: true, xmas: true, santa: true
  },
  {
    id: "gift_rain", name: "Deszcz Prezentów", icon: "🎁", color: "#38e08a",
    desc: "Paczki spadają z nieba szybciej niż śnieg. Wartość skinów rośnie, a świąteczne wykończenia wracają do puli.",
    short: "+12% wartości · +5% luck · efekt 🎄",
    value: 0.12, luck: 0.05, fx: ["xmas"], weight: 2, dur: 25 * WE_MIN, xmas: true
  },
  {
    id: "xmas_feast", name: "Wigilijna Uczta", icon: "🕯️", color: "#fbbf24",
    desc: "Kupcy płacą więcej przy świątecznym stole. Dobre jedzenie, dobre ceny i odrobina szczęścia.",
    short: "+20% sprzedaży · +10% wartości",
    sell: 0.20, value: 0.10, weight: 2, dur: 30 * WE_MIN, xmas: true
  }
];

/* 🪐 Kosmiczna Noc — planeta wyznacza bonus i kolor nieba. */
const COSMOS_PLANETS = [
  {id:"terra",   name:"Ziemia",  icon:"🌍", color:"#38bdf8", luck:0.06, value:0.04, sell:0.00,
   flavor:"Niebieska planeta. Umiarkowanie, które potrafi zaskoczyć.", desc:"mały luck i równy zwrot"},
  {id:"mars",    name:"Mars",    icon:"🔴", color:"#ef4444", luck:0.02, value:0.10, sell:0.04,
   flavor:"Czerwony pył podbija wartość skinów. Pył się nie liczy.", desc:"więcej wartości dropów"},
  {id:"jupiter", name:"Jowisz",  icon:"🪐", color:"#f59e0b", luck:0.03, value:0.06, sell:0.10,
   flavor:"Gazowy olbrzym handluje lepiej niż niejeden bot.", desc:"więcej zysku ze sprzedaży"},
  {id:"saturn",  name:"Saturn",  icon:"🪐", color:"#fde68a", luck:0.10, value:0.02, sell:0.02,
   flavor:"Pierścienie kręcą szczęściem. Dosłownie.", desc:"największy luck"},
  {id:"neptune", name:"Neptun",  icon:"🔵", color:"#22d3ee", luck:0.05, value:0.08, sell:0.05,
   flavor:"Niebieski gigant daje wszystkiego po trochu. Tak ma być.", desc:"zbalansowany bonus"}
];
function cosmosPlanet(def){
  if(!def || !def.planetId) return null;
  const a = worldEventState.active;
  const byId = COSMOS_PLANETS.findIndex(p=>p.id === def.planetId);
  const idx = a && a.planet != null ? (a.planet|0) : byId;
  return COSMOS_PLANETS[idx] || COSMOS_PLANETS[0];
}

/* 🎚️ Poziom efektów eventu: mega > party > soft, chill osobno. */
const EVENT_FX_TIER = {
  admin_abuse:"mega",
  gold_rush:"party", chaos:"party", market_fever:"party", brainrot:"party", brain_ohio:"party",
  santa_flight:"party",
  lucky_hour:"soft", value_boom:"soft", event_night:"soft", sniper_mode:"soft",
  album_fever:"soft", clover_rain:"soft", midnight_glow:"soft", brain67:"soft", brain_sigma:"soft",
  xmas_snow:"soft", gift_rain:"soft", xmas_feast:"soft",
  chill:"chill",
  cosmos:"cosmos", cosmos_mars:"cosmos", cosmos_jupiter:"cosmos", cosmos_saturn:"cosmos", cosmos_neptune:"cosmos"
};
function eventFxTier(def){ return EVENT_FX_TIER[def && def.id] || "soft"; }

/* 🎭 Jedno zdanie „od autora" na karcie eventu — bez zmiany mechaniki. */
const EVENT_FLAVOR = {
  gold_rush:    "Rynek płaci. Nikt nie pyta, skąd te pieniądze.",
  fx_storm:     "Broń świeci się w ciemności. Podobnie jak portfel.",
  lucky_hour:   "Wszystko idzie po Twojej myśli. To podejrzane.",
  value_boom:   "Ceny rosną. Logika została w domu.",
  event_night:  "Efekty z eventów wracają jak stare, dobre przeboje.",
  chaos:        "Los wziął wolne. Teraz rządzi przypadek.",
  sniper_mode:  "Celownik na rzadkości. Reszta to tło.",
  market_fever: "Kupcy płacą, jakby im się śniło. Może im się śni.",
  album_fever:  "Każdy skin chce być unikatem. Nawet ten nudny.",
  clover_rain:  "Koniczyna pada z nieba. Nikt nie pytał o deszcz.",
  midnight_glow:"Noc ma lepsze efekty niż Ty po trzech kawach.",
  brainrot:     "Serwer zaczyna mówić rzeczy bez sensu.",
  brain67:      "Sześć, siedem, zero sensu, pełen entuzjazm.",
  brain_sigma:  "Samotny wilk nie prosi o podwyżkę. On ją bierze.",
  brain_ohio:   "Kupcy płacą więcej. Nikt nie pyta dlaczego.",
  chill:        "Bas poszedł na herbatę. Zostały akordy.",
  xmas_snow:    "Śnieg pada, choinka świeci, a portfel mruga z zimna.",
  santa_flight: "Mikołaj nie używa GPS. On po prostu wie, gdzie są prezenty.",
  gift_rain:    "Paczki lecą z nieba. Niektóre nawet mają Twoje nazwisko.",
  xmas_feast:   "Dwanaście potraw i jeden stół. Kupcy też jedli.",
  admin_abuse:  "Admin w święta robi, co chce. Dziś akurat dobrze.",
  cosmos:       "Gwiazdy ustawiły się w rząd, a księżyc podpisał umowę."
};
function eventFlavor(def){
  if(def && def.planetId){
    const p = cosmosPlanet(def);
    if(p && p.flavor) return p.flavor;
  }
  return EVENT_FLAVOR[def && def.id] || "";
}

const ADMIN_ABUSE = {
  id: "admin_abuse", name: "ADMIN ABUSE", icon: "👑", color: "#ff4fd8",
  admin: true,
  desc: "To święta! Admin rozdaje monety, dorzuca skrzynki i włącza wszystkie eventowe efekty.",
  short: "+50% sprzedaży · +25% wartości · +20% luck · monety i skrzynki",
  sell: 0.50, value: 0.25, luck: 0.20,
  fx: "all",
  freeCoins: 25000,
  freeCaseEvery: 10 * WE_MIN,
  dur: 3 * 60 * WE_MIN,
  party: true
};

const WORLD_EVENT_BY_ID = {};
WORLD_EVENTS.forEach(e => { WORLD_EVENT_BY_ID[e.id] = e; });
WORLD_EVENT_BY_ID[ADMIN_ABUSE.id] = ADMIN_ABUSE;

/* =======================================================================
   ✨ MINI EVENTY
   -----------------------------------------------------------------------
   Małe, losowe bonusy wpadające co 3–8 minut. Dają prawie nic — odrobinę
   koniczyny, kilka monet, 2 EXP albo uszkodzoną skrzynkę — ale coś.
   ======================================================================= */
const MINI_EVENT_KEY = "caseOpenerMiniEvents_v1";
const MINI_FIRST_DELAY = 75 * 1000;
const MINI_GAP_MIN = 3 * WE_MIN;
const MINI_GAP_MAX = 8 * WE_MIN;

const MINI_EVENTS = [
  {
    id: "clover_patch", name: "Koniczyna na chodniku", icon: "🍀", color: "#38e08a",
    desc: "Znalazłeś czterolistną koniczynę. Na chwilę poprawia szanse.",
    short: "+1–3 min koniczyny", weight: 4, kind: "clover", minMs: 60000, maxMs: 180000
  },
  {
    id: "lost_coin", name: "Zgubiona moneta", icon: "🪙", color: "#ffd166",
    desc: "Ktoś zgubił drobniaki. Twoje szczęście.",
    short: "+drobne monety", weight: 4, kind: "coins", pct: 0.002, min: 100, max: 5000
  },
  {
    id: "xp_spark", name: "Iskra doświadczenia", icon: "✨", color: "#8ee7ff",
    desc: "Mały błysk na koncie — coś tam wpadło.",
    short: "+2 EXP", weight: 2, kind: "exp", amount: 2
  },
  {
    id: "scrap_case", name: "Uszkodzona skrzynka", icon: "📦", color: "#f59e0b",
    desc: "Ktoś wyrzucił lekko uszkodzoną skrzynkę. Nadaje się do otwarcia.",
    short: "+1 tania skrzynka", weight: 1, kind: "case", maxPrice: 1000
  },
  {
    id: "bot_tip", name: "Napiwek od bota", icon: "🤖", color: "#4b9bff",
    desc: "Bot dorzucił kilka monet „na kawę”.",
    short: "+drobne monety", weight: 2, kind: "coins", pct: 0.0015, min: 50, max: 3000
  },
  {
    id: "double_exp", name: "Podwójne EXP", icon: "⚡", color: "#a78bfa",
    desc: "Na chwilę wszystkie zdobywane punkty doświadczenia liczą się podwójnie.",
    short: "×2 EXP przez 5 min", weight: 2, kind: "expboost", ms: 5 * 60 * 1000, mult: 2
  },
  {
    id: "free_spin", name: "Darmowy spin", icon: "🎁", color: "#38bdf8",
    desc: "Kasyno dorzuca jeden darmowy rzut monetą — bez ryzyka utraty skinów.",
    short: "+1 darmowy spin", weight: 2, kind: "freespin", amount: 1
  },
  {
    id: "bonus_clover", name: "Bonusowa koniczyna", icon: "🍀", color: "#38e08a",
    desc: "Ktoś zasadził wyjątkowo tłustą koniczynę. Szanse rosną na dłużej.",
    short: "+5–10 min koniczyny", weight: 2, kind: "clover", minMs: 5 * 60 * 1000, maxMs: 10 * 60 * 1000
  },
  {
    id: "cheap_upgrade", name: "Tańsze ulepszenia", icon: "🧩", color: "#fbbf24",
    desc: "Mechanik z warsztatu dał ci zniżkę na wszystkie ulepszenia.",
    short: "−25% na ulepszenia przez 10 min", weight: 2, kind: "updiscount", pct: 25, ms: 10 * 60 * 1000
  },
  {
    id: "sell_boost", name: "Lepszy Kurs", icon: "💱", color: "#34d399",
    desc: "Kupcy na chwilę płacą więcej za Twoje skiny.",
    short: "+20% sprzedaży przez 10 min", weight: 2, kind: "sellboost", pct: 20, ms: 10 * 60 * 1000
  },
  {
    id: "big_coin", name: "Złoty Bilet", icon: "🎟️", color: "#ffd700",
    desc: "Ktoś zostawił bilet z nagrodą. Monety same wpadają do kieszeni.",
    short: "+dobre monety", weight: 2, kind: "coins", pct: 0.004, min: 500, max: 12000
  },
  {
    id: "xp_bonus", name: "Dawka Doświadczenia", icon: "📘", color: "#60a5fa",
    desc: "Nauka przez otwieranie skrzynek — tym razem wyjątkowo owocna.",
    short: "+8 EXP", weight: 2, kind: "exp", amount: 8
  },
  {
    id: "mini_clover", name: "Koniczynowy Zaułek", icon: "🍀", color: "#a3e635",
    desc: "Dobra wróżyć — koniczyna zostaje trochę dłużej.",
    short: "+2–4 min koniczyny", weight: 2, kind: "clover", minMs: 2 * 60 * 1000, maxMs: 4 * 60 * 1000
  },
  {
    id: "rare_case_drop", name: "Rzadka Paczka", icon: "📦", color: "#f472b6",
    desc: "Kurier przywiózł skrzynkę z lepszej półki.",
    short: "+1 skrzynka do 5K", weight: 1, kind: "case", maxPrice: 5000
  },
  {
    id: "long_double_exp", name: "Podwójne EXP+", icon: "⚡", color: "#a78bfa",
    desc: "Dłuższa wersja podwójnego doświadczenia.",
    short: "×2 EXP przez 10 min", weight: 1, kind: "expboost", ms: 10 * 60 * 1000, mult: 2
  },
  {
    id: "small_updiscount", name: "Zniżka Warsztatowa", icon: "🔧", color: "#fbbf24",
    desc: "Mała zniżka na ulepszenia, zanim skończy się prawdziwy event.",
    short: "−15% na ulepszenia przez 8 min", weight: 2, kind: "updiscount", pct: 15, ms: 8 * 60 * 1000
  }
];

let miniEventState = {
  nextAt: 0,
  lastAt: 0,
  history: []
};

let worldEventState = {
  active: null,
  nextAt: 0,
  history: [],
  adminRewardAt: 0,
  adminCaseAt: 0,
  adminRewardCount: 0
};
let worldEventTimer = null;

/* --------------------------- pomocnicze --------------------------- */
function wePad(n){ return String(n).padStart(2, "0"); }
function weDateKey(d){ return wePad(d.getMonth() + 1) + "-" + wePad(d.getDate()); }
function weSameDay(a, b){
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function weAt(d, h, m){
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0);
}
/* 🎄 Sezon świąteczny trwa cały grudzień (1–31) czasu lokalnego. */
function weIsXmasSeason(now){ return new Date(now || Date.now()).getMonth() === 11; }
const XMAS_EVENT_IDS = ["xmas_snow", "santa_flight", "gift_rain", "xmas_feast"];
function weMmss(ms){
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? h + ":" + wePad(m) + ":" + wePad(sec) : wePad(m) + ":" + wePad(sec);
}
function weClock(ts){
  const d = new Date(ts);
  return wePad(d.getHours()) + ":" + wePad(d.getMinutes());
}
function weDay(ts){
  return new Date(ts).toLocaleDateString("pl-PL", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
}
function weEventDef(id){ return WORLD_EVENT_BY_ID[id] || null; }
function weRandomGap(){ return WE_GAP_MIN + Math.floor(Math.random() * (WE_GAP_MAX - WE_GAP_MIN + 1)); }

/* --------------------------- święta --------------------------- */
function weEaster(year){
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}
function weHolidayFor(date){
  const key = weDateKey(date);
  if(FIXED_HOLIDAYS[key]) return { id: "h_" + key, name: FIXED_HOLIDAYS[key] };
  const e = weEaster(date.getFullYear());
  const easter = new Date(date.getFullYear(), e.month - 1, e.day);
  if(weSameDay(date, easter)) return { id: "easter", name: "Wielkanoc" };
  const monday = new Date(easter); monday.setDate(monday.getDate() + 1);
  if(weSameDay(date, monday)) return { id: "easter_monday", name: "Poniedziałek Wielkanocny" };
  const corpus = new Date(easter); corpus.setDate(corpus.getDate() + 60);
  if(weSameDay(date, corpus)) return { id: "corpus", name: "Boże Ciało" };
  return null;
}
function weAdminWindowFor(date){
  const holiday = weHolidayFor(date);
  if(!holiday) return null;
  return {
    holiday,
    start: weAt(date, 16, 0).getTime(),
    end: weAt(date, 19, 0).getTime()
  };
}
function weCurrentAdminWindow(now){
  const w = weAdminWindowFor(new Date(now));
  return (w && now >= w.start && now < w.end) ? w : null;
}
function weNextAdminWindow(now){
  const base = new Date(now);
  for(let i = 0; i < 370; i++){
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const w = weAdminWindowFor(day);
    if(w && w.end > now) return w;
  }
  return null;
}
function weNextHolidays(now, count){
  const out = [];
  const base = new Date(now);
  for(let i = 0; i < 370 && out.length < count; i++){
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const h = weHolidayFor(day);
    const w = weAdminWindowFor(day);
    if(h && w && w.end > now) out.push({ name: h.name, date: day, window: w });
  }
  return out;
}

/* --------------------------- stan / zapis --------------------------- */
function worldEventLoad(){
  try{
    const raw = localStorage.getItem(WORLD_EVENT_KEY);
    if(raw){
      const o = JSON.parse(raw);
      if(o && typeof o === "object"){
        if(o.active && typeof o.active === "object") worldEventState.active = o.active;
        if(Number.isFinite(o.nextAt)) worldEventState.nextAt = o.nextAt;
        if(Array.isArray(o.history)) worldEventState.history = o.history.slice(0, 8);
        if(Number.isFinite(o.adminRewardAt)) worldEventState.adminRewardAt = o.adminRewardAt;
        if(Number.isFinite(o.adminCaseAt)) worldEventState.adminCaseAt = o.adminCaseAt;
        if(Number.isFinite(o.adminRewardCount)) worldEventState.adminRewardCount = o.adminRewardCount;
      }
    }
  }catch(e){}
  const now = Date.now();
  if(worldEventState.active){
    const a = worldEventState.active;
    const def = weEventDef(a.id);
    if(!def || !(a.end > now)){
      if(def && a.end <= now) weHistoryAdd(a);
      worldEventState.active = null;
    }
  }
  if(!worldEventState.nextAt || worldEventState.nextAt < now - 5 * WE_MIN) worldEventState.nextAt = now + WE_FIRST_DELAY;
  if(!worldEventState.active && worldEventState.nextAt < now) worldEventState.nextAt = now + 15 * 1000;
  worldEventSyncGlobal();
}
function worldEventSave(){
  try{
    localStorage.setItem(WORLD_EVENT_KEY, JSON.stringify({
      active: worldEventState.active,
      nextAt: worldEventState.nextAt,
      history: worldEventState.history.slice(0, 8),
      adminRewardAt: worldEventState.adminRewardAt,
      adminCaseAt: worldEventState.adminCaseAt,
      adminRewardCount: worldEventState.adminRewardCount
    }));
  }catch(e){}
}
function worldEventSyncGlobal(){
  window.WORLD_EVENT = worldEventActive();
}
function weHistoryAdd(active){
  const def = weEventDef(active.id);
  if(!def) return;
  worldEventState.history = [{
    id: active.id,
    name: def.name,
    icon: def.icon,
    start: active.start,
    end: active.end,
    admin: !!def.admin
  }].concat(worldEventState.history.filter(h => h && h.start !== active.start)).slice(0, 8);
}

/* --------------------------- API dla reszty gry --------------------------- */
function worldEventActive(){
  if(!worldEventState.active) return null;
  const def = weEventDef(worldEventState.active.id);
  if(!def) return null;
  const out = Object.assign({}, def, {
    start: worldEventState.active.start,
    end: worldEventState.active.end,
    admin: !!def.admin
  });
  if(def.planetId){
    const p = cosmosPlanet(def);
    if(p){
      out.planet = p;
      out.luck = p.luck; out.value = p.value; out.sell = p.sell;
      out.short = p.icon + " " + p.name + " · " + p.desc;
    }
  }
  return out;
}
function worldEventFxIds(){
  const ev = worldEventActive();
  if(!ev || !ev.fx) return [];
  if(ev.fx === "all") return EVENT_FX.map(f => f.id);
  return Array.isArray(ev.fx) ? ev.fx.slice() : [];
}
function worldEventLuck(){ const ev = worldEventActive(); return ev && ev.luck ? ev.luck : 0; }
function worldEventSellBonus(){ const ev = worldEventActive(); return ev && ev.sell ? ev.sell : 0; }
function worldEventValueBonus(){ const ev = worldEventActive(); return ev && ev.value ? ev.value : 0; }

/* --------------------------- start / koniec --------------------------- */
function weStartEvent(id, opts){
  opts = opts || {};
  const def = weEventDef(id);
  if(!def) return;
  const now = Date.now();
  const start = opts.start || now;
  const end = opts.end || (start + (def.dur || 30 * WE_MIN));
  worldEventState.active = { id: def.id, start, end,
    planet: def.planetId ? Math.max(0, COSMOS_PLANETS.findIndex(p=>p.id===def.planetId)) : undefined };
  worldEventState.nextAt = 0;
  worldEventState.adminRewardAt = def.admin ? now + 5000 : 0;
  worldEventState.adminCaseAt = def.admin ? now + 30 * 1000 : 0;
  worldEventState.adminRewardCount = 0;
  worldEventSave();
  worldEventSyncGlobal();
  renderWorldEventUI();
  if(typeof currentView !== "undefined" && currentView === "events") renderEvents();
  if(def.admin){
    toast("👑 <b>ADMIN ABUSE!</b> To święta — admin rozdaje monety, skrzynki i włącza wszystkie efekty eventowe!", "good");
    confetti(["#ff4fd8", "#ffd700", "#45e6ff", "#38e08a", "#ffffff"]);
    sfxWin("special");
  } else {
    toast("🎉 <b>EVENT: " + def.icon + " " + def.name + "</b><br>" + def.short, "good");
    confetti([def.color, "#ffffff"]);
    sfxWin("covert");
  }
}
function weEndEvent(opts){
  opts = opts || {};
  const active = worldEventState.active;
  if(!active) return;
  const def = weEventDef(active.id);
  weHistoryAdd(active);
  worldEventState.active = null;
  worldEventState.adminRewardAt = 0;
  worldEventState.adminCaseAt = 0;
  if(!opts.noSchedule) worldEventState.nextAt = Date.now() + weRandomGap();
  worldEventSave();
  worldEventSyncGlobal();
  renderWorldEventUI();
  if(typeof currentView !== "undefined" && currentView === "events") renderEvents();
  if(!opts.silent && def){
    toast("⏹️ Event <b>" + def.icon + " " + def.name + "</b> zakończony.", "bad");
  }
}

/* --------------------------- losowanie --------------------------- */
function wePickRandomEvent(){
  /* 🎄 W grudniu zdecydowanie częściej włączają się eventy świąteczne. */
  const pool = (weIsXmasSeason(Date.now()) && Math.random() < 0.75)
    ? WORLD_EVENTS.filter(e => XMAS_EVENT_IDS.indexOf(e.id) >= 0)
    : WORLD_EVENTS;
  let total = 0;
  pool.forEach(e => { total += e.weight || 1; });
  let r = Math.random() * total;
  let picked = pool[0];
  for(const e of pool){
    r -= (e.weight || 1);
    if(r <= 0){ picked = e; break; }
  }
  return picked;
}
function weStartRandomEvent(now){
  let def = wePickRandomEvent();
  const last = worldEventState.history[0];
  for(let i = 0; i < 4 && last && last.id === def.id; i++) def = wePickRandomEvent();
  weStartEvent(def.id, { start: now, end: now + def.dur });
}

/* --------------------------- nagrody admina --------------------------- */
function weGrantAdminCoins(now){
  const gain = Math.max(1000, Math.round(ADMIN_ABUSE.freeCoins || 25000));
  state.coins += gain;
  state.stats.earned = numFrom(state.stats.earned) + gain;
  save({ kind: "event" });
  renderBalance();
  worldEventState.adminRewardAt = now + 60 * 1000;
  worldEventState.adminRewardCount = (worldEventState.adminRewardCount || 0) + 1;
  worldEventSave();
  if(!document.hidden && (worldEventState.adminRewardCount === 1 || worldEventState.adminRewardCount % 5 === 0)){
    toast("👑 <b>ADMIN ABUSE:</b> admin dorzucił 🪙 " + fmt(gain) + "!", "good");
    sfxCoin();
  }
}
function weGrantAdminCase(now){
  /* darmowe skrzynki z admin abuse: maks. 120 tys., żeby event nie rozdawał
     milionowych skrzynek co 10 minut */
  const pool = CASES.filter(c => c && c.price > 0 && c.price <= 120000 && !c.botOnly && !c.eventOnly && !c.noBattle && !c.troll);
  if(!pool.length) return;
  const c = pool[Math.floor(Math.random() * pool.length)];
  state.caseStock = state.caseStock || {};
  state.caseStock[c.id] = (state.caseStock[c.id] || 0) + 1;
  save({ kind: "event" });
  if(typeof renderShop === "function") renderShop();
  worldEventState.adminCaseAt = now + (ADMIN_ABUSE.freeCaseEvery || 10 * WE_MIN);
  worldEventSave();
  if(!document.hidden){
    toast("👑 <b>ADMIN ABUSE:</b> darmowa skrzynka <b>" + esc(c.name) + "</b> trafiła do zapasu!", "good");
    sfxWin("covert");
  }
}

/* --------------------------- mini eventy --------------------------- */
function miniEventSave(){
  try{
    localStorage.setItem(MINI_EVENT_KEY, JSON.stringify({
      nextAt: miniEventState.nextAt,
      lastAt: miniEventState.lastAt,
      history: miniEventState.history.slice(0, 8)
    }));
  }catch(e){}
}
function miniEventLoad(){
  try{
    const raw = localStorage.getItem(MINI_EVENT_KEY);
    if(raw){
      const o = JSON.parse(raw);
      if(o && typeof o === "object"){
        if(Number.isFinite(o.nextAt)) miniEventState.nextAt = o.nextAt;
        if(Number.isFinite(o.lastAt)) miniEventState.lastAt = o.lastAt;
        if(Array.isArray(o.history)) miniEventState.history = o.history.filter(h => h && h.at).slice(0, 8);
      }
    }
  }catch(e){}
  const now = Date.now();
  if(!miniEventState.nextAt || miniEventState.nextAt < now - 5 * WE_MIN){
    miniEventState.nextAt = now + MINI_FIRST_DELAY;
    miniEventState.lastAt = now;
  }
  if(!Number.isFinite(miniEventState.lastAt) || miniEventState.lastAt <= 0){
    const lastHistory = miniEventState.history[0] && miniEventState.history[0].at;
    miniEventState.lastAt = Math.min(now, lastHistory || (miniEventState.nextAt - MINI_FIRST_DELAY));
  }
  if(miniEventState.lastAt > now) miniEventState.lastAt = now;
  miniEventSave();
}
function miniEventReset(){
  try{ localStorage.removeItem(MINI_EVENT_KEY); }catch(e){}
  const now = Date.now();
  miniEventState = { nextAt: now + MINI_FIRST_DELAY, lastAt: now, history: [] };
  miniEventSave();
  renderMiniEventPanel();
  renderMiniEventPill(now);
}
function miniEventRandomGap(){
  return MINI_GAP_MIN + Math.floor(Math.random() * (MINI_GAP_MAX - MINI_GAP_MIN + 1));
}
function miniEventPick(){
  let total = 0;
  MINI_EVENTS.forEach(e => { total += (e.weight || 1); });
  let r = Math.random() * total;
  for(const e of MINI_EVENTS){
    r -= (e.weight || 1);
    if(r <= 0) return e;
  }
  return MINI_EVENTS[0];
}
function miniEventCoins(def){
  const v = Math.max(def.min || 0, Math.min(def.max || Infinity, Math.round(numFrom(state.coins) * (def.pct || 0) / 10) * 10));
  return Math.max(1, v);
}
/* ⚡ bonusy czasowe z mini eventów — używane też przez EXP i ulepszenia */
function expBuffMult(){
  return numFrom(state.expBoostUntil) > Date.now() ? 2 : 1;
}
function upDiscountPct(){
  return numFrom(state.upDiscountUntil) > Date.now() ? Math.min(90, numFrom(state.upDiscountPct)) / 100 : 0;
}
function upDiscountText(){
  const pct = Math.round(upDiscountPct() * 100);
  return pct > 0 ? "−" + pct + "% na ulepszenia" : "";
}
function miniSellBonus(){
  return numFrom(state.sellBoostUntil) > Date.now() ? Math.min(90, numFrom(state.sellBoostPct)) / 100 : 0;
}
function sellBoostText(){
  const pct = Math.round(miniSellBonus() * 100);
  return pct > 0 ? "+" + pct + "% sprzedaży" : "";
}
function miniEventReward(def){
  if(def.kind === "clover"){
    const ms = Math.round((def.minMs + Math.random() * (def.maxMs - def.minMs)) / 1000) * 1000;
    state.cloverUntil = Math.max(Date.now(), state.cloverUntil || 0) + ms;
    state.stats.clovers = numFrom(state.stats.clovers) + 1;
    if(typeof updateClover === "function") updateClover();
    sfxClover();
    return "+" + Math.round(ms / 60000) + " min koniczyny";
  }
  if(def.kind === "expboost"){
    const ms = Math.max(60000, numFrom(def.ms) || 5 * 60 * 1000);
    state.expBoostUntil = Math.max(Date.now(), numFrom(state.expBoostUntil)) + ms;
    if(typeof renderRankBadge === "function") renderRankBadge();
    return "×" + (def.mult || 2) + " EXP przez " + Math.round(ms / 60000) + " min";
  }
  if(def.kind === "freespin"){
    const n = Math.max(1, def.amount | 0);
    state.freeSpins = numFrom(state.freeSpins) + n;
    if(typeof currentView !== "undefined" && currentView === "casino" && typeof renderCoinflip === "function") renderCoinflip();
    return "+" + n + " darmowy spin w coinflipie";
  }
  if(def.kind === "updiscount"){
    const ms = Math.max(60000, numFrom(def.ms) || 10 * 60 * 1000);
    const pct = Math.max(1, Math.min(90, def.pct | 0));
    state.upDiscountUntil = Math.max(Date.now(), numFrom(state.upDiscountUntil)) + ms;
    state.upDiscountPct = Math.max(numFrom(state.upDiscountPct), pct);
    if(typeof renderUp === "function") renderUp();
    return "−" + pct + "% na ulepszenia przez " + Math.round(ms / 60000) + " min";
  }
  if(def.kind === "sellboost"){
    const ms = Math.max(60000, numFrom(def.ms) || 10 * 60 * 1000);
    const pct = Math.max(1, Math.min(90, def.pct | 0));
    state.sellBoostUntil = Math.max(Date.now(), numFrom(state.sellBoostUntil)) + ms;
    state.sellBoostPct = Math.max(numFrom(state.sellBoostPct), pct);
    if(typeof renderUp === "function") renderUp();
    return "+" + pct + "% sprzedaży przez " + Math.round(ms / 60000) + " min";
  }
  if(def.kind === "coins"){
    const gain = miniEventCoins(def);
    state.coins += gain;
    state.stats.earned = numFrom(state.stats.earned) + gain;
    renderBalance();
    sfxCoin();
    return "+🪙 " + fmt(gain);
  }
  if(def.kind === "exp"){
    const amount = Math.max(1, def.amount | 0);
    if(typeof addExp === "function") addExp(amount, "mini_event");
    return "+" + amount + " EXP";
  }
  if(def.kind === "case"){
    const pool = CASES.filter(c => c && c.price > 0 && c.price <= (def.maxPrice || 1000) && !c.botOnly && !c.eventOnly && !c.noItems && !c.troll && !c.secret && !c.mega && !c.elite && !c.ultra);
    const c = pool.length ? pool[Math.floor(Math.random() * pool.length)] : CASES.find(x => x.id === "start");
    if(c){
      state.caseStock = (state.caseStock && typeof state.caseStock === "object" && !Array.isArray(state.caseStock)) ? state.caseStock : {};
      state.caseStock[c.id] = numFrom(state.caseStock[c.id]) + 1;
      if(typeof renderShop === "function") renderShop();
      if(typeof renderBots === "function") renderBots();
      sfxCoin();
      return "🎁 " + esc(c.name) + " (zapas)";
    }
  }
  return "coś małego";
}
function miniEventTrigger(now){
  const def = miniEventPick();
  const rewardText = miniEventReward(def);
  if(typeof renderDailyHub === "function") renderDailyHub();
  miniEventState.history = [{
    id: def.id, name: def.name, icon: def.icon, at: now, text: rewardText
  }].concat(miniEventState.history.filter(h => h && !(h.id === def.id && h.at === now))).slice(0, 8);
  miniEventState.nextAt = now + miniEventRandomGap();
  miniEventState.lastAt = now;
  miniEventSave();
  renderMiniEventPill(now);
  markDirty();
  if(typeof checkAchievements === "function") checkAchievements();
  if(typeof save === "function") save({ kind: "event" });
  if(typeof currentView !== "undefined" && currentView === "events") renderEvents(false);
  toast("✨ <b>Mini event: " + def.icon + " " + esc(def.name) + "</b><br>" + rewardText, "good");
}
function miniEventTick(now){
  if(document.hidden) return;
  if(now < (miniEventState.nextAt || 0)) return;
  miniEventTrigger(now);
}
function miniEventPanelHTML(now){
  const next = miniEventState.nextAt || 0;
  const left = Math.max(0, next - now);
  const hist = miniEventState.history || [];
  const chips = MINI_EVENTS.map(e =>
    '<span class="mini-chip" title="' + esc(e.desc) + '"><span class="mc-ico">' + e.icon + '</span><b>' + esc(e.name) + '</b><small>' + esc(e.short) + '</small></span>'
  ).join("");
  const histHTML = hist.length
    ? hist.slice(0, 4).map(h =>
        '<div class="mini-hist-row"><span class="mh-ico">' + (h.icon || "✨") + '</span><b>' + esc(h.name || h.id) + '</b><small>' + esc(h.text || "") + ' · ' + weClock(h.at) + '</small></div>'
      ).join("")
    : '<div class="mini-empty">Jeszcze nic nie wpadło. Mini eventy startują same.</div>';
  return '<div class="world-card mini-card">' +
    '<div class="mini-head"><div><div class="wa-kicker">✨ MINI EVENTY</div><h3>Drobne bonusy co 3–8 min</h3></div>' +
    '<span class="mini-badge">' + (left > 0 ? "za " + weMmss(left) : "lada chwila") + '</span></div>' +
    '<p class="muted">Nic wielkiego — koniczyna, monety, EXP, darmowy spin, tańsze ulepszenia, lepszy kurs sprzedaży albo uszkodzona skrzynka. Ale zawsze coś.</p>' +
    '<div class="mini-list">' + chips + '</div>' +
    '<div class="mini-hist">' + histHTML + '</div>' +
    '</div>';
}
function renderMiniEventPanel(){
  const el = document.getElementById("miniEventPanel");
  if(el) el.innerHTML = miniEventPanelHTML(Date.now());
}
function miniEventPillState(now){
  const next = miniEventState.nextAt || 0;
  const left = Math.max(0, next - now);
  const hist = miniEventState.history || [];
  const age = hist[0] ? now - numFrom(hist[0].at) : Infinity;
  const recent = hist[0] && age >= 0 && age < 9000 ? hist[0] : null;
  const lastAt = numFrom(miniEventState.lastAt) || (next - MINI_FIRST_DELAY);
  const total = Math.max(1000, next - lastAt);
  const pct = Math.max(0, Math.min(100, 100 * (1 - left / total)));
  return { next, left, hist, recent, pct };
}
function renderMiniEventPill(now){
  const pill = document.getElementById("miniEventPill");
  if(!pill) return;
  const st = miniEventPillState(now || Date.now());
  const ico = pill.querySelector(".mp-ico");
  const label = pill.querySelector(".mp-t");
  const time = pill.querySelector(".mp-time");
  const bar = pill.querySelector(".mp-bar i");
  if(ico) ico.textContent = st.recent ? (st.recent.icon || "✨") : "✨";
  if(label) label.textContent = st.recent ? "Mini event!" : "Mini eventy";
  if(time) time.textContent = st.recent
    ? (st.recent.text || "bonus!")
    : (st.left > 0 ? "za " + weMmss(st.left) : "lada chwila");
  if(bar) bar.style.width = st.pct.toFixed(1) + "%";
  pill.classList.toggle("flash", !!st.recent);
  pill.title = st.recent
    ? "Ostatni mini event: " + st.recent.name + " — " + (st.recent.text || "") + ". Następny za " + weMmss(st.left) + ". Kliknij, aby zobaczyć szczegóły."
    : "Następny mini event za " + weMmss(st.left) + ". Kliknij, aby zobaczyć szczegóły.";
  pill.setAttribute("aria-label", pill.title);
}

/* --------------------------- pętla --------------------------- */
let upDiscountShown = false;
function syncUpDiscountUI(){
  const active = numFrom(state.upDiscountUntil) > Date.now();
  if(active === upDiscountShown) return;
  upDiscountShown = active;
  if(typeof currentView !== "undefined" && currentView === "up" && typeof renderUp === "function") renderUp();
}
function worldEventTick(){
  const now = Date.now();
  const adminWindow = weCurrentAdminWindow(now);
  if(adminWindow){
    if(!worldEventState.active || worldEventState.active.id !== ADMIN_ABUSE.id){
      if(worldEventState.active) weEndEvent({ silent: true, noSchedule: true });
      weStartEvent(ADMIN_ABUSE.id, { start: adminWindow.start, end: adminWindow.end });
    }
    if(now >= (worldEventState.adminRewardAt || 0)) weGrantAdminCoins(now);
    if(now >= (worldEventState.adminCaseAt || 0)) weGrantAdminCase(now);
  } else {
    if(worldEventState.active && worldEventState.active.id === ADMIN_ABUSE.id){
      weEndEvent({ silent: false });
    }
    if(!worldEventState.active && now >= (worldEventState.nextAt || 0)) weStartRandomEvent(now);
    if(worldEventState.active && now >= worldEventState.active.end) weEndEvent();
  }
  renderWorldEventUI();
  miniEventTick(now);
  renderMiniEventPill(now);
  syncUpDiscountUI();
  if(typeof currentView !== "undefined" && currentView === "events") renderEvents(false);
}

/* --------------------------- UI --------------------------- */
function weBonusChips(ev){
  const chips = [];
  if(ev.sell) chips.push("+" + Math.round(ev.sell * 100) + "% sprzedaży");
  if(ev.value) chips.push("+" + Math.round(ev.value * 100) + "% wartości");
  if(ev.luck) chips.push("+" + Math.round(ev.luck * 100) + "% luck");
  if(ev.fx) chips.push(ev.fx === "all" ? "wszystkie efekty eventowe" : "eventowe efekty");
  if(ev.admin){
    chips.push("+" + fmt(ADMIN_ABUSE.freeCoins || 25000) + " monet/min");
    chips.push("skrzynka co " + Math.round((ADMIN_ABUSE.freeCaseEvery || 10 * WE_MIN) / WE_MIN) + " min");
  }
  return chips;
}
function weChipsHTML(ev){
  return weBonusChips(ev).map(c => '<span class="ev-chip">' + esc(c) + '</span>').join("");
}
/* =======================================================================
   🎚️ FX EVENTÓW — mega / party / soft / chill
   Wszystko CSS + WebAudio, zero cudzych assetów.
   ======================================================================= */
let partyFxEl = null;
let partyFxTier = "";
let partyAudioTimer = 0;
let softAudioTimer = 0;
let chillAudioTimer = 0;
let cosmosAudioTimer = 0;
let cosmosMeteorTimer = 0;
let lastFxKey = "";
let lastChillKey = "";
let eventFxActiveTier = "";

function ensureEventFX(tier){
  if(partyFxEl && partyFxTier === tier) return;
  if(partyFxEl){ partyFxEl.remove(); partyFxEl = null; }
  if(state.perfMode) return;
  partyFxTier = tier;
  partyFxEl = document.createElement("div");
  partyFxEl.className = "party-fx fx-" + tier;
  partyFxEl.setAttribute("aria-hidden", "true");
  let html = '<div class="pf-glow pf-glow-a"></div><div class="pf-glow pf-glow-b"></div>';
  if(tier === "mega"){
    const cols = ["#ff4fd8","#38e08a","#22d3ee","#ffd700","#ff7ab6","#8b5cf6","#4ade80","#fff3c4"];
    for(let i=0;i<8;i++) html += '<i class="pf-laser" style="--c:'+cols[i%cols.length]+';--d:'+(-i*0.35).toFixed(2)+'s;--r:'+(-30+i*8.5)+'deg"></i>';
    html += '<div class="pf-spots">' + '<i></i>'.repeat(6) + '</div>';
    html += '<div class="pf-booms">' + '<i></i>'.repeat(6) + '</div>';
  } else if(tier === "party"){
    const cols = ["#ff4fd8","#38e08a","#22d3ee","#ffd700"];
    const rots = [-24,18,-8,27];
    for(let i=0;i<4;i++) html += '<i class="pf-laser" style="--c:'+cols[i]+';--d:'+(-i*1.1).toFixed(2)+'s;--r:'+rots[i]+'deg"></i>';
    html += '<div class="pf-spots">' + '<i></i>'.repeat(4) + '</div>';
  } else if(tier === "soft"){
    html += '<div class="pf-sparks">' + '<i></i>'.repeat(10) + '</div>';
  } else if(tier === "cosmos"){
    let stars = "";
    for(let i=0;i<44;i++){
      const x = Math.random()*100, y = Math.random()*100, s = 1 + Math.random()*2.4, d = Math.random()*4;
      stars += '<i class="cos-star" style="--x:'+x.toFixed(1)+'%;--y:'+y.toFixed(1)+'%;--s:'+s.toFixed(1)+'px;--d:'+d.toFixed(1)+'s"></i>';
    }
    let meteors = "";
    for(let i=0;i<9;i++){
      const x = 20 + Math.random()*90, d = Math.random()*8;
      meteors += '<i class="cos-meteor" style="--x:'+x.toFixed(1)+'%;--d:'+d.toFixed(1)+'s"></i>';
    }
    html = '<div class="cos-nebula"></div><div class="cos-stars">' + stars + '</div>' +
      '<div class="cos-planet"><span class="cos-ring"></span></div><div class="cos-meteors">' + meteors + '</div>';
  }
  partyFxEl.innerHTML = html;
  document.body.appendChild(partyFxEl);
}
function clearEventFX(){
  if(partyFxEl){ partyFxEl.remove(); partyFxEl = null; }
  partyFxTier = "";
}
function stopPartyAudio(){
  if(partyAudioTimer){ clearInterval(partyAudioTimer); partyAudioTimer = 0; }
  if(typeof fadeEventMusic === "function") fadeEventMusic(false, 0.7);
}
function startPartyAudio(tier){
  if(partyAudioTimer || !state.sound || state.perfMode || state.eventMusic === false) return;
  if(typeof fadeEventMusic === "function") fadeEventMusic(true, 0.9);
  if(typeof sfxPartyBeat === "function") sfxPartyBeat(tier);
  partyAudioTimer = setInterval(()=>{
    const e = worldEventActive(), t = eventFxTier(e);
    if(document.hidden || !e || (t !== "party" && t !== "mega") || !state.sound || state.eventMusic === false){ stopPartyAudio(); return; }
    if(typeof sfxPartyBeat === "function") sfxPartyBeat(t);
  }, 2000);
}
function stopSoftAudio(){
  if(softAudioTimer){ clearInterval(softAudioTimer); softAudioTimer = 0; }
  if(typeof fadeEventMusic === "function") fadeEventMusic(false, 0.9);
}
function startSoftAudio(){
  if(softAudioTimer || !state.sound || state.perfMode || state.eventMusic === false) return;
  if(typeof fadeEventMusic === "function") fadeEventMusic(true, 1.4);
  if(typeof sfxSoftPing === "function") sfxSoftPing();
  softAudioTimer = setInterval(()=>{
    const e = worldEventActive();
    if(document.hidden || !e || eventFxTier(e) !== "soft" || !state.sound || state.eventMusic === false){ stopSoftAudio(); return; }
    if(typeof sfxSoftPing === "function") sfxSoftPing();
  }, 5000);
}
function stopChillAudio(){
  if(chillAudioTimer){ clearInterval(chillAudioTimer); chillAudioTimer = 0; }
  if(typeof fadeEventMusic === "function") fadeEventMusic(false, 0.9);
}
function startChillAudio(){
  if(chillAudioTimer || !state.sound || state.perfMode || state.eventMusic === false) return;
  if(typeof fadeEventMusic === "function") fadeEventMusic(true, 1.4);
  if(typeof sfxChillChord === "function") sfxChillChord();
  chillAudioTimer = setInterval(()=>{
    const e = worldEventActive();
    if(document.hidden || !e || eventFxTier(e) !== "chill" || !state.sound || state.eventMusic === false){ stopChillAudio(); return; }
    if(typeof sfxChillChord === "function") sfxChillChord();
  }, 4000);
}
/* 🌌 Kosmos — powolne pingi gwiazd i okresowy deszcz meteorytów. */
function cosmosMeteorShower(){
  const e = worldEventActive();
  if(!e || !e.planetId || document.hidden || state.perfMode) return;
  const p = e.planet || COSMOS_PLANETS[0];
  const coins = Math.max(1000, Math.min(75000, Math.round(state.coins * 0.006)));
  state.coins += coins;
  state.stats.earned = numFrom(state.stats.earned) + coins;
  state.cloverUntil = Math.max(Date.now(), state.cloverUntil||0) + 2*60000;
  sfxWhoosh(); confetti([p.color, "#ffffff", "#a855f7"], 24);
  toast("🌠 <b>Deszcz meteorytów!</b> "+p.icon+" "+esc(p.name)+" zrzucił 🪙 "+fmt(coins)+" + 🍀 2 min","good");
  markDirty(); save(); renderBalance(); if(typeof updateClover === "function") updateClover();
}
function stopCosmosAudio(){
  if(cosmosAudioTimer){ clearInterval(cosmosAudioTimer); cosmosAudioTimer = 0; }
  if(cosmosMeteorTimer){ clearInterval(cosmosMeteorTimer); cosmosMeteorTimer = 0; }
  if(typeof fadeEventMusic === "function") fadeEventMusic(false, 0.9);
}
function startCosmosAudio(){
  if(cosmosAudioTimer || !state.sound || state.perfMode || state.eventMusic === false) return;
  if(typeof fadeEventMusic === "function") fadeEventMusic(true, 1.6);
  if(typeof sfxSoftPing === "function") sfxSoftPing();
  cosmosAudioTimer = setInterval(()=>{
    const e = worldEventActive();
    if(document.hidden || !e || !e.planetId || !state.sound || state.eventMusic === false){ stopCosmosAudio(); return; }
    if(typeof sfxSoftPing === "function") sfxSoftPing();
  }, 4000);
  cosmosMeteorTimer = setInterval(cosmosMeteorShower, 45000);
}
function syncEventFX(ev){
  const tier = ev ? eventFxTier(ev) : "";
  const big = tier === "party" || tier === "mega";
  const on = !!ev && !state.perfMode && (big || tier === "soft" || tier === "cosmos");
  document.body.classList.toggle("world-event-party", on && big);
  document.body.classList.toggle("world-event-mega", on && tier === "mega");
  document.body.classList.toggle("world-event-soft", on && tier === "soft");
  document.body.classList.toggle("world-event-cosmos", on && tier === "cosmos");
  if(on && tier === "cosmos" && ev.planet) document.documentElement.style.setProperty("--cos-planet", ev.planet.color);
  if(!on){
    clearEventFX(); stopPartyAudio(); stopSoftAudio(); stopCosmosAudio(); lastFxKey = ""; eventFxActiveTier = "";
    document.body.classList.remove("world-event-cosmos");
    return;
  }
  if(eventFxActiveTier !== tier){
    stopPartyAudio(); stopSoftAudio(); stopCosmosAudio();
    eventFxActiveTier = tier;
  }
  ensureEventFX(tier);
  const key = ev.id + "|" + ev.start;
  if(key !== lastFxKey){
    lastFxKey = key;
    if(typeof confetti === "function"){
      const colors = [ev.color || "#ff4fd8", "#ffd700", "#22d3ee", "#ffffff"];
      if(tier === "mega"){
        confetti(colors);
        setTimeout(confetti, 220);
        setTimeout(confetti, 440);
        setTimeout(confetti, 660);
      } else if(tier === "party") confetti(colors);
      else if(tier === "cosmos") confetti([ev.planet ? ev.planet.color : "#22d3ee", "#ffffff", "#a855f7"], 30);
      else confetti([ev.color || "#45e6ff", "#ffffff"], 18);
    }
  }
  if(tier === "soft") startSoftAudio();
  else if(tier === "cosmos") startCosmosAudio();
  else startPartyAudio(tier);
}
function syncChillFX(ev){
  const on = !!(ev && eventFxTier(ev) === "chill" && !state.perfMode);
  document.body.classList.toggle("world-event-chill", on);
  if(!on){ stopChillAudio(); lastChillKey = ""; return; }
  lastChillKey = ev.id + "|" + ev.start;
  startChillAudio();
}
/* Jednolity punkt sterowania muzyką eventów (używany też przez ustawienia). */
function stopEventAudio(){
  stopPartyAudio(); stopSoftAudio(); stopChillAudio(); stopCosmosAudio();
}
function refreshEventAudio(){
  const e = worldEventActive();
  if(!e || state.eventMusic === false || !state.sound || state.perfMode){ stopEventAudio(); return; }
  const tier = eventFxTier(e);
  if(tier === "chill") startChillAudio();
  else if(tier === "cosmos") startCosmosAudio();
  else if(tier === "soft") startSoftAudio();
  else startPartyAudio(tier);
}
document.addEventListener("visibilitychange", ()=>{
  if(document.hidden){ stopEventAudio(); return; }
  refreshEventAudio();
});

function renderWorldEventUI(){
  const ev = worldEventActive();
  syncEventFX(ev);
  syncChillFX(ev);
  const btn = document.getElementById("eventBtn");
  const bar = document.getElementById("eventBar");
  if(btn){
    if(ev){
      btn.classList.add("on");
      btn.classList.toggle("admin", !!ev.admin);
      btn.innerHTML = ev.icon + " " + (ev.admin ? "ADMIN" : "Event") + ' <span class="ev-cd">' + weMmss(ev.end - Date.now()) + "</span>";
      btn.title = ev.name + " — " + ev.short;
    } else {
      btn.classList.remove("on", "admin");
      btn.innerHTML = "🎉 Eventy";
      btn.title = "Losowe eventy, mini eventy i admin abuse w święta";
    }
  }
  if(bar){
    if(!ev){
      bar.hidden = true;
      bar.innerHTML = "";
      bar.className = "event-bar";
      document.body.classList.remove("world-event-on", "world-event-admin", "world-event-party", "world-event-mega", "world-event-soft", "world-event-chill");
    } else {
      bar.hidden = false;
      const tier = eventFxTier(ev);
      bar.className = "event-bar" + (ev.admin ? " admin" : "") + (tier === "mega" ? " mega" : "") + (tier === "party" ? " party" : "") + (tier === "soft" ? " soft" : "") + (tier === "chill" ? " chill" : "");
      bar.style.setProperty("--ev", ev.color || "#ffb02e");
      const ec = eventCaseForEvent(ev);
      bar.innerHTML =
        '<div class="eb-ico">' + ev.icon + '</div>' +
        '<div class="eb-main">' +
          '<div class="eb-kicker">' + (ev.admin ? "ŚWIĘTA · ADMIN ABUSE · 16:00–19:00" : "EVENT ŚWIATA · LOSOWY BONUS") + '</div>' +
          '<div class="eb-name">' + esc(ev.name) + '</div>' +
          '<div class="eb-desc">' + esc(ev.desc) + '</div>' +
          '<div class="eb-bonuses">' + weChipsHTML(ev) +
            (ec ? '<span class="ev-chip" title="' + esc(ec.name) + '">🎟️ limitowana skrzynka</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="eb-time"><b>' + weMmss(ev.end - Date.now()) + '</b><small>do końca</small></div>';
      document.body.classList.add("world-event-on");
      document.body.classList.toggle("world-event-admin", !!ev.admin);
    }
  }
}
function eventClaimKey(ev){
  return ev && ev.id ? ev.id+"|"+(ev.start || 0) : "";
}
function eventCaseClaimed(ev){
  const key = eventClaimKey(ev);
  return !!(key && state.eventClaims && state.eventClaims[key]);
}
function claimEventCase(quiet){
  const ev = worldEventActive();
  if(!ev || Date.now() >= ev.end){ if(!quiet){ sfxErr(); toast("Ten event już się zakończył.","bad"); } return; }
  const c = eventCaseForEvent(ev);
  if(!c){ if(!quiet){ sfxErr(); toast("Ten event nie ma przypisanej skrzynki.","bad"); } return; }
  const key = eventClaimKey(ev);
  if(!key) return;
  state.eventClaims = (state.eventClaims && typeof state.eventClaims === "object" && !Array.isArray(state.eventClaims)) ? state.eventClaims : {};
  if(state.eventClaims[key]){
    if(!quiet){ sfxErr(); toast("🎟️ Limitowana skrzynka z tego eventu jest już odebrana.","bad"); }
    return;
  }
  state.eventClaims[key] = true;
  state.caseStock = (state.caseStock && typeof state.caseStock === "object" && !Array.isArray(state.caseStock)) ? state.caseStock : {};
  state.caseStock[c.id] = numFrom(state.caseStock[c.id]) + 1;
  markDirty();
  save({kind:"event"});
  if(typeof renderShop === "function") renderShop(true);
  if(typeof renderBots === "function") renderBots();
  renderEvents();
  if(!quiet){
    sfxWin("covert");
    confetti([c.color, "#ffffff"]);
    toast("🎟️ <b>Limitowana skrzynka!</b> "+c.icon+" "+esc(c.name)+" czeka w zapasie w zakładce <b>Skrzynki</b> — filtr <b>🎟️ Eventowe</b>.","good");
  }
}
function weActivePanelHTML(ev, now){
  if(!ev){
    const next = worldEventState.nextAt || 0;
    const left = Math.max(0, next - now);
    return '<div class="world-card world-active empty">' +
      '<div class="wa-ico">🌙</div>' +
      '<div class="wa-main"><div class="wa-kicker">TERAZ SPOKÓJ</div>' +
      '<h3>Następny event za <b>' + weMmss(left) + '</b></h3>' +
      '<p class="muted">Eventy włączają się same co 18–42 min. Możesz też poczekać na święta i ADMIN ABUSE.</p></div>' +
      '</div>';
  }
  const total = Math.max(1, ev.end - ev.start);
  const pct = Math.max(0, Math.min(100, Math.round(((now - ev.start) / total) * 100)));
  const admin = !!ev.admin;
  const ec = eventCaseForEvent(ev);
  const claimed = eventCaseClaimed(ev);
  const ecStock = ec && typeof caseStock === "function" ? caseStock(ec.id) : 0;
  const rewardHTML = ec
    ? '<div class="event-reward' + (claimed ? " done" : "") + '">' +
        '<div class="er-ico">' + ec.icon + '</div>' +
        '<div class="er-main"><b>Limitowana skrzynka: ' + esc(ec.name) + '</b>' +
          '<span>' + (claimed
            ? (ecStock
                ? "Odebrana — czeka w zapasie w zakładce Skrzynki (szt.: " + ecStock + ")."
                : "Odebrana — ta skrzynka została już otwarta.")
            : "Odbierz ją z tego eventu. Pierwsze otwarcie gwarantuje nową broń z puli eventowej.") + '</span></div>' +
        '<button class="btn ghost" data-event-loot="' + ec.id + '">📋 Podgląd</button>' +
        '<button class="btn gold event-claim" data-event-claim="1" ' + (claimed ? "disabled" : "") + '>' + (claimed ? "✔ Odebrano" : "🎟️ Odbierz") + '</button>' +
      '</div>'
    : "";
  const t = eventFxTier(ev);
  return '<div class="world-card world-active' + (admin ? " admin" : "") + (t === "mega" ? " mega" : "") + (t === "party" ? " party" : "") + (t === "soft" ? " soft" : "") + (t === "chill" ? " chill" : "") + (t === "cosmos" ? " cosmos" : "") + '" style="--ev:' + (ev.color || "#ffb02e") + '">' +
    '<div class="wa-ico">' + ev.icon + '</div>' +
    '<div class="wa-main">' +
      '<div class="wa-kicker">' + (admin ? "ŚWIĘTA · ADMIN ABUSE" : "AKTYWNY EVENT") + '</div>' +
      '<h3>' + esc(ev.name) + '</h3>' +
      '<p>' + esc(ev.desc) + '</p>' +
      (ev.planet ? '<div class="cos-planet-info">🪐 Planeta: <b>' + esc(ev.planet.name) + '</b> · ' + esc(ev.planet.desc) + '</div>' : '') +
      (eventFlavor(ev) ? '<div class="wa-flavor">„' + esc(eventFlavor(ev)) + '"</div>' : '') +
      '<div class="ev-chips">' + weChipsHTML(ev) + '</div>' +
      '<div class="wa-progress"><i style="width:' + pct + '%"></i></div>' +
      '<div class="wa-foot"><span>Start: <b>' + weClock(ev.start) + '</b></span><span>Koniec: <b>' + weClock(ev.end) + '</b></span><span>Pozostało: <b>' + weMmss(ev.end - now) + '</b></span></div>' +
      rewardHTML +
    '</div>' +
    '<div class="wa-time"><b>' + weMmss(ev.end - now) + '</b><small>do końca</small></div>' +
    '</div>';
}
function weEventCardHTML(def, ev){
  const active = ev && ev.id === def.id;
  const ec = eventCaseForEvent(def);
  const tier = eventFxTier(def);
  const badgeCls = tier === "mega" ? " mega" : tier === "party" ? " party" : tier === "soft" ? " soft" : tier === "chill" ? " chill" : tier === "cosmos" ? " cosmos" : "";
  const badgeTxt = tier === "mega" ? "💥 MEGA" : tier === "party" ? "🎉 IMPREZA" : tier === "soft" ? "✨ DELIKATNE" : tier === "chill" ? "🎧 CHILL" : tier === "cosmos" ? "🌌 KOSMOS" : active ? "AKTYWNY" : "LOSOWY";
  return '<div class="world-card event-def' + (active ? " active" : "") + '" style="--ev:' + def.color + '">' +
    '<div class="ed-top"><span class="ed-ico">' + def.icon + '</span><span class="ed-badge' + badgeCls + '">' + badgeTxt + '</span></div>' +
    '<h4>' + esc(def.name) + '</h4>' +
    '<p>' + esc(def.desc) + '</p>' +
    (eventFlavor(active ? ev : def) ? '<div class="ed-flavor">„' + esc(eventFlavor(active ? ev : def)) + '"</div>' : '') +
    (active && ev.planet ? '<div class="cos-planet-info">🪐 ' + esc(ev.planet.name) + ' · ' + esc(ev.planet.desc) + '</div>' : '') +
    '<div class="ev-chips">' + weChipsHTML(active ? ev : def) + '</div>' +
    (ec ? '<div class="ed-reward">🎟️ Limitowana skrzynka: <b>' + esc(ec.name) + '</b></div>' : '') +
    '<div class="ed-meta">Czas: <b>' + Math.round(def.dur / WE_MIN) + ' min</b> · szansa: <b>' + (def.weight >= 3 ? "wysoka" : def.weight === 2 ? "średnia" : "niska") + '</b></div>' +
    '</div>';
}
function weHolidayHTML(now){
  const active = worldEventActive();
  const adminActive = active && active.admin;
  const next = weNextAdminWindow(now);
  const nextHolidays = weNextHolidays(now, 5);
  const nextStart = next ? next.start : 0;
  const left = next ? Math.max(0, nextStart - now) : 0;
  const nextTxt = next ? (weDay(next.start) + " · " + weClock(next.start) + "–" + weClock(next.end)) : "brak w najbliższym roku";
  const list = nextHolidays.map(h => '<div class="holiday-row"><span>' + esc(h.name) + '</span><b>' + weDay(h.window.start) + '</b><small>16:00–19:00</small></div>').join("");
  return '<div class="world-card holiday-card' + (adminActive ? " admin" : "") + '">' +
    '<div class="hc-head"><div><div class="wa-kicker">👑 ADMIN ABUSE</div><h3>Święta = prezenty od admina</h3></div><span class="hc-badge">' + (adminActive ? "TRWA" : "16:00–19:00") + '</span></div>' +
    '<p class="muted">W każde polskie święto między <b>16:00 a 19:00</b> admin włącza wszystkie efekty eventowe, dodaje monety i dorzuca darmowe skrzynki.</p>' +
    '<div class="holiday-next"><span>Najbliższe okno:</span><b>' + esc(nextTxt) + '</b>' + (next ? '<small>za ' + weMmss(left) + '</small>' : '') + '</div>' +
    '<div class="holiday-list">' + list + '</div>' +
    '</div>';
}
function weHistoryHTML(){
  const h = worldEventState.history || [];
  if(!h.length) return '<div class="world-card history-card"><div class="wa-kicker">HISTORIA</div><p class="muted">Tu pojawią się zakończone eventy.</p></div>';
  return '<div class="world-card history-card"><div class="wa-kicker">HISTORIA EVENTÓW</div><div class="hist-list">' +
    h.slice(0, 6).map(x => '<div class="hist-row"><span class="hist-ico">' + (x.icon || "🎉") + '</span><b>' + esc(x.name || x.id) + '</b><small>' + weDay(x.start) + " · " + weClock(x.start) + "–" + weClock(x.end) + '</small></div>').join("") +
    '</div></div>';
}
function renderEvents(withBar){
  if(withBar !== false) renderWorldEventUI();
  const now = Date.now();
  const ev = worldEventActive();
  const activeEl = document.getElementById("eventActivePanel");
  if(activeEl) activeEl.innerHTML = weActivePanelHTML(ev, now);
  const miniEl = document.getElementById("miniEventPanel");
  if(miniEl) miniEl.innerHTML = miniEventPanelHTML(now);
  const listEl = document.getElementById("eventList");
  if(listEl) listEl.innerHTML = WORLD_EVENTS.map(def => weEventCardHTML(def, ev)).join("");
  const holEl = document.getElementById("eventHolidayPanel");
  if(holEl) holEl.innerHTML = weHolidayHTML(now);
  if(typeof renderXmasPanel === "function") renderXmasPanel(now);
  const histEl = document.getElementById("eventHistoryPanel");
  if(histEl) histEl.innerHTML = weHistoryHTML();
}

/* --------------------------- reset / start --------------------------- */
function worldEventReset(){
  try{ localStorage.removeItem(WORLD_EVENT_KEY); }catch(e){}
  worldEventState = {
    active: null,
    nextAt: Date.now() + WE_FIRST_DELAY,
    history: [],
    adminRewardAt: 0,
    adminCaseAt: 0,
    adminRewardCount: 0
  };
  worldEventSyncGlobal();
  if(typeof miniEventReset === "function") miniEventReset();
  if(typeof xmasReset === "function") xmasReset();
  renderWorldEventUI();
  if(typeof currentView !== "undefined" && currentView === "events") renderEvents();
}

/* start modułu */
worldEventLoad();
miniEventLoad();
if(document.getElementById("eventBtn")){
  document.getElementById("eventBtn").addEventListener("click", () => switchView("events"));
}
worldEventTimer = setInterval(worldEventTick, WE_TICK_MS);
document.addEventListener("visibilitychange", () => { if(!document.hidden) worldEventTick(); });
renderWorldEventUI();
renderMiniEventPanel();
renderMiniEventPill();
const miniPill = document.getElementById("miniEventPill");
if(miniPill){
  const openMiniEvents = () => {
    switchView("events");
    setTimeout(() => {
      const panel = document.getElementById("miniEventPanel");
      if(panel) panel.scrollIntoView({ behavior:"smooth", block:"center" });
    }, 60);
  };
  miniPill.addEventListener("click", openMiniEvents);
  miniPill.addEventListener("keydown", (e) => {
    if(e.key === "Enter" || e.key === " "){
      e.preventDefault();
      openMiniEvents();
    }
  });
}
const eventActiveEl = document.getElementById("eventActivePanel");
if(eventActiveEl){
  eventActiveEl.addEventListener("click", (e) => {
    const loot = e.target.closest("[data-event-loot]");
    if(loot){
      if(typeof showLoot === "function") showLoot(loot.dataset.eventLoot);
      return;
    }
    if(e.target.closest("[data-event-claim]")) claimEventCase();
  });
}
setTimeout(worldEventTick, 1200);

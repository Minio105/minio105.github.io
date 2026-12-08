"use strict";

/* =======================================================================
   ❓ SAMOUCZEK GLOBALNY — wspólny system dla całej gry.
   Jeden overlay, podświetlanie elementu, skip w rogu, zapis per-sekcja.
   ======================================================================= */
const TUTORIALS = {};
function tutorialRegister(key, def){ if(def && def.steps && def.steps.length) TUTORIALS[key]=def; }

/* --- rejestr sekcji --- */
tutorialRegister("start", {icon:"🏠", name:"Start", steps:[
  {sel:".start-hero", text:"Tu widzisz swoją rangę, postęp do kolejnej i saldo monet. Awanse dają darmowe skrzynki i diamenty."},
  {sel:"#startGrid", text:"Skrót do wszystkiego, co trzeba odebrać: bonus, eventy, misje, sezon, liga i arcade. Zielona poświata oznacza gotową nagrodę."},
  {sel:".start-actions", text:"Otwórz ostatnią skrzynkę, odbierz wszystko naraz, przejdź do arcade lub sprzedaj śmieci jednym kliknięciem."},
  {sel:"#nextGoalBar", text:"Pasek celu podpowiada, co robić dalej w aktualnej sekcji. Zmienia się automatycznie przy przełączaniu zakładek."}
]});
tutorialRegister("shop", {icon:"🗝️", name:"Skrzynki", steps:[
  {sel:"#caseFilters", text:"Filtry dzielą skrzynki na grupy — od zwykłych po ULTRA i limitowane. Wybierz grupę, żeby zawęzić listę."},
  {sel:"#caseGrid", text:"Kliknij kafelek, aby otworzyć skrzynkę. Cena rośnie wraz z rzadkością — najdroższe są na końcu. Otwarcie zużywa monety."},
  {sel:"#shopHint", text:"Podpowiedź pokazuje m.in. aktywne promocje ihot skrzynki. Sprawdzaj ją przed zakupem."},
  {sel:"#nextGoalBar", text:"Cel pod paskiem mówi, ile brakuje Ci do najdroższej skrzynki lub następnej rangi."}
]});
tutorialRegister("bots", {icon:"🤖", name:"Bazar botów", steps:[
  {sel:".bot-note", text:"Boty mają ograniczony zapas i własną reputację. Zielona plakietka to okazja, czerwona — przepłacanie."},
  {sel:"#botGrid", text:"Kupuj tutaj bronie, skrzynki i walizki. Kupione skrzynki lądują w zapasie w zakładce Skrzynki i są jednorazowe."},
  {sel:"#blackMarket", text:"Czarny rynek ma jedną wyjątkową ofertę tygodnia — walizkę, nóż albo rzadki kod. Odnowi się sam."},
  {sel:"#bazarWeekly", text:"Trzy kontrakty tygodniowe liczą się same. Postęp i nagrody odbierzesz właśnie tutaj."}
]});
tutorialRegister("market", {icon:"🛒", name:"Sklep", steps:[
  {sel:"#shopHappy", text:"Happy Hour daje przeceny przez ograniczony czas. Pasek informuje, ile zostało."},
  {sel:"#shopGrid", text:"Kupujesz tu przedmioty i pakiety. Kliknij ofertę, aby zobaczyć szczegóły i cenę."},
  {sel:"#eventGrid", text:"Oferty eventowe są dostępne tylko podczas aktywnych wydarzeń — sprawdzaj je często."},
  {sel:"#packResult", text:"Po zakupie pakietu wynik pojawi się tutaj. Pakiety można też otwierać z ekwipunku."}
]});
tutorialRegister("codes", {icon:"🔑", name:"Kody", steps:[
  {sel:"#codeInput", text:"Wpisz kod z wielkimi literami i zatwierdź. Kody jednorazowe działają tylko raz na profil."},
  {sel:"#codeRedeem", text:"Przycisk odbiera nagrodę. Jeśli kod jest nieprawidłowy lub użyty, zobaczysz komunikat."},
  {sel:"#dailyCodeCard", text:"Kod dnia odnawia się codziennie — odebranie go jest darmowe."},
  {sel:"#codeOwned", text:"Twoja kolekcja kodów. Niektóre wypadają też bardzo rzadko ze skrzynek."}
]});
tutorialRegister("inv", {icon:"🎒", name:"Ekwipunek", steps:[
  {sel:"#invSearch", text:"Szukaj broni, skina lub skrzynki. Wpisz fragment nazwy — lista filtruje się na bieżąco."},
  {sel:"#invFilter", text:"Filtruj po rzadkości, ulubionych lub duplikatach. ♥ chroni przedmiot przed sprzedażą."},
  {sel:"#invGrid", text:"Kliknij przedmiot, aby go sprzedać. Drogie rzeczy wymagają potwierdzenia."},
  {sel:"#invClear", text:"Ten przycisk czyści jednocześnie szukanie, filtr i sortowanie — wracasz do domyślnego widoku."}
]});
tutorialRegister("stats", {icon:"📊", name:"Statystyki", steps:[
  {sel:"#view-stats .sec-title", text:"Pełny przegląd postępu: otwarcia, noże, wygrane, album, efekty i rekordy."},
  {sel:"#statGrid", text:"Każda kafelka to licznik z całej gry. Statystyki rosną automatycznie — nie odbierasz ich ręcznie."},
  {sel:"#nextGoalBar", text:"Podpowiedź pokazuje, który system warto rozwijać jako następny."}
]});
tutorialRegister("journal", {icon:"📜", name:"Dziennik", steps:[
  {sel:"#goalMap", text:"Mapa celów pokazuje postęp w całej grze — rangi, album, skrzynki ULTRA, bitwy, bossowie, liga, arcade i sezon. Wypełniony pasek oznacza cel osiągnięty."},
  {sel:"#journalFilters", text:"Filtry dzielą wydarzenia na dropy, rekordy, bossów, bitwy, arcade, lot, rangi i skrzynki."},
  {sel:"#journalBody", text:"Każdy rzadki drop, rekord, wygrana bitwa i nowy wynik arcade zapisuje się tutaj sam. Wpis znika dopiero po 250 wydarzeniach."},
  {sel:".j-pin", text:"Kliknij 📌 przy wpisie, aby przypiąć go na ekranie Start. Ponowny klik odbija przypięcie."}
]});
tutorialRegister("up", {icon:"🚀", name:"Ulepszenia", steps:[
  {sel:"#upHint", text:"Ulepszenia są trwałe — kupione poziomy zostają w zapisie i działają we wszystkich systemach."},
  {sel:"#upGrid", text:"Kupuj poziomy za monety. Każdy ma własny limit i rosnącą cenę."},
  {sel:"#nextGoalBar", text:"Cel pod paskiem podpowiada, na co zbierać dalej."}
]});
tutorialRegister("battle", {icon:"⚔️", name:"Bitwy", steps:[
  {sel:".battle-note", text:"Wybierasz skrzynkę i liczbę losowań. Wygrywa strona z wyższą sumą wartości; przy remisie decyduje najlepszy tier."},
  {sel:"#battlePick", text:"Wybierz skrzynkę do puli. Twoje 🎯 Szczęście i 🔪 Łowca Noży działają tylko dla Ciebie."},
  {sel:"#battleSize", text:"Więcej skrzynek to większa stawka i większy potencjalny zysk. Walka 5×5 ma rabat dzięki perkowi Hurt."},
  {sel:".battle-go", text:"Walcz, włącz auto-walkę, zmierz się z bossem albo wejdź do Królowej Góry. Koszt stawki widzisz obok."}
]});
tutorialRegister("album", {icon:"📖", name:"Album", steps:[
  {sel:"#albSum", text:"Podsumowanie: ile skinów odkryłeś i ile brakuje do kompletu."},
  {sel:"#albPick", text:"Wybierz skrzynkę, aby zobaczyć tylko jej skiny. Odkrycie nowego skina zapisuje się samo."},
  {sel:"#albBody", text:"Szare kafelki jeszcze nieodkryte. Album daje stały bonus −5% przy otwieraniach swoich skrzynek."}
]});
tutorialRegister("daily", {icon:"🎯", name:"Misje", steps:[
  {sel:"#dailyHub", text:"Centrum misji dziennych i tygodniowych. Chain rośnie, gdy wykonujesz zadania bez odbierania nagród."},
  {sel:"#missionGrid", text:"Misje dzienne odnawiają się co dzień. Kliknij gotową, aby odebrać nagrodę."},
  {sel:"#weeklyGrid", text:"Misje tygodniowe mają większe cele i nagrody. Resetują się co 7 dni."},
  {sel:"#skinContracts", text:"Trzy kontrakty dziennie wskazują konkretne skiny z albumu. Postęp liczy się sam przy pierwszym odkryciu broni — nagrodę odbierzesz tutaj."}
]});
tutorialRegister("casino", {icon:"🎰", name:"Kasyno", steps:[
  {sel:".casino-hero", text:"Wszystkie gry dzielą jedną pulę monet i ligę. Wygrane z dowolnej gry liczą się do rankingu tygodniowego."},
  {sel:"#casinoRankBox", text:"Rangi kasyna rosną razem z EXP. Awans daje skrzynkę, monety i diamenty."},
  {sel:"#casinoSubTabs", text:"Wybierz grę: klasyczne kasyno, upgrader, Astral Run lub pięć gier arcade. Każda ma własny samouczek."},
  {sel:"#casinoGrid", text:"Panel wybranej gry. Używaj ❓ Samouczek w rogu, żeby przypomnieć sobie zasady w dowolnym momencie."}
]});
tutorialRegister("events", {icon:"🎉", name:"Eventy", steps:[
  {sel:"#eventBtn", text:"Event świata trwa ograniczony czas. Pasek na górze pokazuje, ile zostało."},
  {sel:"#eventActivePanel", text:"Aktywny event zmienia zasady gry i odblokowuje limitowane nagrody."},
  {sel:"#eventList", text:"Lista wszystkich wydarzeń i ich efektów. Specjalne dni mają własne mini eventy."},
  {sel:"#miniEventPill", text:"Kliknij ten badge, aby zobaczyć szczegóły mini eventu bez wychodzenia z gry."}
]});
tutorialRegister("season", {icon:"🏆", name:"Sezon", steps:[
  {sel:"#view-season .sec-title", text:"Sezon to długa progresja z własnymi nagrodami. Poziomy odblokowują się wraz z EXP."},
  {sel:"#seasonBody", text:"Przewiń ścieżkę, aby zobaczyć nagrody. Free, premium i Karnet Mistrza mają osobne pule."},
  {sel:"#nextGoalBar", text:"Podpowiedź mówi, ile nagród sezonu czeka na odbiór."}
]});
tutorialRegister("flight", {icon:"✈️", name:"Astral Run", steps:[
  {sel:"#flightCanvas", text:"Latasz samolotem, który strzela sam. WASD, strzałki albo palec sterują ruchem. Meteory możesz rozbijać."},
  {sel:"#flightFocusBtn", text:"Focus zwalnia samolot i ułatwia celowanie. Rapid przyspiesza ogień po aktywacji."},
  {sel:"#flightPlaneGrid", text:"Rzadkie samoloty wypadają z samolotów wroga. Każdy ma inne statystyki i wygląd."},
  {sel:"#flightHangar", text:"Trwałe ulepszenia kadłuba, silnika, działka i szybkości kupujesz tutaj za monety."}
]});

/* --- samouczki arcade (rejestr wspólny) --- */
tutorialRegister("sniper", {icon:"🕵️", name:"Snajper", steps:[
  {sel:"#sniperHud", text:"Pulpit: wynik, czas, trafienia i seria. Seria rośnie przy trafieniach, spada przy pudle lub przegapionym celu."},
  {sel:"#sniperFocusBtn", text:"Przytrzymaj Shift, spację albo ten przycisk, żeby wyhamować wiatr. Oddech się zużywa i regeneruje."},
  {sel:"#sniperCanvas", text:"Klikaj w niebieskie cele. Mały, ciemny środek to headshot — daje najwięcej punktów."},
  {sel:"#sniperChallenge", text:"Wyzwanie dnia i boty to darmowe cele. Pobicie bota daje odznakę."}
]});
tutorialRegister("aim", {icon:"🔫", name:"Strzelnica", steps:[
  {sel:"#aimHud", text:"Pulpit pokazuje wynik, czas, trafienia i mnożnik serii do ×9."},
  {sel:"#aimCanvas", text:"Cele wyskakują na krótko i poruszają się. Klikaj je od razu."},
  {sel:"#aimChallenge", text:"Wyzwanie dnia i trzej botowie wyznaczają cele punktowe bez opłaty."},
  {sel:"#aimPauseBtn", text:"W każdej chwili możesz zatrzymać grę przyciskiem Pauza."}
]});
tutorialRegister("defuse", {icon:"🧨", name:"Defuse", steps:[
  {sel:"#defuseHud", text:"Masz 75 sekund i tylko 3 błędy. Pasek czasu jest też na planszy."},
  {sel:"#defuseCanvas", text:"Najpierw zobaczysz przewody z numerami. Zapamiętaj kolejność."},
  {sel:"#defuseCanvas", text:"Potem numery znikają. Klikaj przewody w tej kolejności — pomyłka zabiera 2 sekundy."},
  {sel:"#defuseChallenge", text:"Rozbrojone rundy dają bonus monet i liczą się do misji."}
]});
tutorialRegister("magnet", {icon:"🧲", name:"Magnes", steps:[
  {sel:"#magnetHud", text:"Wynik, czas, życia i liczba złapanych rzeczy. Bombę tracisz życie — masz trzy."},
  {sel:"#magnetCanvas", text:"Prowadź wiadrem myszką lub palcem. Łap monety i skiny, omijaj bomby."},
  {sel:"#magnetCanvas", text:"Magnes przyciąga, zielony spowalnia, różowy ×2 podwaja monety."},
  {sel:"#magnetChallenge", text:"Wyzwanie dnia i boty pokazują, ile punktów warto złapać."}
]});
tutorialRegister("knife", {icon:"🔪", name:"Knife Flip", steps:[
  {sel:"#knifeHud", text:"Masz 5 żyć i 60 sekund. Combo mnoży punkty."},
  {sel:"#knifeCanvas", text:"Wskaźnik biega po pasku. Kliknij lub naciśnij Space w zielonym polu."},
  {sel:"#knifeCanvas", text:"Trafienie zwęża pole i przyspiesza wskaźnik. Pudło zabiera życie."},
  {sel:"#knifeChallenge", text:"Pokonaj botów i wypełnij wyzwanie dnia — bez wydawania monet."}
]});
tutorialRegister("snowballs", {icon:"❄️", name:"Śnieżki", steps:[
  {sel:"#snowballsHud", text:"Masz 45 sekund. Wynik, trafienia i seria mnożnika są na pulpicie."},
  {sel:"#snowballsCanvas", text:"Klikaj pojawiające się śnieżki myszką lub palcem. Możesz też nacisnąć Space."},
  {sel:"#snowballsCanvas", text:"Każde trafienie podnosi serię i punkty. Pudło lub przegapienie śnieżki zeruje serię."},
  {sel:"#snowballsChallenge", text:"Dobre wyniki dają 🎄 bombki na choinkę — im wyższy wynik, tym więcej."}
]});

tutorialRegister("tree", {icon:"🎄", name:"Choinka", steps:[
  {sel:"#treeBody .tree-toolbar", text:"Tu zawieszasz bombki. Każda daje trwale +2% EXP, a co 6 +1% szansy na efekt broni."},
  {sel:"#treeBody .tree-stage", text:"Choinka pokazuje 24 miejsca. Zapełnij je bombkami z otwierania skrzynek i z gry ❄️ Śnieżki."},
  {sel:"#treeBody .tree-tier-grid", text:"Progi 6, 12, 18 i 24 bombek odblokowują jednorazowe nagrody — pamiętaj, żeby je odebrać."}
]});

/* --- silnik --- */
let TUT_EL = null;
let tutState = null;
const ARCADE_KEYS = ["sniper","aim","defuse","magnet","knife","snowballs"];
function tutorialSeen(key){ return !!(state.tutorialDone && state.tutorialDone[key]) || !!(state.arcadeTutorial && state.arcadeTutorial[key]); }
function tutorialActive(){ return !!(tutState && tutState.active); }
function tutorialMark(key){
  state.tutorialDone = state.tutorialDone || {}; state.tutorialDone[key]=true;
  if(ARCADE_KEYS.indexOf(key)>=0){ state.arcadeTutorial=state.arcadeTutorial||{}; state.arcadeTutorial[key]=true; }
  markDirty(); save();
}
function tutorialEnsure(){
  if(TUT_EL) return TUT_EL;
  const el=document.createElement("div");
  el.className="arcade-tut"; el.id="arcadeTutorial";
  el.innerHTML=`<div class="tut-hole"></div>
    <div class="tut-card" role="dialog" aria-modal="true" aria-labelledby="tutTitle">
      <span class="tut-step" id="tutStep"></span><h4 id="tutTitle">Samouczek</h4><p id="tutText"></p>
      <div class="tut-actions"><button class="tb-btn" id="tutPrev">← Wstecz</button><button class="btn primary" id="tutNext">Dalej →</button></div>
    </div>
    <button class="tut-skip" id="tutSkip" title="Zakończ samouczek">⏭ Pomiń samouczek</button>`;
  document.body.appendChild(el);
  const q=s=>el.querySelector(s);
  q("#tutPrev").addEventListener("click",()=>tutorialShow(tutState.index-1));
  q("#tutNext").addEventListener("click",()=>{
    if(!tutState) return;
    if(tutState.index>=tutState.steps.length-1) tutorialEnd(false); else tutorialShow(tutState.index+1);
  });
  q("#tutSkip").addEventListener("click",()=>tutorialEnd(true));
  document.addEventListener("keydown",e=>{
    if(!tutorialActive()) return;
    if(e.key==="Escape"){ e.preventDefault(); tutorialEnd(true); }
    else if(e.key==="Enter"){ e.preventDefault(); q("#tutNext").click(); }
  },true);
  TUT_EL=el; return el;
}
function tutorialShow(i){
  if(!tutorialActive()) return;
  i=Math.max(0,Math.min(tutState.steps.length-1,i)); tutState.index=i;
  const step=tutState.steps[i], el=tutorialEnsure(), q=s=>el.querySelector(s), def=TUTORIALS[tutState.key];
  q("#tutTitle").textContent=def.icon+" "+def.name+" — krok "+(i+1);
  q("#tutText").textContent=step.text;
  q("#tutStep").textContent=(i+1)+" / "+tutState.steps.length;
  q("#tutPrev").disabled=i===0;
  q("#tutNext").textContent=i>=tutState.steps.length-1?"✅ Gotowe":"Dalej →";
  el.classList.add("show");
  const target=document.querySelector(step.sel);
  if(!target) return;
  target.scrollIntoView({block:"center",behavior:"auto"});
  const r=target.getBoundingClientRect(), pad=8, hole=q(".tut-hole");
  hole.style.left=(r.left-pad)+"px"; hole.style.top=(r.top-pad)+"px";
  hole.style.width=(r.width+pad*2)+"px"; hole.style.height=(r.height+pad*2)+"px";
  const card=q(".tut-card"), cw=card.offsetWidth||330, ch=card.offsetHeight||160;
  let top=r.bottom+14; if(top+ch>window.innerHeight-16) top=Math.max(16,r.top-ch-14);
  card.style.left=Math.min(Math.max(16,r.left),window.innerWidth-cw-16)+"px";
  card.style.top=top+"px";
}
function tutorialStart(key,opts){
  opts=opts||{};
  if(tutorialActive() || !TUTORIALS[key]) return;
  if(!opts.force && tutorialSeen(key)) return;
  if(ARCADE_KEYS.indexOf(key)>=0 && typeof arcade!=="undefined" && arcade[key] && arcade[key].mode==="playing" && typeof arcadePause==="function") arcadePause(key,true);
  tutState={active:true,key,index:0,steps:TUTORIALS[key].steps};
  tutorialEnsure(); tutorialShow(0);
}
function tutorialEnd(skipped){
  if(!tutorialActive()) return;
  const key=tutState.key;
  tutorialMark(key);
  tutState.active=false; tutState=null;
  if(TUT_EL) TUT_EL.classList.remove("show");
  if(!skipped && typeof sfxWin==="function") sfxWin("classified");
  if(ARCADE_KEYS.indexOf(key)>=0 && typeof currentView!=="undefined" && currentView==="casino" && typeof casinoSubtab!=="undefined" && casinoSubtab===key && typeof renderArcade==="function") renderArcade(key);
}
function tutorialAuto(key){
  if(tutorialActive() || tutorialSeen(key) || !TUTORIALS[key]) return;
  setTimeout(()=>tutorialStart(key),140);
}
function tutorialFabEnsure(){
  if(document.getElementById("tutorialHelpFab")) return;
  const b=document.createElement("button");
  b.id="tutorialHelpFab"; b.className="tutorial-fab";
  b.title="Samouczek tej sekcji"; b.setAttribute("aria-label","Samouczek tej sekcji");
  b.textContent="❓";
  b.addEventListener("click",()=>{
    let key=currentView;
    if(currentView==="casino" && typeof casinoSubtab!=="undefined" && TUTORIALS[casinoSubtab]) key=casinoSubtab;
    if(TUTORIALS[key]) tutorialStart(key,{force:true});
    else if(typeof toast==="function") toast("Brak samouczka dla tej sekcji.","bad");
  });
  document.body.appendChild(b);
}
tutorialFabEnsure();

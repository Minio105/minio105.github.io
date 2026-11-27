"use strict";

/* =======================================================================
   😄 FUN — komentator, żarty botów, złośliwe osiągnięcia (dane w daily.js),
   inwazja pingwinów, admin abuse i easter egg SIMPLE.
   Wszystkie teksty i grafiki są oryginalne. Nic nie psuje zapisu.
   ======================================================================= */
const FUN_LINES = {
  drop:["No i przytrafił się random.","Gratulacje, masz broń. I problem z portfelem.",
        "Nie pytaj, skąd to mam.","To nie był bug. To był content.","Legalne. Prawie."],
  battle:["Dobra, widzę, że dziś się nie gadamy.","Wygrałeś. Nikt nie jest bardziej zaskoczony niż ja.",
          "Pula się zgodziła na porażkę.","Even bot by to przegrał. Ten z bazy."],
  boss:["Miałem zły dzień. I zły programista.","Boss przegrał, bo nie miał VIP-a.",
        "Ręka boli, ale reputacja rośnie.","Golem wciąż twierdzi, że miał zły serwer."],
  miss:["Even bot by trafił. Ten z bazy.","Pudło. Celownik był gdzie indziej. Jak twoje myśli.",
        "Nóż poleciał. Duma też.","Saper: To była taktyczna kura."],
  arcade:["Arcade mówi: jeszcze raz. Portfel mówi: nie.","Rekord? To był szczęśliwy klik.",
          "Boty oglądają i uczą się złych nawyków."],
  casino:["Koło wie lepiej. Nie pytaj dlaczego.","Bot przegrał, ale wciąż twierdzi, że ma system.",
          "Moneta wylądowała idealnie. Jak zawsze."],
  generic:["Nic się nie dzieje. Widzisz?","Admin mówi: spokojnie, to tylko rozrywka.","Bot kiwa głową. Nikt nie wie czemu."]
};
const FUN_BOTS = [
  {icon:"🤖",name:"Bot Marcin"},{icon:"🧨",name:"Saper"},{icon:"🛠️",name:"Admin"},{icon:"🕶️",name:"Vince"}
];
let funLastComment = 0;
let funLastSimple = 0;
let funCommentTimer = null;
let funBubble = null;

function funSay(icon,name,text){
  if(!funBubble){
    funBubble=document.createElement("div");
    funBubble.id="funCommentator";
    funBubble.className="fun-commentator";
    funBubble.setAttribute("aria-live","polite");
    document.body.appendChild(funBubble);
  }
  funBubble.innerHTML=`<span class="fc-ico">${icon||"🤖"}</span><div class="fc-body"><b>${name||"Bot"}</b><span>${text||""}</span></div>`;
  funBubble.classList.add("show");
  clearTimeout(funCommentTimer);
  funCommentTimer=setTimeout(()=>funBubble.classList.remove("show"),3400);
  if(state.sound && !state.perfMode && typeof beep==="function"){
    beep(660,.05,"square",.012); beep(880,.06,"square",.012,.06);
  }
}

function funComment(kind,data){
  const now=Date.now();
  if(now-funLastComment<3500) return;
  if(Math.random()>0.62) return;
  funLastComment=now;
  const pool=FUN_LINES[kind]||FUN_LINES.generic;
  const bot=FUN_BOTS[Math.floor(Math.random()*FUN_BOTS.length)];
  let line=pool[Math.floor(Math.random()*pool.length)];
  if(kind==="drop" && data && data.w) line+=" ("+String(data.w).slice(0,14)+")";
  funSay(bot.icon,bot.name,line);
}

function funBotQuote(){
  const sellers=(typeof BOT_SELLERS!=="undefined")?BOT_SELLERS:[];
  if(!sellers.length) return;
  const s=sellers[Math.floor(Math.random()*sellers.length)];
  const quotes=(typeof BOT_QUOTES!=="undefined"&&BOT_QUOTES[s.id])?BOT_QUOTES[s.id]:[s.line];
  funLastComment=Date.now();
  funSay(s.icon,s.name,quotes[Math.floor(Math.random()*quotes.length)]);
}

/* --- 🐧 Inwazja pingwinów — tryb wizualny aktywnego eventu --- */
function funPenguinTick(){
  const ev=(typeof worldEventActive==="function")?worldEventActive():null;
  const on=!!(ev&&ev.id==="penguin_invasion");
  document.body.classList.toggle("penguin-invasion",on);
  let layer=document.getElementById("penguinLayer");
  if(on && !layer){
    layer=document.createElement("div");
    layer.id="penguinLayer"; layer.className="penguin-layer"; layer.setAttribute("aria-hidden","true");
    for(let i=0;i<14;i++){
      const p=document.createElement("span");
      p.className="penguin";
      p.textContent="🐧";
      p.style.left=(Math.random()*96)+"%";
      p.style.animationDelay=(-Math.random()*18)+"s";
      p.style.animationDuration=(14+Math.random()*12)+"s";
      p.style.fontSize=(16+Math.random()*20)+"px";
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    funSay("🐧","Admin","Pingwiny są wszędzie. Nie pytaj dlaczego.");
  } else if(!on && layer){
    layer.remove();
  }
}
setInterval(funPenguinTick,4000);
funPenguinTick();

/* --- 🛠️ Admin Abuse — czysto kosmetyczny żart, bez zmiany szans --- */
const FUN_ADMIN_MODES=[
  {cls:"fun-tilt",    text:"Administratorski żart: ekran lekko się przechyla. Szanse nietknięte."},
  {cls:"fun-glow",    text:"Administratorski żart: wszystko świeci. To tylko styl."},
  {cls:"fun-slowzoom",text:"Administratorski żart: powiększenie włączone. Nic nie stracisz."}
];
let funAdminTimer=null;
function funAdminTrigger(){
  if(state.perfMode||state.reduceMotion||typeof document.hidden!=="undefined"&&document.hidden) return;
  if(document.body.classList.contains("fun-admin")) return;
  const m=FUN_ADMIN_MODES[Math.floor(Math.random()*FUN_ADMIN_MODES.length)];
  document.body.classList.add("fun-admin",m.cls);
  funSay("🛠️","Admin",m.text);
  clearTimeout(funAdminTimer);
  funAdminTimer=setTimeout(()=>document.body.classList.remove("fun-admin",m.cls),22000);
}
setInterval(()=>{ if(Math.random()<0.10) funAdminTrigger(); },60000);

/* --- ⌨️ Easter egg: wpisz SIMPLE --- */
let funKeyBuffer="";
function funSimpleRain(){
  let layer=document.getElementById("simpleRain");
  if(!layer){
    layer=document.createElement("div");
    layer.id="simpleRain"; layer.className="simple-rain"; layer.setAttribute("aria-hidden","true");
    document.body.appendChild(layer);
  }
  for(let i=0;i<18;i++){
    const s=document.createElement("span");
    s.textContent="SIMPLE";
    s.style.left=(Math.random()*100)+"%";
    s.style.animationDelay=(Math.random()*1.2)+"s";
    s.style.fontSize=(12+Math.random()*18)+"px";
    layer.appendChild(s);
    setTimeout(()=>s.remove(),3600);
  }
  setTimeout(()=>{ if(layer && !layer.children.length) layer.remove(); },4200);
}
function funTriggerSimple(){
  const now=Date.now();
  if(now-funLastSimple<30000) return;
  funLastSimple=now;
  state.coins=numFrom(state.coins)+1;
  state.stats.earned=numFrom(state.stats.earned)+1;
  markDirty(); save();
  if(typeof renderBalance==="function") renderBalance();
  if(typeof toast==="function") toast("✨ <b>SIMPLE</b> — jedna moneta na zachętę. Admin twierdzi, że to nie był easter egg.","good");
  funSay("🛠️","Admin","Wpisano SIMPLE. Gratulacje, odkryłeś coś, co i tak wszyscy wiedzieli.");
  funSimpleRain();
  if(state.sound&&!state.perfMode&&typeof sfxWin==="function") sfxWin("classified");
}
document.addEventListener("keydown",e=>{
  const t=e.target;
  if(t && (t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable)) return;
  funKeyBuffer=(funKeyBuffer+String(e.key||"").toLowerCase()).slice(-10);
  if(funKeyBuffer.endsWith("simple")){ funKeyBuffer=""; funTriggerSimple(); }
});

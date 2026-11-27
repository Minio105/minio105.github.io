"use strict";

/* =======================================================================
   ✨ POLISH —全局 dostępność, semantyka i drobne udogodnienia UI.
   Nic nie zmienia w ekonomii — tylko ARIA, klawiatura i spójność.
   ======================================================================= */
(function(){
  const decorated = new WeakSet();

  function decorateProgress(root){
    (root||document).querySelectorAll("i[style*='width:']").forEach(i=>{
      const p=i.parentElement;
      if(!p || decorated.has(p)) return;
      const cls=String(p.className||"");
      if(!/bar|track|progress/i.test(cls)) return;
      const m=/([\d.]+)\s*%/.exec(String(i.getAttribute("style")||""));
      if(!m) return;
      const v=Math.max(0,Math.min(100,Math.round(parseFloat(m[1]))));
      decorated.add(p);
      p.setAttribute("role","progressbar");
      p.setAttribute("aria-valuemin","0");
      p.setAttribute("aria-valuemax","100");
      p.setAttribute("aria-valuenow",String(v));
    });
  }

  function decorateViews(root){
    (root||document).querySelectorAll(".view").forEach(v=>{
      v.setAttribute("role","tabpanel");
      const id=String(v.id||"").replace(/^view-/,"");
      const t=document.getElementById("tab-"+id);
      if(t && !v.hasAttribute("aria-labelledby")) v.setAttribute("aria-labelledby",t.id);
    });
  }

  function decorateRoleButtons(root){
    (root||document).querySelectorAll("[role='button'][tabindex]").forEach(el=>{
      if(decorated.has(el)) return;
      decorated.add(el);
      el.addEventListener("keydown",e=>{
        if(e.key!=="Enter" && e.key!==" ") return;
        e.preventDefault();
        el.click();
      });
    });
  }

  function handleTabKeys(e){
    const tab=e.target && e.target.closest ? e.target.closest("[role='tablist'] [role='tab']") : null;
    if(!tab) return;
    if(["ArrowRight","ArrowLeft","Home","End"].indexOf(e.key)<0) return;
    const list=tab.parentElement;
    if(!list) return;
    const tabs=[...list.querySelectorAll("[role='tab']")];
    const i=tabs.indexOf(tab);
    if(i<0) return;
    let n=i;
    if(e.key==="ArrowRight") n=(i+1)%tabs.length;
    else if(e.key==="ArrowLeft") n=(i-1+tabs.length)%tabs.length;
    else if(e.key==="Home") n=0;
    else if(e.key==="End") n=tabs.length-1;
    e.preventDefault();
    const next=tabs[n];
    next.focus();
    if(next.dataset.view && typeof switchView==="function") switchView(next.dataset.view);
    else if(next.dataset.casinoTab && typeof setCasinoTab==="function") setCasinoTab(next.dataset.casinoTab);
  }

  function settingsTrap(e){
    if(e.key!=="Tab") return;
    const ov=document.getElementById("settingsOverlay");
    if(!ov || ov.getAttribute("aria-hidden")==="true") return;
    const items=[...ov.querySelectorAll("button,input,select,textarea,[tabindex]:not([tabindex='-1'])")]
      .filter(el=>!el.disabled && el.offsetParent!==null);
    if(!items.length) return;
    const first=items[0], last=items[items.length-1];
    if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
  }

  function polishDecorate(root){
    decorateViews(root);
    decorateProgress(root);
    decorateRoleButtons(root);
  }
  window.polishDecorate=polishDecorate;

  document.addEventListener("keydown",e=>{ handleTabKeys(e); settingsTrap(e); },true);
  polishDecorate(document);
})();

"use strict";

/* =======================================================================
   USTAWIENIA — dźwięk, głośność, wydajność i animacje
   ======================================================================= */
(function(){
  const $ = sel => document.querySelector(sel);
  const overlay = $("#settingsOverlay");
  if(!overlay) return;

  const clampVolume = v => Math.max(0, Math.min(1, Number(v) || 0));
  const saveSettings = () => { if(typeof save === "function") save(); };

  function refreshSoundButton(){
    const b = $("#soundBtn");
    if(!b) return;
    b.textContent = state.sound ? "🔊" : "🔇";
    b.title = state.sound ? "Dźwięk: włączony" : "Dźwięk: wyłączony";
  }

  function refreshFastButton(){
    const b = $("#fastBtn");
    if(b) b.classList.toggle("on", !!state.fast);
  }

  function syncSettingsUI(){
    const sound = $("#setSound");
    if(sound) sound.checked = state.sound !== false;

    const volume = state.volume === undefined ? 1 : clampVolume(state.volume);
    const slider = $("#setVolume");
    if(slider){
      slider.value = Math.round(volume * 100);
      slider.disabled = state.sound === false;
    }
    const volVal = $("#setVolVal");
    if(volVal) volVal.textContent = Math.round(volume * 100) + "%";

    const evm = $("#setEventMusic");
    if(evm){
      evm.checked = state.eventMusic !== false;
      evm.disabled = state.sound === false || state.perfMode === true;
    }
    const bell = $("#setRareBell");
    if(bell){
      bell.checked = state.rareBell !== false;
      bell.disabled = state.sound === false || state.perfMode === true;
    }

    const perf = state.perfMode === true;
    const perfEl = $("#setPerf");
    if(perfEl) perfEl.checked = perf;

    const sub = $("#settingsFxSub");
    if(sub) sub.classList.toggle("disabled", perf);

    const particles = $("#setParticles");
    if(particles){
      particles.checked = state.fxParticles !== false;
      particles.disabled = perf;
    }
    const shake = $("#setShake");
    if(shake){
      shake.checked = state.screenShake !== false;
      shake.disabled = perf;
    }
    const uiAnim = $("#setUiAnim");
    if(uiAnim){
      uiAnim.checked = state.uiAnim !== false;
      uiAnim.disabled = perf;
    }

    const epic = $("#setEpicCaseAnim");
    if(epic){
      epic.checked = state.epicCaseAnim === true;
      epic.disabled = perf || state.reduceMotion === true;
    }

    const reduceMotion = $("#setReduceMotion");
    if(reduceMotion) reduceMotion.checked = state.reduceMotion === true;

    const colorblind = $("#setColorblind");
    if(colorblind) colorblind.checked = state.colorblind === true;

    const fast = $("#setFast");
    if(fast) fast.checked = state.fast === true;

    refreshSoundButton();
    refreshFastButton();
  }

  function clearParticles(){
    const wrap = $("#particles");
    if(wrap) wrap.innerHTML = "";
  }

  function applySettings(){
    const perf = state.perfMode === true;
    const reduceMotion = state.reduceMotion === true;
    const noParticles = perf || state.fxParticles === false;
    const noUiAnim = perf || state.uiAnim === false || reduceMotion;
    const noShake = perf || state.screenShake === false || reduceMotion;

    document.body.classList.toggle("perf-lite", perf);
    document.body.classList.toggle("no-particles", noParticles);
    document.body.classList.toggle("no-ui-anim", noUiAnim);
    document.body.classList.toggle("no-shake", noShake);
    document.body.classList.toggle("reduce-motion", reduceMotion);
    document.body.classList.toggle("epic-case", state.epicCaseAnim === true && !perf && !reduceMotion);
    document.body.classList.toggle("cb-tiers", state.colorblind === true);

    if(noParticles) clearParticles();
    syncSettingsUI();
  }

  function openSettings(){
    syncSettingsUI();
    overlay.classList.add("show");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("settings-open");
    setTimeout(()=>$("#settingsClose")?.focus(), 40);
  }

  function closeSettings(){
    overlay.classList.remove("show");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("settings-open");
    $("#settingsBtn")?.focus();
  }

  $("#settingsBtn")?.addEventListener("click", openSettings);
  $("#settingsClose")?.addEventListener("click", closeSettings);
  $("#settingsDone")?.addEventListener("click", closeSettings);
  overlay.addEventListener("click", e => { if(e.target === overlay) closeSettings(); });

  document.addEventListener("keydown", e => {
    if(e.key !== "Escape" || !overlay.classList.contains("show")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    closeSettings();
  }, true);

  $("#setSound")?.addEventListener("change", e => {
    state.sound = e.target.checked;
    if(state.sound && typeof sfxCoin === "function") sfxCoin();
    if(typeof refreshEventAudio === "function") refreshEventAudio();
    applySettings();
    saveSettings();
  });

  $("#setVolume")?.addEventListener("input", e => {
    state.volume = clampVolume(Number(e.target.value) / 100);
    const volVal = $("#setVolVal");
    if(volVal) volVal.textContent = Math.round(state.volume * 100) + "%";
    if(typeof markDirty === "function") markDirty();
  });
  $("#setVolume")?.addEventListener("change", () => {
    if(state.sound && typeof sfxCoin === "function") sfxCoin();
    applySettings();
    saveSettings();
  });

  $("#setEventMusic")?.addEventListener("change", e => {
    state.eventMusic = e.target.checked;
    if(typeof refreshEventAudio === "function") refreshEventAudio();
    applySettings();
    saveSettings();
  });

  $("#setRareBell")?.addEventListener("change", e => {
    state.rareBell = e.target.checked;
    if(state.rareBell && typeof sfxBell === "function") sfxBell();
    applySettings();
    saveSettings();
  });

  $("#setPerf")?.addEventListener("change", e => {
    state.perfMode = e.target.checked;
    if(e.target.checked && typeof toast === "function"){
      toast("⚡ Tryb wydajności: <b>WŁĄCZONY</b> — mniej efektów i animacji.", "good");
    }
    if(typeof refreshEventAudio === "function") refreshEventAudio();
    applySettings();
    saveSettings();
  });

  $("#setParticles")?.addEventListener("change", e => {
    state.fxParticles = e.target.checked;
    applySettings();
    saveSettings();
  });

  $("#setShake")?.addEventListener("change", e => {
    state.screenShake = e.target.checked;
    applySettings();
    saveSettings();
  });

  $("#setUiAnim")?.addEventListener("change", e => {
    state.uiAnim = e.target.checked;
    applySettings();
    saveSettings();
  });

  $("#setEpicCaseAnim")?.addEventListener("change", e => {
    state.epicCaseAnim = e.target.checked;
    applySettings();
    saveSettings();
    if(typeof toast === "function") toast(state.epicCaseAnim
      ? "🔥 <b>Epic animacje skrzynek WŁĄCZONE.</b> Otwieranie będzie mocniejsze (może lekko lagować na słabszych urządzeniach)."
      : "Epic animacje skrzynek wyłączone.", state.epicCaseAnim ? "good" : "");
  });

  $("#setReduceMotion")?.addEventListener("change", e => {
    state.reduceMotion = e.target.checked;
    applySettings();
    saveSettings();
  });

  $("#setColorblind")?.addEventListener("change", e => {
    state.colorblind = e.target.checked;
    applySettings();
    if(typeof renderShop === "function") renderShop(true);
    if(typeof renderInv === "function") renderInv();
    if(typeof renderBattle === "function") renderBattle();
    saveSettings();
    if(typeof toast === "function"){
      toast(state.colorblind
        ? "♿ Włączono oznaczenia tierów dla colorblind — litery i kształty zamiast samych kolorów."
        : "Kolory tierów wróciły do standardowego widoku.", "good");
    }
  });

  $("#setFast")?.addEventListener("change", e => {
    state.fast = e.target.checked;
    applySettings();
    saveSettings();
  });

  /* Szybkie przyciski w topbarze też mają odświeżać panel ustawień. */
  $("#soundBtn")?.addEventListener("click", applySettings);
  $("#fastBtn")?.addEventListener("click", applySettings);

  applySettings();
})();

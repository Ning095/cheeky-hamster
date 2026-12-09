/**
 * 雞歪倉鼠主程式：外觀工坊、養鼠實戰小遊戲、多國語系 (中/英/韓/日) 與雲端玩家造型牆 CRUD
 */
(function () {
  const { NATURAL_COLORS, RAINBOW_COLORS, PATTERNS, EYES, ACCESSORIES, renderHamsterSVG } = window.HamsterSVG;
  const { BOMB_EVENTS, SFX } = window.HamsterEvents;
  const { TEXTS, getStoredLang, saveLang, format } = window.HamsterI18n;

  const STORAGE_KEY = "cheeky_hamster_v1";

  const state = {
    lang: getStoredLang(),
    look: {
      name: "阿肥大爺",
      colorId: "orange",
      colorName: "蜜橘橙",
      colorHex: "#FF9F43",
      pattern: "dorsal",
      eye: "cheeky",
      accessory: "none"
    },
    mode: "challenge",
    activeView: "customize",
    soundOn: true,
    dexCounts: {},
    lastRound: { score: 0, defused: 0, grade: "-" },
    cloud: {
      sort: "score", // 'score' | 'recent'
      search: "",
      items: [],
      editingId: null,
      provider: null,
      errorMessage: null
    },
    game: {
      running: false,
      paused: false,
      ended: false,
      timeLeft: 90,
      elapsed: 0,
      score: 0,
      defusedTotal: 0,
      explodedTotal: 0,
      nextBombIn: 4,
      quoteTick: 0,
      stats: { sanity: 100, hydration: 85, hunger: 85, cleanliness: 90, sass: 20 },
      activeBombs: []
    }
  };

  let gameTimer = null;
  let bombUidSeq = 1;
  let pokeIdx = 0;

  const $ = (id) => document.getElementById(id);

  function t(key, vars) {
    const dict = TEXTS[state.lang] || TEXTS["zh-TW"];
    const val = dict[key] !== undefined ? dict[key] : TEXTS["zh-TW"][key];
    if (typeof val === "string" && vars) return format(val, vars);
    return val;
  }

  function evText(eventId) {
    const dict = TEXTS[state.lang] || TEXTS["zh-TW"];
    return (dict.events && dict.events[eventId]) || TEXTS["zh-TW"].events[eventId];
  }

  function colorLabel(colorId, fallbackHex) {
    const dict = TEXTS[state.lang] || TEXTS["zh-TW"];
    if (colorId && dict.colors && dict.colors[colorId]) return dict.colors[colorId];
    if (fallbackHex === "rainbow") return dict.colors.rainbow;
    return t("customColorName");
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.look) state.look = { ...state.look, ...parsed.look };
      if (parsed.dexCounts) state.dexCounts = parsed.dexCounts;
    } catch (_) {
      // ignore storage error
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ look: state.look, dexCounts: state.dexCounts })
      );
    } catch (_) {
      // ignore
    }
  }

  function clamp(val, min = 0, max = 100) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ==================== Language & Static Text Sync ====================
  function applyLanguage() {
    const htmlLangMap = { "zh-TW": "zh-Hant-TW", en: "en", ko: "ko", ja: "ja" };
    document.documentElement.lang = htmlLangMap[state.lang] || "zh-Hant-TW";
    document.title = t("pageTitle");

    $("brandTitleText").textContent = t("brandTitle");
    $("brandSubText").textContent = t("brandSub");
    $("tabCustomize").textContent = t("navCustomize");
    $("tabGame").textContent = t("navGame");
    $("tabCloud").textContent = t("navCloud");
    $("dexBtnLabel").textContent = t("navDex");

    $("previewPillText").textContent = t("previewPill");
    $("btnPreviewPoke").textContent = t("btnPoke");
    $("btnRandomLook").textContent = t("btnRandomLook");
    $("btnShareFromStudio").textContent = t("btnShareFromStudio");
    $("previewSpeech").textContent = t("defaultPreviewSpeech");

    $("lblNameText").textContent = t("lblName");
    $("hamsterNameInput").placeholder = t("namePlaceholder");
    $("btnRandomName").textContent = t("btnRandomName");
    $("lblColorText").textContent = t("lblColor");
    $("grpNaturalText").textContent = t("grpNatural");
    $("grpRainbowText").textContent = t("grpRainbow");
    $("lblCustomColorText").textContent = t("lblCustomColor");
    $("lblPatternText").textContent = t("lblPattern");
    $("lblEyeText").textContent = t("lblEye");
    $("lblAccText").textContent = t("lblAcc");
    $("lblModeText").textContent = t("lblMode");
    $("modeChallengeTitle").textContent = t("modeChallengeTitle");
    $("modeChallengeDesc").textContent = t("modeChallengeDesc");
    $("modeSandboxTitle").textContent = t("modeSandboxTitle");
    $("modeSandboxDesc").textContent = t("modeSandboxDesc");
    $("btnStartGame").textContent = t("btnStart");

    $("hudTimeLabel").textContent = t("hudTime");
    $("hudScoreLabel").textContent = t("hudScore");
    $("hudDefusedLabel").textContent = t("hudDefused");
    $("lblMeterSanity").textContent = t("meterSanity");
    $("lblMeterHydration").textContent = t("meterHydration");
    $("lblMeterHunger").textContent = t("meterHunger");
    $("lblMeterClean").textContent = t("meterClean");
    $("lblMeterSass").textContent = t("meterSass");
    $("btnPause").textContent = state.game.paused ? t("btnResume") : t("btnPause");
    $("btnRestart").textContent = t("btnRestart");
    $("btnProvoke").textContent = t("btnProvoke");

    $("propWheelTag").textContent = t("propWheel");
    $("propNestTag").textContent = t("propNest");
    $("propWaterTag").textContent = t("propWater");
    $("propFoodTag").textContent = t("propFood");

    $("careWaterName").textContent = t("careWater");
    $("careWaterHint").textContent = t("careWaterHint");
    $("careFeedName").textContent = t("careFeed");
    $("careFeedHint").textContent = t("careFeedHint");
    $("careCleanName").textContent = t("careClean");
    $("careCleanHint").textContent = t("careCleanHint");
    $("careHoldName").textContent = t("careHold");
    $("careHoldHint").textContent = t("careHoldHint");
    $("careToyName").textContent = t("careToy");
    $("careToyHint").textContent = t("careToyHint");

    $("bombsHeaderText").textContent = t("bombsHeader");
    $("logHeaderText").textContent = t("logHeader");

    $("dexTitle").textContent = t("dexTitle");
    $("dexSub").textContent = t("dexSub");
    $("btnUploadResult").textContent = t("btnUploadResult");
    $("btnPlayAgain").textContent = t("btnPlayAgain");
    $("btnBackCustomize").textContent = t("btnBackCustomize");

    $("cloudTitleText").textContent = t("cloudTitle");
    $("cloudSubText").textContent = t("cloudSub");
    $("btnCloudPublish").textContent = t("cloudPublishBtn");
    $("btnCloudRefresh").textContent = t("cloudRefreshBtn");
    $("cloudSearchInput").placeholder = t("cloudSearchPlaceholder");
    $("sortScoreBtn").textContent = t("cloudSortScore");
    $("sortRecentBtn").textContent = t("cloudSortRecent");
    $("cloudLblOwner").textContent = t("cloudLblOwner");
    $("cloudOwnerInput").placeholder = t("cloudOwnerPlaceholder");
    $("cloudLblHamster").textContent = t("cloudLblHamster");
    $("cloudLblMotto").textContent = t("cloudLblMotto");
    $("cloudMottoInput").placeholder = t("cloudMottoPlaceholder");
    $("cloudLblSyncLook").textContent = t("cloudLblSyncLook");
    $("btnCloudCancel").textContent = t("cloudBtnCancel");
    $("btnCloudSave").textContent = t("cloudBtnSave");

    buildCustomizerUI();
    if (state.activeView === "game") {
      $("hudModeBadge").textContent = state.mode === "challenge" ? t("modeChallengeBadge") : t("modeSandboxBadge");
      renderGameUI();
    }
    if (state.activeView === "cloud") {
      renderCloudGrid();
      renderCloudStatusBanner();
    }
  }

  function switchView(viewName) {
    state.activeView = viewName;
    $("viewCustomize").classList.toggle("active", viewName === "customize");
    $("viewGame").classList.toggle("active", viewName === "game");
    $("viewCloud").classList.toggle("active", viewName === "cloud");

    $("tabCustomize").classList.toggle("active", viewName === "customize");
    $("tabGame").classList.toggle("active", viewName === "game");
    $("tabCloud").classList.toggle("active", viewName === "cloud");

    if (viewName === "game" && !state.game.running && !state.game.ended) {
      startNewGame();
    }
    if (viewName === "cloud") {
      fetchCloudHamsters();
    }
  }

  // ==================== Customizer Studio ====================
  function buildCustomizerUI() {
    const dict = TEXTS[state.lang] || TEXTS["zh-TW"];

    function renderSwatches(containerId, list) {
      const box = $(containerId);
      box.innerHTML = "";
      list.forEach((c) => {
        const label = colorLabel(c.id, c.hex);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "swatch-btn" + (c.hex === "rainbow" ? " rainbow-swatch" : "");
        if (c.hex !== "rainbow") btn.style.backgroundColor = c.hex;
        btn.title = label;
        btn.dataset.hex = c.hex;
        btn.dataset.id = c.id;
        if (state.look.colorHex === c.hex) btn.classList.add("active");
        btn.addEventListener("click", () => {
          SFX.playPop();
          state.look.colorId = c.id;
          state.look.colorHex = c.hex;
          state.look.colorName = label;
          if (c.hex !== "rainbow") {
            $("customColorPicker").value = c.hex;
            $("customColorHex").textContent = c.hex.toUpperCase();
          }
          refreshCustomizer();
        });
        box.appendChild(btn);
      });
    }

    renderSwatches("naturalSwatches", NATURAL_COLORS);
    renderSwatches("rainbowSwatches", RAINBOW_COLORS);

    const picker = $("customColorPicker");
    if (state.look.colorHex !== "rainbow") {
      picker.value = state.look.colorHex;
      $("customColorHex").textContent = state.look.colorHex.toUpperCase();
    }

    function buildPills(containerId, items, key, i18nGroup) {
      const box = $(containerId);
      box.innerHTML = "";
      items.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt-pill" + (state.look[key] === item.id ? " active" : "");
        btn.textContent = (dict[i18nGroup] && dict[i18nGroup][item.id]) || item.name;
        btn.dataset.value = item.id;
        btn.addEventListener("click", () => {
          SFX.playPop();
          state.look[key] = item.id;
          refreshCustomizer();
        });
        box.appendChild(btn);
      });
    }

    buildPills("patternOptions", PATTERNS, "pattern", "patterns");
    buildPills("eyeOptions", EYES, "eye", "eyes");
    buildPills("accOptions", ACCESSORIES, "accessory", "accessories");

    refreshCustomizer();
  }

  function refreshCustomizer() {
    const dict = TEXTS[state.lang] || TEXTS["zh-TW"];
    document.querySelectorAll(".swatch-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.hex === state.look.colorHex);
    });
    document.querySelectorAll("#patternOptions .opt-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.value === state.look.pattern);
    });
    document.querySelectorAll("#eyeOptions .opt-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.value === state.look.eye);
    });
    document.querySelectorAll("#accOptions .opt-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.value === state.look.accessory);
    });

    const resolvedColor = state.look.colorId
      ? colorLabel(state.look.colorId, state.look.colorHex)
      : t("customColorName");
    state.look.colorName = resolvedColor;

    const patternLabel = (dict.patterns && dict.patterns[state.look.pattern]) || state.look.pattern;
    const eyeLabel = (dict.eyes && dict.eyes[state.look.eye]) || state.look.eye;
    const accLabel = (dict.accessories && dict.accessories[state.look.accessory]) || state.look.accessory;

    $("previewNameTag").textContent = state.look.name;
    $("colorLabelHint").textContent = resolvedColor;
    $("patternLabelHint").textContent = patternLabel;
    $("previewHamsterWrap").innerHTML = renderHamsterSVG(state.look, { state: "normal" });

    $("lookSummaryChips").innerHTML = [
      `🎨 ${resolvedColor}`,
      `🐾 ${patternLabel}`,
      `👀 ${eyeLabel}`,
      `🎀 ${accLabel}`
    ]
      .map((txt) => `<span class="summary-chip">${escapeHtml(txt)}</span>`)
      .join("");

    saveState();
  }

  // ==================== Game Loop & Mechanics ====================
  function startNewGame() {
    clearInterval(gameTimer);
    $("resultModal").hidden = true;

    state.game = {
      running: true,
      paused: false,
      ended: false,
      timeLeft: 90,
      elapsed: 0,
      score: 0,
      defusedTotal: 0,
      explodedTotal: 0,
      nextBombIn: 3,
      quoteTick: 0,
      stats: { sanity: 100, hydration: 85, hunger: 85, cleanliness: 90, sass: 20 },
      activeBombs: []
    };

    $("eventLog").innerHTML = "";
    addLog(t("logWelcome", { name: state.look.name }), "good");
    $("hudHamsterName").textContent = state.look.name;
    $("hudModeBadge").textContent = state.mode === "challenge" ? t("modeChallengeBadge") : t("modeSandboxBadge");
    $("btnPause").textContent = t("btnPause");

    renderGameUI();
    gameTimer = setInterval(gameTick, 1000);
  }

  function gameTick() {
    const g = state.game;
    if (!g.running || g.paused || g.ended) return;

    g.elapsed += 1;
    if (state.mode === "challenge") {
      g.timeLeft = Math.max(0, g.timeLeft - 1);
    }

    g.stats.hydration = clamp(g.stats.hydration - 0.8);
    g.stats.hunger = clamp(g.stats.hunger - 0.8);
    g.stats.cleanliness = clamp(g.stats.cleanliness - 0.4);
    g.stats.sass = clamp(g.stats.sass + (g.activeBombs.length > 0 ? 0.8 : 0.2));

    const expired = [];
    g.activeBombs.forEach((bomb) => {
      bomb.remaining -= 1;
      const eff = bomb.event.effectPerSec || {};
      Object.keys(eff).forEach((k) => {
        g.stats[k] = clamp(g.stats[k] + eff[k]);
      });
      if (bomb.remaining <= 0) expired.push(bomb);
    });

    expired.forEach((bomb) => explodeBomb(bomb));

    if (g.stats.hydration < 15 || g.stats.hunger < 15 || g.stats.cleanliness < 15) {
      g.stats.sanity = clamp(g.stats.sanity - 2);
    }

    g.nextBombIn -= 1;
    if (g.nextBombIn <= 0) {
      if (g.activeBombs.length < 3) spawnRandomBomb();
      const maxWait = state.mode === "challenge" ? 8 : 10;
      const minWait = state.mode === "challenge" ? 5 : 6;
      g.nextBombIn = minWait + Math.floor(Math.random() * (maxWait - minWait + 1));
    }

    g.quoteTick += 1;
    if (g.activeBombs.length === 0 && g.quoteTick % 6 === 0) {
      const quotes = t("idleQuotes");
      $("cageSpeech").textContent = quotes[Math.floor(Math.random() * quotes.length)];
    }

    if (g.activeBombs.length === 0) g.score += 5;

    if (state.mode === "challenge") {
      if (g.stats.sanity <= 0) {
        endGame(false);
        return;
      }
      if (g.timeLeft <= 0) {
        endGame(true);
        return;
      }
    } else if (g.stats.sanity <= 0) {
      g.stats.sanity = 60;
      showToast(t("toastSandboxRevive"), "bad");
      addLog(t("logSandboxRevive"), "bad");
    }

    renderGameUI();
  }

  function spawnRandomBomb(forcedId = null) {
    const g = state.game;
    const activeIds = new Set(g.activeBombs.map((b) => b.event.id));
    let candidates = BOMB_EVENTS.filter((e) => !activeIds.has(e.id));
    if (forcedId) {
      const found = BOMB_EVENTS.find((e) => e.id === forcedId);
      if (found && !activeIds.has(found.id)) candidates = [found];
    }
    if (candidates.length === 0) return null;

    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    const bomb = { uid: "b" + bombUidSeq++, event: picked, remaining: picked.duration };
    g.activeBombs.push(bomb);

    state.dexCounts[picked.id] = (state.dexCounts[picked.id] || 0) + 1;
    saveState();
    updateDexBadge();

    if (picked.id === "pee_on_hand") SFX.playPee();
    else SFX.playAlert();

    const txt = evText(picked.id);
    $("cageSpeech").textContent = txt.quote;
    showToast(`💣 ${txt.title}`, "bad");
    addLog(`${picked.icon} ${txt.title} — ${txt.quote}`, "bad");
    renderGameUI();
    return bomb;
  }

  function defuseBomb(bomb) {
    const g = state.game;
    g.activeBombs = g.activeBombs.filter((b) => b.uid !== bomb.uid);
    g.defusedTotal += 1;

    const bonus = 80 + bomb.remaining * 8;
    g.score += bonus;
    g.stats.sanity = clamp(g.stats.sanity + 6);
    g.stats.sass = clamp(g.stats.sass - 10);

    if (bomb.event.actionType === "water") g.stats.hydration = clamp(g.stats.hydration + 22);
    if (bomb.event.actionType === "feed") g.stats.hunger = clamp(g.stats.hunger + 22);
    if (bomb.event.actionType === "clean") g.stats.cleanliness = clamp(g.stats.cleanliness + 25);
    if (bomb.event.actionType === "toy") g.stats.sass = clamp(g.stats.sass - 18);

    SFX.playDefuse();
    const txt = evText(bomb.event.id);
    $("cageSpeech").textContent = t("quoteDefused");
    showToast(t("toastDefuse", { pts: bonus }), "good");
    addLog(t("logDefused", { title: txt.title, text: txt.resolveText }), "good");
    renderGameUI();
  }

  function explodeBomb(bomb) {
    const g = state.game;
    g.activeBombs = g.activeBombs.filter((b) => b.uid !== bomb.uid);
    g.explodedTotal += 1;
    const pen = bomb.event.explodePenalty || {};
    Object.keys(pen).forEach((k) => {
      g.stats[k] = clamp(g.stats[k] + pen[k]);
    });

    SFX.playExplode();
    const txt = evText(bomb.event.id);
    $("cageSpeech").textContent = t("quoteExploded");
    showToast(t("toastExplode", { title: txt.title }), "bad");
    addLog(t("logExploded", { title: txt.title, text: txt.explodeText }), "bad");
  }

  function handleCareAction(actionType) {
    const g = state.game;
    if (!g.running || g.paused || g.ended) return;

    const matchingBomb = g.activeBombs.find((b) => b.event.actionType === actionType);
    if (matchingBomb) {
      defuseBomb(matchingBomb);
      return;
    }

    SFX.playPop();
    switch (actionType) {
      case "water":
        g.stats.hydration = clamp(g.stats.hydration + 16);
        g.score += 10;
        $("cageSpeech").textContent = t("careWaterSpeech");
        showToast(t("careWaterToast"), "good");
        break;
      case "feed":
        g.stats.hunger = clamp(g.stats.hunger + 16);
        g.score += 10;
        $("cageSpeech").textContent = t("careFeedSpeech");
        showToast(t("careFeedToast"), "good");
        break;
      case "clean":
        g.stats.cleanliness = clamp(g.stats.cleanliness + 18);
        g.score += 10;
        $("cageSpeech").textContent = t("careCleanSpeech");
        showToast(t("careCleanToast"), "good");
        break;
      case "toy":
        g.stats.sass = clamp(g.stats.sass - 16);
        g.score += 10;
        $("cageSpeech").textContent = t("careToySpeech");
        showToast(t("careToyToast"), "good");
        break;
      case "hold": {
        const hasPeeBomb = g.activeBombs.some((b) => b.event.id === "pee_on_hand");
        if (!hasPeeBomb && Math.random() < 0.38) {
          spawnRandomBomb("pee_on_hand");
          return;
        }
        g.stats.sass = clamp(g.stats.sass - 20);
        g.stats.sanity = clamp(g.stats.sanity + 6);
        g.score += 18;
        $("cageSpeech").textContent = t("careHoldSpeech");
        showToast(t("careHoldToast"), "good");
        break;
      }
    }
    renderGameUI();
  }

  function handlePropClick(propType) {
    const g = state.game;
    if (!g.running || g.paused || g.ended) return;
    const matching = g.activeBombs.find((b) => b.event.propTarget === propType);
    if (matching) {
      defuseBomb(matching);
      return;
    }
    const map = { wheel: "toy", nest: "clean", water: "water", food: "feed", hamster: "hold" };
    handleCareAction(map[propType] || "hold");
  }

  function endGame(survived) {
    const g = state.game;
    g.running = false;
    g.ended = true;
    clearInterval(gameTimer);
    SFX.playGameOver(survived);

    const score = g.score + (survived ? g.stats.sanity * 3 : 0);
    let grade = "C";
    let subtitle = t("resultSubC");
    if (survived) {
      if (score >= 900) {
        grade = "S";
        subtitle = t("resultSubS", { name: state.look.name });
      } else if (score >= 600) {
        grade = "A";
        subtitle = t("resultSubA", { name: state.look.name });
      } else {
        grade = "B";
        subtitle = t("resultSubB");
      }
    }

    state.lastRound = { score, defused: g.defusedTotal, grade };

    $("resultGrade").textContent = grade;
    $("resultTitle").textContent = survived ? t("resultWinTitle") : t("resultLoseTitle");
    $("resultSubtitle").textContent = subtitle;

    const unlockedCount = Object.keys(state.dexCounts).length;
    $("resultStats").innerHTML = `
      <div class="result-stat-box"><span>${t("statScore")}</span><strong>${t("unitScore", { n: score })}</strong></div>
      <div class="result-stat-box"><span>${t("statDefused")}</span><strong>${t("unitCount", { n: g.defusedTotal })}</strong></div>
      <div class="result-stat-box"><span>${t("statExploded")}</span><strong>${t("unitCount", { n: g.explodedTotal })}</strong></div>
      <div class="result-stat-box"><span>${t("statDex")}</span><strong>${unlockedCount} / ${BOMB_EVENTS.length}</strong></div>
    `;
    $("resultModal").hidden = false;
    renderGameUI();
  }

  function renderGameUI() {
    const g = state.game;
    $("hudTime").textContent = state.mode === "challenge" ? `${g.timeLeft}s` : `${g.elapsed}s`;
    $("hudScore").textContent = g.score;
    $("hudDefused").textContent = g.defusedTotal;

    const s = g.stats;
    updateMeter("Sanity", s.sanity, s.sanity < 30);
    updateMeter("Hydration", s.hydration, s.hydration < 25);
    updateMeter("Hunger", s.hunger, s.hunger < 25);
    updateMeter("Clean", s.cleanliness, s.cleanliness < 25);
    updateMeter("Sass", s.sass, s.sass > 75);

    const listEl = $("bombsList");
    $("activeBombCount").textContent = t("bombsCount", { n: g.activeBombs.length });
    if (g.activeBombs.length === 0) {
      listEl.innerHTML = `<div class="empty-bombs"><span>🐹</span><p>${t("bombsEmpty")}</p></div>`;
    } else {
      listEl.innerHTML = "";
      g.activeBombs.forEach((bomb) => {
        const pct = clamp((bomb.remaining / bomb.event.duration) * 100);
        const txt = evText(bomb.event.id);
        const card = document.createElement("div");
        card.className = "bomb-card";
        card.innerHTML = `
          <div class="bomb-card-top">
            <span class="bomb-title">${bomb.event.icon} ${escapeHtml(txt.title)}</span>
            <span class="bomb-sec">${bomb.remaining}s</span>
          </div>
          <div class="bomb-track"><div class="bomb-bar" style="width:${pct}%"></div></div>
          <button type="button" class="bomb-fix-btn">🛠️ ${escapeHtml(txt.actionLabel)}</button>
        `;
        card.querySelector(".bomb-fix-btn").addEventListener("click", () => defuseBomb(bomb));
        listEl.appendChild(card);
      });
    }

    const neededActions = new Set(g.activeBombs.map((b) => b.event.actionType));
    document.querySelectorAll(".care-btn").forEach((btn) => {
      btn.classList.toggle("recommended", neededActions.has(btn.dataset.action));
    });

    const activeIds = new Set(g.activeBombs.map((b) => b.event.id));
    const latestBomb = g.activeBombs[g.activeBombs.length - 1];

    const isNoisyWheel = activeIds.has("noisy_wheel");
    const isBiteCage = activeIds.has("bite_cage");
    const isSpillWater = activeIds.has("spill_water");
    const isRefuseWater = activeIds.has("refuse_water");
    const isRefuseFood = activeIds.has("refuse_food");
    const isPeeNest = activeIds.has("pee_in_nest");
    const isPeeHand = activeIds.has("pee_on_hand");

    $("cageStage").classList.toggle("shaking", isNoisyWheel || isBiteCage);
    $("cageBars").classList.toggle("bite-highlight", isBiteCage);
    $("wheelGraphic").classList.toggle("spinning", isNoisyWheel);
    $("waterGraphic").classList.toggle("tipped", isSpillWater);
    $("puddleGraphic").hidden = !isSpillWater;
    $("stinkCloud").hidden = !isPeeNest;
    $("peeStream").hidden = !isPeeHand;

    setPropAlert("propWheel", isNoisyWheel);
    setPropAlert("propNest", isPeeNest);
    setPropAlert("propWater", isSpillWater || isRefuseWater);
    setPropAlert("propFood", isRefuseFood);

    const slot = $("cageHamsterSlot");
    slot.className = "cage-hamster-slot" + (latestBomb ? ` zone-${latestBomb.event.cageZone}` : "");

    let moodState = "normal";
    if (latestBomb) moodState = latestBomb.event.moodState;
    else if (s.sass > 75) moodState = "angry";
    $("cageHamsterSvg").innerHTML = renderHamsterSVG(state.look, { state: moodState });

    $("cageStatusText").textContent =
      g.activeBombs.length > 0 ? t("cageAlert", { n: g.activeBombs.length }) : t("cageCalm");
  }

  function updateMeter(suffix, val, isDanger) {
    const v = clamp(val);
    $("val" + suffix).textContent = `${v}%`;
    $("bar" + suffix).style.width = `${v}%`;
    const item = $("bar" + suffix).closest(".meter-item");
    if (item) item.classList.toggle("danger", isDanger);
  }

  function setPropAlert(propId, active) {
    const el = $(propId);
    el.classList.toggle("has-alert", active);
    const badge = el.querySelector(".prop-alert");
    if (badge) badge.hidden = !active;
  }

  function showToast(msg, kind = "") {
    const box = $("floatingToasts");
    const div = document.createElement("div");
    div.className = `toast-msg ${kind}`;
    div.textContent = msg;
    box.appendChild(div);
    setTimeout(() => div.remove(), 1450);
  }

  function addLog(text, kind = "") {
    const log = $("eventLog");
    const li = document.createElement("li");
    if (kind) li.className = kind;
    li.textContent = text;
    log.prepend(li);
    while (log.children.length > 25) log.removeChild(log.lastChild);
  }

  // ==================== Encyclopedia Modal ====================
  function updateDexBadge() {
    const unlocked = Object.keys(state.dexCounts).length;
    $("dexBadge").textContent = `${unlocked}/${BOMB_EVENTS.length}`;
  }

  function openEncyclopedia() {
    const grid = $("dexGrid");
    grid.innerHTML = "";
    BOMB_EVENTS.forEach((ev) => {
      const count = state.dexCounts[ev.id] || 0;
      const unlocked = count > 0;
      const txt = evText(ev.id);
      const card = document.createElement("div");
      card.className = "dex-item" + (unlocked ? "" : " locked");
      card.innerHTML = `
        <div class="dex-item-head">
          <span class="dex-item-title">${unlocked ? `${ev.icon} ${escapeHtml(txt.title)}` : t("dexLockedTitle")}</span>
          <span class="dex-count">${unlocked ? t("dexEncountered", { n: count }) : t("dexLockedCount")}</span>
        </div>
        <p class="dex-science">
          ${unlocked ? `<strong>${t("dexSciPrefix")}</strong>${escapeHtml(txt.scienceNote)}` : t("dexLockedHint")}
        </p>
      `;
      grid.appendChild(card);
    });
    $("dexModal").hidden = false;
  }

  // ==================== Cloud Gallery & Leaderboard (Strict Cloud CRUD) ====================
  function renderCloudStatusBanner() {
    const banner = $("cloudStatusBanner");
    if (state.cloud.errorMessage) {
      banner.hidden = false;
      banner.className = "cloud-status-banner error";
      banner.textContent = t("cloudConnOffline", { reason: state.cloud.errorMessage });
    } else if (state.cloud.provider) {
      banner.hidden = false;
      banner.className = "cloud-status-banner ok";
      banner.textContent = t("cloudConnOk", { provider: state.cloud.provider });
    } else {
      banner.hidden = true;
    }
  }

  async function apiRequest(url, options = {}) {
    if (window.location.protocol === "file:") {
      throw new Error(t("cloudLocalFileReason"));
    }
    const resp = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      cache: "no-store"
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.message || `HTTP ${resp.status}`);
    }
    return data;
  }

  async function fetchCloudHamsters() {
    state.cloud.errorMessage = null;
    try {
      const data = await apiRequest(`/api/hamsters?sort=${encodeURIComponent(state.cloud.sort)}`);
      state.cloud.provider = data.provider || "Cloud DB";
      state.cloud.items = Array.isArray(data.items) ? data.items : [];
    } catch (err) {
      state.cloud.provider = null;
      state.cloud.errorMessage = err.message || "Network error";
    }
    renderCloudStatusBanner();
    renderCloudGrid();
  }

  function renderCloudGrid() {
    const grid = $("cloudGrid");
    const q = state.cloud.search.trim().toLowerCase();
    const filtered = state.cloud.items.filter((it) => {
      if (!q) return true;
      return (
        (it.hamsterName || "").toLowerCase().includes(q) ||
        (it.ownerName || "").toLowerCase().includes(q) ||
        (it.motto || "").toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="card cloud-empty-card">${escapeHtml(t("cloudEmpty"))}</div>`;
      return;
    }

    grid.innerHTML = "";
    filtered.forEach((item, idx) => {
      const card = document.createElement("article");
      card.className = "cloud-card";
      const rankClass = state.cloud.sort === "score" && idx < 3 ? ` top${idx + 1}` : "";
      const rankLabel = state.cloud.sort === "score" ? `#${idx + 1}` : "NEW";
      const avatarSvg = renderHamsterSVG(
        {
          colorHex: item.colorHex,
          pattern: item.pattern,
          eye: item.eye,
          accessory: item.accessory
        },
        { state: "normal" }
      );

      card.innerHTML = `
        <div class="cloud-card-top">
          <span class="cloud-rank-badge${rankClass}">${rankLabel}</span>
          <span class="cloud-score-pill">🏆 ${item.score} ${item.grade && item.grade !== "-" ? `(${escapeHtml(item.grade)})` : ""}</span>
        </div>
        <div class="cloud-avatar-stage">${avatarSvg}</div>
        <div class="cloud-card-info">
          <h3>${escapeHtml(item.hamsterName)}</h3>
          <div class="cloud-owner">👤 ${escapeHtml(item.ownerName)} · 💣 ${item.defused}</div>
          <p class="cloud-motto">${escapeHtml(item.motto || "…")}</p>
        </div>
        <div class="cloud-card-actions">
          <button type="button" class="btn btn-soft cloud-btn-sm btn-apply-look">${t("cloudApplyLook")}</button>
          <button type="button" class="btn btn-mini cloud-btn-sm btn-edit-entry">${t("cloudEdit")}</button>
          <button type="button" class="btn cloud-btn-sm cloud-btn-del btn-del-entry">${t("cloudDelete")}</button>
        </div>
      `;

      card.querySelector(".btn-apply-look").addEventListener("click", () => {
        SFX.playPop();
        state.look.name = item.hamsterName;
        state.look.colorHex = item.colorHex;
        state.look.colorId = item.colorHex === "rainbow" ? "rainbow" : "";
        state.look.colorName = item.colorName || colorLabel("", item.colorHex);
        state.look.pattern = item.pattern;
        state.look.eye = item.eye;
        state.look.accessory = item.accessory;
        $("hamsterNameInput").value = state.look.name;
        refreshCustomizer();
        switchView("customize");
        $("previewSpeech").textContent = t("cloudAppliedToast", { name: item.hamsterName });
      });

      card.querySelector(".btn-edit-entry").addEventListener("click", () => openCloudModal(item));
      card.querySelector(".btn-del-entry").addEventListener("click", () => deleteCloudEntry(item));

      grid.appendChild(card);
    });
  }

  function openCloudModal(editItem = null) {
    state.cloud.editingId = editItem ? editItem.id : null;
    $("cloudFormError").hidden = true;
    $("cloudFormTitle").textContent = editItem ? t("cloudFormTitleEdit") : t("cloudFormTitleNew");
    $("cloudOwnerInput").value = editItem ? editItem.ownerName : "";
    $("cloudHamsterInput").value = editItem ? editItem.hamsterName : state.look.name;
    $("cloudMottoInput").value = editItem ? editItem.motto : "";
    $("cloudSyncLookRow").hidden = !editItem;
    $("cloudSyncLookCheck").checked = false;

    const previewLook = editItem
      ? { colorHex: editItem.colorHex, pattern: editItem.pattern, eye: editItem.eye, accessory: editItem.accessory }
      : state.look;
    $("cloudFormPreview").innerHTML = renderHamsterSVG(previewLook, { state: "happy" });
    $("cloudFormModal").hidden = false;
  }

  async function submitCloudForm(e) {
    e.preventDefault();
    $("cloudFormError").hidden = true;

    const ownerName = $("cloudOwnerInput").value.trim() || "匿名飼主";
    const hamsterName = $("cloudHamsterInput").value.trim();
    const motto = $("cloudMottoInput").value.trim();
    const isEdit = Boolean(state.cloud.editingId);
    const syncLook = isEdit && $("cloudSyncLookCheck").checked;

    const payload = { ownerName, hamsterName, motto };
    if (!isEdit || syncLook) {
      payload.colorHex = state.look.colorHex;
      payload.colorName = state.look.colorName;
      payload.pattern = state.look.pattern;
      payload.eye = state.look.eye;
      payload.accessory = state.look.accessory;
      payload.score = state.lastRound.score || state.game.score || 0;
      payload.defused = state.lastRound.defused || state.game.defusedTotal || 0;
      payload.grade = state.lastRound.grade || "-";
    }

    try {
      const btn = $("btnCloudSave");
      btn.disabled = true;
      if (isEdit) {
        await apiRequest(`/api/hamsters?id=${encodeURIComponent(state.cloud.editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/api/hamsters", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }
      $("cloudFormModal").hidden = true;
      SFX.playDefuse();
      await fetchCloudHamsters();
      if (state.activeView !== "cloud") switchView("cloud");
      alert(t("cloudSavedToast"));
    } catch (err) {
      $("cloudFormError").hidden = false;
      $("cloudFormError").textContent = t("cloudErrPrefix") + err.message;
    } finally {
      $("btnCloudSave").disabled = false;
    }
  }

  async function deleteCloudEntry(item) {
    if (!confirm(t("cloudConfirmDelete", { name: item.hamsterName }))) return;
    try {
      await apiRequest(`/api/hamsters?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
      SFX.playPop();
      await fetchCloudHamsters();
    } catch (err) {
      state.cloud.errorMessage = err.message;
      renderCloudStatusBanner();
      alert(t("cloudErrPrefix") + err.message);
    }
  }

  // ==================== Global Wire-up ====================
  function init() {
    loadSaved();
    updateDexBadge();

    const langSelect = $("langSelect");
    langSelect.value = state.lang;
    langSelect.addEventListener("change", (e) => {
      state.lang = e.target.value;
      saveLang(state.lang);
      applyLanguage();
    });

    // Studio bindings
    const picker = $("customColorPicker");
    picker.addEventListener("input", (e) => {
      state.look.colorId = "";
      state.look.colorHex = e.target.value;
      state.look.colorName = t("customColorName");
      $("customColorHex").textContent = e.target.value.toUpperCase();
      refreshCustomizer();
    });

    const nameInput = $("hamsterNameInput");
    nameInput.value = state.look.name;
    nameInput.addEventListener("input", (e) => {
      state.look.name = e.target.value.trim() || t("defaultAnonHamster");
      $("previewNameTag").textContent = state.look.name;
      saveState();
    });

    $("btnRandomName").addEventListener("click", () => {
      SFX.playPop();
      const pool = t("randomNames");
      const pick = pool[Math.floor(Math.random() * pool.length)];
      state.look.name = pick;
      nameInput.value = pick;
      refreshCustomizer();
    });

    document.querySelectorAll('input[name="gameMode"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        state.mode = e.target.value;
        $("modeChallengeCard").classList.toggle("selected", state.mode === "challenge");
        $("modeSandboxCard").classList.toggle("selected", state.mode === "sandbox");
      });
    });

    const previewStates = ["angry", "stuffed", "peeing", "happy"];
    $("btnPreviewPoke").addEventListener("click", () => {
      SFX.playPop();
      const reactions = t("pokeReactions");
      const idx = pokeIdx % reactions.length;
      pokeIdx += 1;
      $("previewSpeech").textContent = reactions[idx];
      $("previewHamsterWrap").innerHTML = renderHamsterSVG(state.look, { state: previewStates[idx] });
      setTimeout(() => {
        if (state.activeView === "customize") {
          $("previewHamsterWrap").innerHTML = renderHamsterSVG(state.look, { state: "normal" });
        }
      }, 1500);
    });

    $("btnRandomLook").addEventListener("click", () => {
      SFX.playPop();
      const pool = [...NATURAL_COLORS, ...RAINBOW_COLORS];
      const pickColor = pool[Math.floor(Math.random() * pool.length)];
      state.look.colorId = pickColor.id;
      state.look.colorHex = pickColor.hex;
      state.look.colorName = colorLabel(pickColor.id, pickColor.hex);
      state.look.pattern = PATTERNS[Math.floor(Math.random() * PATTERNS.length)].id;
      state.look.eye = EYES[Math.floor(Math.random() * EYES.length)].id;
      state.look.accessory = ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)].id;
      $("previewSpeech").textContent = t("randomLookQuote");
      refreshCustomizer();
    });

    $("btnStartGame").addEventListener("click", () => {
      SFX.playDefuse();
      switchView("game");
      startNewGame();
    });

    $("btnShareFromStudio").addEventListener("click", () => openCloudModal(null));

    // Topbar navigation
    $("tabCustomize").addEventListener("click", () => switchView("customize"));
    $("tabGame").addEventListener("click", () => switchView("game"));
    $("tabCloud").addEventListener("click", () => switchView("cloud"));
    $("brandHome").addEventListener("click", () => switchView("customize"));

    $("btnSound").addEventListener("click", () => {
      state.soundOn = !state.soundOn;
      SFX.enabled = state.soundOn;
      $("btnSound").textContent = state.soundOn ? "🔊" : "🔇";
      $("btnSound").setAttribute("aria-pressed", String(state.soundOn));
      if (state.soundOn) SFX.playPop();
    });

    $("btnEncyclopedia").addEventListener("click", () => {
      SFX.playPop();
      openEncyclopedia();
    });
    $("closeDexModal").addEventListener("click", () => ($("dexModal").hidden = true));
    $("dexModal").addEventListener("click", (e) => {
      if (e.target === $("dexModal")) $("dexModal").hidden = true;
    });

    // Game controls
    $("btnPause").addEventListener("click", () => {
      if (!state.game.running) return;
      state.game.paused = !state.game.paused;
      $("btnPause").textContent = state.game.paused ? t("btnResume") : t("btnPause");
      showToast(state.game.paused ? t("toastPaused") : t("toastResumed"));
    });
    $("btnRestart").addEventListener("click", () => {
      SFX.playPop();
      startNewGame();
    });
    $("btnProvoke").addEventListener("click", () => {
      if (!state.game.running || state.game.paused) return;
      const spawned = spawnRandomBomb();
      if (!spawned) showToast(t("toastMaxBombs"), "bad");
    });

    document.querySelectorAll(".care-btn").forEach((btn) => {
      btn.addEventListener("click", () => handleCareAction(btn.dataset.action));
    });
    document.querySelectorAll(".cage-prop").forEach((el) => {
      el.addEventListener("click", () => handlePropClick(el.dataset.prop));
    });
    $("cageHamsterBtn").addEventListener("click", () => handlePropClick("hamster"));

    // Result modal
    $("btnUploadResult").addEventListener("click", () => {
      $("resultModal").hidden = true;
      openCloudModal(null);
    });
    $("btnPlayAgain").addEventListener("click", () => {
      SFX.playPop();
      startNewGame();
    });
    $("btnBackCustomize").addEventListener("click", () => {
      $("resultModal").hidden = true;
      state.game.running = false;
      state.game.ended = false;
      clearInterval(gameTimer);
      switchView("customize");
    });

    // Cloud view & modal
    $("btnCloudPublish").addEventListener("click", () => openCloudModal(null));
    $("btnCloudRefresh").addEventListener("click", () => fetchCloudHamsters());
    $("cloudSearchInput").addEventListener("input", (e) => {
      state.cloud.search = e.target.value;
      renderCloudGrid();
    });
    $("sortScoreBtn").addEventListener("click", () => {
      state.cloud.sort = "score";
      $("sortScoreBtn").classList.add("active");
      $("sortRecentBtn").classList.remove("active");
      fetchCloudHamsters();
    });
    $("sortRecentBtn").addEventListener("click", () => {
      state.cloud.sort = "recent";
      $("sortRecentBtn").classList.add("active");
      $("sortScoreBtn").classList.remove("active");
      fetchCloudHamsters();
    });
    $("closeCloudFormModal").addEventListener("click", () => ($("cloudFormModal").hidden = true));
    $("btnCloudCancel").addEventListener("click", () => ($("cloudFormModal").hidden = true));
    $("cloudFormModal").addEventListener("click", (e) => {
      if (e.target === $("cloudFormModal")) $("cloudFormModal").hidden = true;
    });
    $("cloudEntryForm").addEventListener("submit", submitCloudForm);

    applyLanguage();
  }

  init();
})();

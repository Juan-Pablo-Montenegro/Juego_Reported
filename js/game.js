/* REPORTED — The Northglass Files (cliente principal) */
(function () {
  'use strict';

  const E = window.Engine;
  const R = window.Rules;
  const C = window.Content;
  const S = window.Sound;

  const SAVE_KEY = 'reported_save_v1';

  const CHAR_META = {
    Iris:  { role: 'Observatory Director', color: '#5ad1ff' },
    Theo:  { role: 'Optical Engineer',     color: '#ffb547' },
    Vera:  { role: 'Night Technician',     color: '#5be39a' },
    Finn:  { role: 'Archive Keeper',       color: '#b98cff' },
    Quinn: { role: 'Reporter · You',       color: '#ffd76a' }
  };

  const VALID_BGS = new Set(['title', 'atrium', 'control', 'archive', 'workshop', 'dome', 'coldstorage']);

  const ALL_ITEM_IDS = [];
  C.ACTS.forEach(a => a.scenes.forEach(sc => sc.steps.forEach(st => { if (st.id) ALL_ITEM_IDS.push(st.id); })));

  // ---------- Estado ----------
  function defaultState() {
    return {
      act: 0,
      scene: 0,
      step: 0,
      stars: {},
      answers: {},
      seenRules: [],
      mastered: {},
      esOn: false,
      sound: true,
      music: true
    };
  }

  let state = defaultState();

  // Estado de sesión (no persistente)
  const run = {
    mode: 'story',       // 'story' | 'practice'
    queue: [],           // lista de itemIds en modo práctica
    qIndex: 0,
    item: null,
    compiled: null,
    clueMap: null,
    selectedVerb: null,
    attempts: 0,
    revealed: false,
    revealedFull: false,
    lockedClues: [],
    prevLocked: [],
    lastResult: null,
    typeTimer: null,
    typingDone: false,
    fullNarrText: '',
    discoverQueue: [],
    discoverTotal: 0,
    discoverIdx: 0,
    discoverCb: null,
    currentBg: null,
    bgLayer: 0,
    currentActShown: -1,
    currentSceneKey: ''
  };

  // ---------- DOM helpers ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function charImg(name) {
    return 'assets/chars/' + String(name || 'quinn').toLowerCase() + '.jpg';
  }
  function charPairImg(speaker, listener) {
    if (!listener || listener === 'Quinn') return charImg(speaker);
    return 'assets/chars/' + String(speaker || 'quinn').toLowerCase() + '_to_' + String(listener).toLowerCase() + '.jpg';
  }
  function charMeta(name) {
    return CHAR_META[name] || { role: '', color: '#5ad1ff' };
  }
  function bgUrl(name) {
    const key = VALID_BGS.has(name) ? name : 'dome';
    return 'assets/bg/' + key + '.jpg';
  }

  function highlightText(text, pipeStr, color) {
    if (!pipeStr) return esc(text);
    const terms = pipeStr.split('|').map(s => s.trim()).filter(Boolean)
      .sort((a, b) => b.length - a.length);
    if (!terms.length) return esc(text);
    const pattern = terms.map(t => {
      const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pre = /^[A-Za-z0-9]/.test(t) ? '(?<![A-Za-z0-9])' : '';
      const post = /[A-Za-z0-9]$/.test(t) ? '(?![A-Za-z0-9])' : '';
      return pre + escaped + post;
    }).join('|');
    const re = new RegExp('(' + pattern + ')', 'gi');
    let out = '', last = 0, m;
    while ((m = re.exec(text)) !== null) {
      out += esc(text.slice(last, m.index));
      out += '<span class="hl" style="--c:' + color + '">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    out += esc(text.slice(last));
    return out;
  }

  function renderRuleGuide(key, opts) {
    const rule = R.RULES[key];
    if (!rule) return '';
    const cat = R.CATS[rule.cat];
    const o = opts || {};
    const sep = rule.sep || (rule.cat === 'stay' ? '=' : '→');
    const pairs = Array.isArray(rule.pairs) && rule.pairs.length
      ? rule.pairs
      : [[rule.shift, '']];

    let rightBadge = '';
    if (o.context === 'discover' && o.total > 1) {
      rightBadge = '<span class="rg-pill">' + o.step + ' / ' + o.total + '</span>';
    } else if (o.context === 'notebook') {
      const m = o.mastery || 0;
      rightBadge = m > 0
        ? '<span class="rg-pill mastered">★ ' + m + ' · Practicada</span>'
        : '<span class="rg-pill">Desbloqueada</span>';
    } else if (o.context === 'discover') {
      rightBadge = '<span class="rg-pill new">Nueva regla</span>';
    }

    const pairsHtml = pairs.map(pair => {
      const from = pair[0] || '';
      const to = pair[1] || '';
      if (!to) return '<div class="rg-pair"><span class="pt">' + esc(from) + '</span></div>';
      return '<div class="rg-pair">' +
        '<span class="pf">' + esc(from) + '</span>' +
        '<span class="pa">' + esc(sep) + '</span>' +
        '<span class="pt">' + esc(to) + '</span>' +
      '</div>';
    }).join('');

    const tipHtml = rule.tip
      ? '<div class="rg-tip"><span class="rg-tip-ic">✦</span><span>' + esc(rule.tip) + '</span></div>'
      : '';

    return (
      '<div class="rg" style="--c:' + cat.color + '">' +
        '<div class="rg-head">' +
          '<span class="rg-ic">' + esc(cat.icon) + '</span>' +
          '<div class="rg-head-main">' +
            '<div class="rg-title-row">' +
              '<h3 class="rg-title">' + esc(rule.title) + '</h3>' +
              rightBadge +
            '</div>' +
            '<p class="rg-summary">' + esc(rule.summary || rule.es) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="rg-pairs' + (pairs.length >= 5 ? ' dense' : '') + '">' + pairsHtml + '</div>' +
        '<div class="rg-ex">' +
          '<div class="rg-ex-row">' +
            '<span class="rg-tag">Directa</span>' +
            '<div class="rg-line">' + highlightText(rule.ex[0], (rule.hl && rule.hl[0]) || '', cat.color) + '</div>' +
          '</div>' +
          '<div class="rg-ex-row reported">' +
            '<span class="rg-tag on">↓ Reportada</span>' +
            '<div class="rg-line">' + highlightText(rule.ex[1], (rule.hl && rule.hl[1]) || '', cat.color) + '</div>' +
          '</div>' +
        '</div>' +
        tipHtml +
      '</div>'
    );
  }

  // ---------- Guardado ----------
  function loadLocal() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state = Object.assign(defaultState(), parsed);
        }
      }
    } catch (e) { /* sin localStorage */ }
    S.enabled = state.sound !== false;
    S.musicEnabled = state.music !== false;
    updateSoundBtn();
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* cuota llena o bloqueado */ }
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      }).catch(() => {});
    }
  }

  async function syncServerProgress() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    try {
      const res = await fetch('/api/progress');
      if (!res.ok) return;
      const data = await res.json();
      const srv = data && data.progress;
      if (srv && typeof srv === 'object') {
        const srvCount = Object.keys(srv.stars || {}).length;
        const locCount = Object.keys(state.stars || {}).length;
        if (srvCount > locCount) {
          state = Object.assign(defaultState(), srv);
          S.enabled = state.sound !== false;
          S.musicEnabled = state.music !== false;
          updateSoundBtn();
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
          if ($('title').classList.contains('on')) renderTitle();
        }
      }
    } catch (e) { /* modo archivo local o servidor offline */ }
  }

  // ---------- Fondo y polvo ----------
  function setBg(name) {
    const key = VALID_BGS.has(name) ? name : 'dome';
    if (run.currentBg === key) return;
    run.currentBg = key;
    const layers = document.querySelectorAll('#bg .bgl');
    if (layers.length < 2) return;
    const nextIdx = run.bgLayer === 0 ? 1 : 0;
    layers[nextIdx].style.backgroundImage = 'url("' + bgUrl(key) + '")';
    layers[nextIdx].classList.add('on');
    layers[run.bgLayer].classList.remove('on');
    run.bgLayer = nextIdx;
  }

  function startDust() {
    const canvas = $('dust');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const motes = Array.from({ length: 44 }, () => ({
      x: Math.random() * (w || 1280),
      y: Math.random() * (h || 720),
      r: 0.7 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.12 - Math.random() * 0.28,
      a: 0.12 + Math.random() * 0.38
    }));
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -8) { m.y = h + 8; m.x = Math.random() * w; }
        if (m.x < -8) m.x = w + 8;
        if (m.x > w + 8) m.x = -8;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(180, 225, 255, ' + m.a + ')';
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ---------- Pantallas y modales ----------
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('on'));
    const target = $(id);
    if (target) target.classList.add('on');
    if (id !== 'stage') document.body.classList.remove('casemode');
  }

  function openModal(id) {
    const el = $(id);
    if (el) el.classList.add('on');
  }
  function closeModal(id) {
    const el = $(id);
    if (el) el.classList.remove('on');
  }
  function closeAllModals() {
    ['discover', 'notebook', 'deduce', 'actcard', 'summary', 'menu'].forEach(closeModal);
  }

  function updateSoundBtn() {
    const btn = $('btnSound');
    if (btn) btn.classList.toggle('off', !S.enabled || !S.musicEnabled);
  }

  function musicLabel() {
    return (state.music !== false && state.sound !== false)
      ? '♪ Music: ON'
      : '🔇 Music: OFF (muted)';
  }

  function toggleMusic() {
    const next = !(state.music !== false && state.sound !== false);
    state.music = next;
    if (next && state.sound === false) {
      state.sound = true;
      S.enabled = true;
    }
    S.musicEnabled = next;
    updateSoundBtn();
    saveState();
    const tBtn = $('tMusic');
    if (tBtn) {
      tBtn.textContent = musicLabel();
      tBtn.classList.toggle('muted', !next);
    }
    const mBtn = $('mMusic');
    if (mBtn) mBtn.textContent = musicLabel();
  }

  function ensureAmbient(theme) {
    if (!S.enabled || !S.musicEnabled) return;
    if (theme && S.setTheme) S.setTheme(theme);
    else S.startAmbient();
  }

  function goMainMenu() {
    S.play('click');
    clearInterval(run.typeTimer);
    closeAllModals();
    $('result').classList.remove('on');
    run.discoverQueue = [];
    run.discoverCb = null;
    run.actDismiss = null;
    run.item = null;
    renderTitle();
  }

  // ---------- Título y capítulos ----------
  function totalStars() {
    let sum = 0;
    for (const k in state.stars) sum += Number(state.stars[k]) || 0;
    return sum;
  }

  function actItemStats(actIdx) {
    const act = C.ACTS[actIdx];
    let total = 0, done = 0, stars = 0;
    act.scenes.forEach(sc => sc.steps.forEach(st => {
      if (st.id) {
        total++;
        if (state.stars[st.id]) { done++; stars += state.stars[st.id]; }
      }
    }));
    return { total, done, stars, maxStars: total * 3 };
  }

  function hasProgress() {
    return Object.keys(state.stars).length > 0 || state.act > 0 || state.scene > 0 || state.step > 0;
  }

  function renderTitle() {
    setBg('title');
    if (S.setTheme) S.setTheme('venus');
    showScreen('title');
    const menu = $('titleMenu');
    const doneCount = Object.keys(state.stars).length;
    const musicOn = state.music !== false && state.sound !== false;
    const parts = [];
    if (hasProgress()) {
      const a = C.ACTS[Math.min(state.act, C.ACTS.length - 1)];
      parts.push(
        '<button class="btn primary" id="tContinue">▸ Continue investigation' +
        ' <span style="opacity:.75;font-size:13px;font-weight:400;margin-left:8px">Act ' + a.roman + ' · ' + doneCount + '/' + ALL_ITEM_IDS.length + '</span></button>'
      );
    }
    parts.push('<button class="btn ' + (hasProgress() ? '' : 'primary') + '" id="tNew">' + (hasProgress() ? '↺ New investigation' : '▸ Begin investigation') + '</button>');
    parts.push('<button class="btn" id="tChapters">☰ Case files (Clases 32 · 33 · 34)</button>');
    parts.push('<button class="btn" id="tPractice">◎ Practice signals</button>');
    parts.push('<button class="btn" id="tNotebook">✎ Reporter’s notebook (' + state.seenRules.length + '/' + Object.keys(R.RULES).length + ')</button>');
    parts.push('<button class="btn' + (musicOn ? '' : ' muted') + '" id="tMusic">' + musicLabel() + '</button>');
    if (actItemStats(2).done > 0 && actItemStats(2).done === actItemStats(2).total) {
      parts.push('<button class="btn" id="tFront">📰 Read front page</button>');
    }
    menu.innerHTML = parts.join('');

    if ($('tContinue')) $('tContinue').onclick = () => { S.play('click'); ensureAmbient(); startStory(state.act, state.scene, state.step, true); };
    $('tNew').onclick = () => {
      S.play('click'); ensureAmbient();
      if (hasProgress() && !confirm('Start a fresh investigation? Your saved progress will reset.')) return;
      const keepSound = state.sound;
      const keepMusic = state.music;
      const keepEs = state.esOn;
      state = defaultState();
      state.sound = keepSound;
      state.music = keepMusic;
      state.esOn = keepEs;
      saveState();
      startStory(0, 0, 0, false);
    };
    $('tChapters').onclick = () => { S.play('click'); ensureAmbient(); renderChapters(); };
    $('tPractice').onclick = () => { S.play('click'); ensureAmbient(); startPractice(); };
    $('tNotebook').onclick = () => { S.play('click'); openNotebook(); };
    $('tMusic').onclick = () => { S.play('click'); toggleMusic(); };
    if ($('tFront')) $('tFront').onclick = () => { S.play('page'); renderFrontPage(); };
  }

  function renderChapters() {
    setBg('title');
    showScreen('chapters');
    const list = $('chapterList');
    list.innerHTML = C.ACTS.map((act, idx) => {
      const st = actItemStats(idx);
      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      return '<div class="chap" data-act="' + idx + '">' +
        '<div class="num">' + act.roman + '</div>' +
        '<div class="chap-main">' +
          '<div class="t">' + esc(act.title) + ' <span class="chap-cls">' + esc(act.cls) + '</span></div>' +
          '<div class="s">' + esc(act.topic) + ' · ' + esc(act.topicEs) + '</div>' +
          '<div class="chap-bar"><span style="width:' + pct + '%"></span></div>' +
        '</div>' +
        '<div class="st"><span class="st-prog">' + st.done + '/' + st.total + '</span><span class="st-star">★ ' + st.stars + '</span></div>' +
        '</div>';
    }).join('');
    list.querySelectorAll('.chap').forEach(el => {
      el.onclick = () => {
        S.play('click');
        const idx = Number(el.dataset.act);
        startStory(idx, 0, 0, false);
      };
    });
  }

  // ---------- Flujo de historia y práctica ----------
  function startStory(actIdx, sceneIdx, stepIdx, resume) {
    run.mode = 'story';
    state.act = Math.max(0, Math.min(actIdx, C.ACTS.length - 1));
    state.scene = Math.max(0, Math.min(sceneIdx, C.ACTS[state.act].scenes.length - 1));
    state.step = Math.max(0, Math.min(stepIdx, C.ACTS[state.act].scenes[state.scene].steps.length - 1));
    if (!resume) {
      run.currentActShown = -1;
      run.currentSceneKey = '';
    }
    showScreen('stage');
    ensureAmbient(state.act === 1 ? 'covert' : 'venus');
    updateHud();
    if (!resume && state.scene === 0 && state.step === 0) {
      showActCard(state.act, () => enterStep(true));
    } else {
      enterStep(true);
    }
  }

  function startPractice() {
    // Priorizar ítems sin estrellas, con menos de 3 estrellas, o repaso mezclado
    const weak = ALL_ITEM_IDS.filter(id => !state.stars[id] || state.stars[id] < 3);
    const pool = weak.length >= 6 ? weak : ALL_ITEM_IDS.slice();
    // Mezcla ligera manteniendo algo de variedad entre actos
    const shuffled = pool.slice().sort(() => Math.random() - 0.5).slice(0, 10);
    run.mode = 'practice';
    run.queue = shuffled;
    run.qIndex = 0;
    run.currentActShown = -1;
    run.currentSceneKey = '';
    showScreen('stage');
    ensureAmbient('covert');
    enterPracticeItem();
  }

  function enterPracticeItem() {
    if (run.qIndex >= run.queue.length) {
      showPracticeSummary();
      return;
    }
    const id = run.queue[run.qIndex];
    const item = C.ITEMS[id];
    const sc = C.ACTS[item.act].scenes[item.scene];
    setBg(sc.bg);
    updateHud();
    showCaseItem(item);
  }

  function showActCard(actIdx, cb) {
    const act = C.ACTS[actIdx];
    const sc0 = act.scenes[0];
    setBg(sc0.bg);
    run.currentActShown = actIdx;
    S.play('whoosh');
    $('actInner').innerHTML =
      '<div class="act-card">' +
        '<div class="an">ACT ' + esc(act.roman) + ' · ' + esc(act.cls) + '</div>' +
        '<div class="at">' + esc(act.title) + '</div>' +
        '<div class="act-topics">' +
          '<div class="ac">' + esc(act.topic) + '</div>' +
          '<div class="ae">' + esc(act.topicEs) + '</div>' +
        '</div>' +
        '<div class="act-actions">' +
          '<button type="button" class="btn small ghost act-home" id="actHome">⌂ Main menu</button>' +
          '<span class="ago">Click o pulsa Enter / → para empezar ▸</span>' +
        '</div>' +
      '</div>';
    openModal('actcard');
    const dismiss = () => {
      closeModal('actcard');
      $('actcard').onclick = null;
      run.actDismiss = null;
      cb();
    };
    run.actDismiss = dismiss;
    $('actcard').onclick = dismiss;
    $('actHome').onclick = e => {
      e.stopPropagation();
      goMainMenu();
    };
  }

  function showLocCard(place, time) {
    const lc = $('loccard');
    lc.querySelector('b').textContent = place;
    lc.querySelector('span').textContent = time;
    lc.classList.remove('show');
    void lc.offsetWidth;
    lc.classList.add('show');
  }

  function updateHud() {
    if (run.mode === 'practice') {
      $('hudAct').textContent = 'PRACTICE · ' + (run.qIndex + 1) + '/' + run.queue.length;
      const curId = run.queue[Math.min(run.qIndex, run.queue.length - 1)];
      const curItem = C.ITEMS[curId];
      $('hudPlace').textContent = curItem ? C.ACTS[curItem.act].scenes[curItem.scene].place : '';
      $('hudBar').style.width = Math.round((run.qIndex / run.queue.length) * 100) + '%';
    } else {
      const act = C.ACTS[state.act];
      const sc = act.scenes[state.scene];
      const st = actItemStats(state.act);
      $('hudAct').textContent = 'ACT ' + act.roman + ' · ' + act.cls;
      $('hudPlace').textContent = sc.place + ' · ' + sc.time;
      $('hudBar').style.width = (st.total ? Math.round((st.done / st.total) * 100) : 0) + '%';
    }
    $('hudStars').textContent = '★ ' + totalStars();
    if ($('btnPrevStep')) $('btnPrevStep').disabled = !canRetreat();
  }

  function canRetreat() {
    if (run.mode === 'practice') return run.qIndex > 0;
    return state.scene > 0 || state.step > 0;
  }

  function enterStep(showLocIfNew, instantNarr) {
    closeModal('deduce');
    $('result').classList.remove('on');
    const act = C.ACTS[state.act];
    const sc = act.scenes[state.scene];
    const step = sc.steps[state.step];
    setBg(sc.bg);
    updateHud();
    saveState();

    const sceneKey = state.act + ':' + state.scene;
    if ((showLocIfNew || run.currentSceneKey !== sceneKey) && sc.place) {
      run.currentSceneKey = sceneKey;
      showLocCard(sc.place, sc.time);
    }

    if (step.deduce) {
      $('stage').classList.remove('narrating');
      document.body.classList.remove('casemode');
      showDeduce(step.deduce);
      return;
    }

    if (step.id) {
      showCaseItem(step);
      return;
    }

    // Paso narrativo
    showNarration(step, instantNarr);
  }

  function advanceStory() {
    if (run.mode === 'practice') {
      run.qIndex++;
      enterPracticeItem();
      return;
    }
    const act = C.ACTS[state.act];
    const sc = act.scenes[state.scene];
    if (state.step + 1 < sc.steps.length) {
      state.step++;
      enterStep(false, false);
    } else if (state.scene + 1 < act.scenes.length) {
      state.scene++;
      state.step = 0;
      enterStep(true, false);
    } else {
      showActSummary(state.act);
    }
  }

  function retreatStory() {
    if (!canRetreat()) return;
    if (run.mode === 'practice') {
      run.qIndex--;
      enterPracticeItem();
      return;
    }
    const act = C.ACTS[state.act];
    if (state.step > 0) {
      state.step--;
      enterStep(false, true);
    } else if (state.scene > 0) {
      state.scene--;
      const prevSc = act.scenes[state.scene];
      state.step = prevSc.steps.length - 1;
      enterStep(true, true);
    }
  }

  // ---------- Narración ----------
  function showNarration(step, instant) {
    if ($('answer') && $('answer').blur) $('answer').blur();
    $('stage').classList.add('narrating');
    document.body.classList.remove('casemode');
    const narr = $('narr');
    if (step.n) {
      const meta = charMeta(step.n);
      narr.classList.remove('nobody');
      narr.style.setProperty('--pc', meta.color);
      $('nImg').src = charImg(step.n);
      $('nImg').alt = step.n;
      $('nName').textContent = step.n + (meta.role ? ' · ' + meta.role : '');
    } else {
      narr.classList.add('nobody');
      narr.style.removeProperty('--pc');
      $('nName').textContent = '';
    }

    $('nEs').textContent = step.es || '';
    $('nEs').classList.toggle('on', !!state.esOn);
    $('btnEs').classList.toggle('on', !!state.esOn);
    if ($('btnNarrPrev')) $('btnNarrPrev').disabled = !canRetreat();

    clearInterval(run.typeTimer);
    run.fullNarrText = step.t || '';
    if (instant) {
      $('nText').textContent = run.fullNarrText;
      run.typingDone = true;
      return;
    }
    run.typingDone = false;
    $('nText').textContent = '';
    let idx = 0;
    run.typeTimer = setInterval(() => {
      idx += 2;
      $('nText').textContent = run.fullNarrText.slice(0, idx);
      if (idx >= run.fullNarrText.length) {
        clearInterval(run.typeTimer);
        run.typingDone = true;
      }
    }, 22);
  }

  function handleNarrAdvance(e) {
    if (e && e.target && (e.target.closest('#btnEs') || e.target.closest('#btnNarrPrev'))) return;
    if (!$('stage').classList.contains('narrating')) return;
    if (!run.typingDone) {
      clearInterval(run.typeTimer);
      $('nText').textContent = run.fullNarrText;
      run.typingDone = true;
      return;
    }
    S.play('click');
    advanceStory();
  }

  // ---------- Descubrimiento de señales ----------
  function itemRuleKeys(item) {
    const compiled = E.compileItem(item);
    const seen = new Set();
    const out = [];
    for (const cl of compiled.clues) {
      if (!seen.has(cl.rule)) { seen.add(cl.rule); out.push(cl.rule); }
    }
    for (const r of (item.r || [])) {
      if (!seen.has(r)) { seen.add(r); out.push(r); }
    }
    return out;
  }

  function queueDiscoveries(ruleKeys, onDone) {
    const unseen = ruleKeys.filter(k => R.RULES[k] && !state.seenRules.includes(k));
    if (!unseen.length) { onDone(); return; }
    run.discoverQueue = unseen;
    run.discoverTotal = unseen.length;
    run.discoverIdx = 0;
    run.discoverCb = onDone;
    showNextDiscovery();
  }

  function showNextDiscovery() {
    if (!run.discoverQueue.length) {
      closeModal('discover');
      const cb = run.discoverCb;
      run.discoverCb = null;
      if (cb) cb();
      return;
    }
    const key = run.discoverQueue.shift();
    run.discoverIdx++;
    if (!state.seenRules.includes(key)) state.seenRules.push(key);
    saveState();

    const rule = R.RULES[key];
    const cat = R.CATS[rule.cat];
    const card = $('discCard');
    const hasMore = run.discoverQueue.length > 0;
    if ($('loccard')) $('loccard').classList.remove('show');
    card.style.setProperty('--c', cat.color);
    S.play('discover');
    card.innerHTML =
      renderRuleGuide(key, { context: 'discover', step: run.discoverIdx, total: run.discoverTotal }) +
      '<div class="disc-foot">' +
        '<div class="disc-src"><span class="disc-dot"></span>Guardada en tu Notebook</div>' +
        '<div class="disc-actions">' +
          '<button type="button" class="btn small ghost" id="btnDiscHome">⌂ Main menu</button>' +
          '<button class="btn primary" id="btnDiscOk">' + (hasMore ? 'Siguiente señal ▸' : 'Entendido — reportar ▸') + '</button>' +
        '</div>' +
      '</div>';
    openModal('discover');
    $('btnDiscOk').onclick = () => {
      S.play('click');
      showNextDiscovery();
    };
    $('btnDiscHome').onclick = goMainMenu;
  }

  // ---------- Mesa del caso ----------
  function showCaseItem(item) {
    $('stage').classList.remove('narrating');
    document.body.classList.add('casemode');
    $('result').classList.remove('on');

    const keys = itemRuleKeys(item);
    queueDiscoveries(keys, () => mountCaseItem(item));
  }

  function shouldAutoReveal(item, clues) {
    if (run.mode === 'story' && state.act === 0 && state.scene <= 1 && state.step <= 5) return true;
    return clues.some(cl => (state.mastered[cl.rule] || 0) < 2);
  }

  function mountCaseItem(item) {
    run.item = item;
    run.compiled = E.compileItem(item);
    run.clueMap = E.mapCluesToQuote(item);
    run.attempts = 0;
    run.revealedFull = false;
    run.revealed = shouldAutoReveal(item, run.compiled.clues);
    run.lockedClues = new Array(run.compiled.clues.length).fill(false);
    run.prevLocked = run.lockedClues.slice();
    run.selectedVerb = null;

    // Testigo (ilustración conjunta cuando habla con otro personaje del juego)
    const meta = charMeta(item.s);
    const isPair = Boolean(item.l && item.l !== 'Quinn');
    const witnessEl = $('witness');
    if (witnessEl) witnessEl.classList.toggle('pair', isPair);
    const portrait = document.querySelector('#witness .portrait');
    if (portrait) portrait.style.setProperty('--pc', meta.color);
    const imgEl = $('wImg');
    imgEl.onerror = () => {
      imgEl.onerror = null;
      imgEl.src = charImg(item.s);
    };
    imgEl.src = isPair ? charPairImg(item.s, item.l) : charImg(item.s);
    imgEl.alt = isPair ? (item.s + ' speaking to ' + item.l) : item.s;
    const spkLabel = item.s === 'Quinn' ? 'You (Quinn)' : item.s;
    $('wName').textContent = spkLabel;
    $('wRole').textContent = meta.role;
    const listenerLabel = item.l === 'Quinn' ? 'you (Quinn)' : item.l;
    const lColor = isPair ? charMeta(item.l).color : 'var(--gold)';
    $('wTo').innerHTML = 'Speaking to <b style="color:' + lColor + '">' + esc(listenerLabel) + '</b>';

    // Etiqueta de tipo y contexto
    const kindInfo = R.KIND_LABEL[item.kind] || R.KIND_LABEL.st;
    const kb = $('kindBadge');
    kb.textContent = kindInfo.en + ' · ' + kindInfo.es;
    kb.style.color = kindInfo.color;
    $('ctx').textContent = item.ctx || '';

    // Cabecera / Selector de verbo
    setupVerbPicker(item);

    // Limpiar consola y feedback (o restaurar si ya fue respondido)
    $('feedback').innerHTML = '';
    $('feedback').classList.remove('on');
    const savedAns = state.answers[item.id];
    if (savedAns) {
      const cleanSaved = savedAns.replace(/\.$/, '');
      if (item.pick) {
        const choices = verbChoicesFor(item) || [];
        const matchedVerb = choices.find(v => cleanSaved.toLowerCase().startsWith(E.fixedHead(v, item.s, item.l).toLowerCase() + ' '));
        if (matchedVerb) {
          const btn = $('heads').querySelector('[data-verb="' + matchedVerb + '"]');
          if (btn) btn.click();
        }
      }
      const head = $('headChip').textContent.trim();
      if (head && cleanSaved.toLowerCase().startsWith(head.toLowerCase() + ' ')) {
        $('answer').value = cleanSaved.slice(head.length + 1);
      } else {
        $('answer').value = cleanSaved;
      }
      updateScanControls();
      onAnswerInput(true);
    } else {
      $('answer').value = '';
      updateScanControls();
      renderQuote();
      renderShiftMap();
      setTimeout(() => { $('answer').focus(); }, 40);
    }
  }

  function verbChoicesFor(item) {
    if (!item.pick) return null;
    if (Array.isArray(item.pick)) return item.pick;
    if (item.kind === 'q' || item.kind === 'cmd') return ['asked', 'toldTo', 'askedTo', 'said'];
    return ['told', 'said'];
  }

  function acceptedVerbList(item) {
    const set = new Set();
    for (const f of item.forms) for (const v of f.v.split('|')) set.add(v);
    for (const sf of (item.soft || [])) for (const v of sf.v.split('|')) set.add(v);
    return [...set];
  }

  function isVerbCompatible(item, verb) {
    const acc = acceptedVerbList(item);
    if (acc.includes(verb)) return true;
    // a3-29 tiene 'told' en pick sobre una orden con toldTo
    if (item.kind === 'cmd' && verb === 'told' && acc.includes('toldTo')) return true;
    return false;
  }

  function verbBtnLabel(verb, item) {
    const card = R.VERB_CARDS[verb];
    const head = E.fixedHead(verb, item.s, item.l);
    if (!card) return esc(head);
    const pat = card.pattern.filter(p => p !== card.word).join(' ');
    return '<span>' + esc(head) + '</span> <span style="opacity:.62;font-size:12px">[' + esc(pat) + ']</span>';
  }

  function setupVerbPicker(item) {
    const heads = $('heads');
    heads.classList.remove('need');
    const choices = verbChoicesFor(item);
    if (!choices) {
      heads.innerHTML = '';
      run.selectedVerb = run.compiled.verbs[0];
      $('headChip').textContent = E.fixedHead(run.selectedVerb, item.s, item.l);
      return;
    }

    $('headChip').textContent = '';
    heads.innerHTML = choices.map(v => {
      const card = R.VERB_CARDS[v];
      const title = card ? (card.pattern.join(' ') + ' — ' + card.hint) : v;
      return '<button type="button" class="hopt" data-verb="' + esc(v) + '" title="' + esc(title) + '">' + verbBtnLabel(v, item) + '</button>';
    }).join('');

    heads.querySelectorAll('.hopt').forEach(btn => {
      btn.onclick = () => {
        const v = btn.dataset.verb;
        if (!isVerbCompatible(item, v)) {
          S.play('err');
          btn.classList.add('wrong');
          const card = R.VERB_CARDS[v];
          const kindInfo = R.KIND_LABEL[item.kind] || R.KIND_LABEL.st;
          $('evTip').textContent = card
            ? '«' + card.word + '» (' + card.pattern.join(' ') + ' — ' + card.hint + ') no encaja con ' + kindInfo.es.toLowerCase() + '.'
            : 'Ese verbo no encaja aquí.';
          return;
        }
        S.play('click');
        heads.querySelectorAll('.hopt').forEach(b => b.classList.remove('sel'));
        btn.classList.add('sel');
        heads.classList.remove('need');
        run.selectedVerb = v;
        $('headChip').textContent = E.fixedHead(v, item.s, item.l);
        const card = R.VERB_CARDS[v];
        if (card) $('evTip').textContent = card.pattern.join(' ') + ' · ' + card.hint;
        onAnswerInput(true);
        $('answer').focus();
      };
    });
  }

  function updateScanControls() {
    const btn = $('btnScan');
    btn.disabled = false;
    btn.classList.toggle('active', !!run.revealed);
    if (run.revealed) {
      btn.textContent = '◉ Ocultar pistas';
      btn.title = 'Oculta las ayudas visuales si quieres practicar sin pistas';
      $('evTip').textContent = 'Pasa el cursor por una pista o haz clic para ver su guía.';
    } else {
      btn.textContent = '◎ Mostrar pistas';
      btn.title = 'Resalta las palabras que debes cambiar y muestra ayudas';
      $('evTip').textContent = 'Detecta los cambios por tu cuenta o pulsa «Mostrar pistas».';
    }
  }

  function revealSignals() {
    run.revealed = !run.revealed;
    S.play('click');
    updateScanControls();
    renderQuote();
    renderShiftMap();
  }

  function clueChipContent(cl, isLocked) {
    const rule = R.RULES[cl.rule];
    const cat = R.CATS[rule.cat];
    const fromHtml = '<span class="sp-from">' + esc(cl.from) + '</span>';
    if (isLocked) {
      const target = cl.absent ? 'omitida' : cl.display;
      return '<span class="sp-check">✓</span>' + fromHtml + '<span class="sp-arr">→</span><span class="sp-to">' + esc(target) + '</span>';
    }
    const lvl = state.mastered[cl.rule] || 0;
    if (lvl === 0) {
      const target = cl.absent ? 'omitir' : cl.display;
      return fromHtml + '<span class="sp-arr">→</span><span class="sp-to">' + esc(target) + '</span>';
    }
    return fromHtml + '<span class="sp-arr">·</span><span class="sp-to">' + esc(cat.es) + '</span>';
  }

  function renderQuote() {
    const { toks, map } = run.clueMap;
    const clues = run.compiled.clues;
    const html = ['<span class="qm">“</span>'];

    toks.forEach((tk, ti) => {
      if (!tk.word) {
        html.push(esc(tk.text));
        return;
      }
      const cIdxs = map[ti] || [];
      if (!cIdxs.length) {
        html.push('<span class="w">' + esc(tk.text) + '</span>');
        return;
      }
      const allLocked = cIdxs.every(ci => run.lockedClues[ci]);
      const show = run.revealed || allLocked;
      const prioCi = cIdxs.find(ci => !run.lockedClues[ci]);
      const mainCi = prioCi !== undefined ? prioCi : cIdxs[0];
      const mainCat = R.CATS[R.RULES[clues[mainCi].rule].cat];

      if (!show) {
        html.push('<span class="w" data-cis="' + cIdxs.join(',') + '">' + esc(tk.text) + '</span>');
        return;
      }

      html.push(
        '<span class="w sig' + (allLocked ? ' locked' : '') + '" style="--c:' + mainCat.color + '" data-ci="' + mainCi + '" data-cis="' + cIdxs.join(',') + '">' +
        esc(tk.text) +
        '</span>'
      );
    });

    html.push('<span class="qm">”</span>');
    const qEl = $('quote');
    qEl.innerHTML = html.join('');

    // Bandeja limpia de pistas debajo de la cita (sin separar palabras ni solapar etiquetas)
    const strip = $('sigStrip');
    const pills = [];
    clues.forEach((cl, ci) => {
      const locked = run.lockedClues[ci];
      if (!run.revealed && !locked) return;
      const rule = R.RULES[cl.rule];
      const cat = R.CATS[rule.cat];
      const justPopped = locked && !run.prevLocked[ci];
      pills.push(
        '<button type="button" class="sig-pill' + (locked ? ' locked' : '') + (justPopped ? ' pop' : '') + '" style="--c:' + cat.color + '" data-ci="' + ci + '" data-rule="' + esc(cl.rule) + '">' +
          clueChipContent(cl, locked) +
        '</button>'
      );
    });
    if (strip) {
      strip.innerHTML = pills.join('');
      strip.classList.toggle('empty', pills.length === 0);
    }

    const focusClue = ci => {
      const cl = clues[ci];
      if (cl && R.RULES[cl.rule]) {
        $('evTip').textContent = R.RULES[cl.rule].title + ': ' + (R.RULES[cl.rule].summary || R.RULES[cl.rule].es);
      }
      qEl.querySelectorAll('.w.sig').forEach(w => {
        const list = (w.dataset.cis || '').split(',');
        w.classList.toggle('hot', list.includes(String(ci)));
      });
      if (strip) {
        strip.querySelectorAll('.sig-pill').forEach(p => {
          p.classList.toggle('hot', Number(p.dataset.ci) === ci);
        });
      }
    };
    const clearFocus = () => {
      qEl.querySelectorAll('.w.sig.hot').forEach(w => w.classList.remove('hot'));
      if (strip) strip.querySelectorAll('.sig-pill.hot').forEach(p => p.classList.remove('hot'));
    };

    qEl.querySelectorAll('.w.sig[data-ci]').forEach(el => {
      el.onmouseenter = () => focusClue(Number(el.dataset.ci));
      el.onmouseleave = clearFocus;
      el.onclick = () => {
        const cl = clues[Number(el.dataset.ci)];
        if (cl && R.RULES[cl.rule]) openNotebook(cl.rule);
      };
    });

    if (strip) {
      strip.querySelectorAll('.sig-pill[data-ci]').forEach(el => {
        el.onmouseenter = () => focusClue(Number(el.dataset.ci));
        el.onmouseleave = clearFocus;
        el.onclick = () => {
          if (R.RULES[el.dataset.rule]) openNotebook(el.dataset.rule);
        };
      });
    }
  }

  function renderShiftMap() {
    const clues = run.compiled.clues;
    const extras = (run.item.r || []).filter(rk => !clues.some(c => c.rule === rk));
    const rows = [];
    const lockedCount = run.lockedClues.filter(Boolean).length;

    if ($('mapCount')) {
      if (clues.length) {
        const allDone = lockedCount === clues.length;
        $('mapCount').textContent = allDone ? '✓ ' + lockedCount + '/' + clues.length : lockedCount + '/' + clues.length;
        $('mapCount').classList.toggle('done', allDone);
      } else {
        $('mapCount').textContent = '';
        $('mapCount').classList.remove('done');
      }
    }

    clues.forEach((cl, ci) => {
      const rule = R.RULES[cl.rule];
      const cat = R.CATS[rule.cat];
      const locked = run.lockedClues[ci];
      const showTarget = run.revealed || locked;
      const targetTxt = locked
        ? (cl.absent ? 'omitted' : cl.display)
        : (showTarget ? ((state.mastered[cl.rule] || 0) === 0 ? (cl.absent ? 'omit' : cl.display) : '?') : '?');
      rows.push(
        '<li class="mrow' + (locked ? ' locked' : '') + '" style="--c:' + cat.color + '" data-rule="' + esc(cl.rule) + '">' +
          '<span class="ic">' + esc(cat.icon) + '</span>' +
          '<div class="mbody"><div class="mt">' + esc(rule.title) + '</div>' +
          '<div class="mf">' + esc(cl.from) + ' → <b>' + esc(targetTxt) + '</b></div></div>' +
          '<span class="led"></span>' +
        '</li>'
      );
    });

    extras.forEach(rk => {
      const rule = R.RULES[rk];
      if (!rule) return;
      const cat = R.CATS[rule.cat];
      const compact = (rule.pairs && rule.pairs[0])
        ? (rule.pairs[0][0] + ' ' + (rule.sep || '→') + ' ' + rule.pairs[0][1])
        : rule.shift;
      rows.push(
        '<li class="mrow info" style="--c:' + cat.color + '" data-rule="' + esc(rk) + '">' +
          '<span class="ic">' + esc(cat.icon) + '</span>' +
          '<div class="mbody"><div class="mt">' + esc(rule.title) + '</div>' +
          '<div class="mf"><b>' + esc(compact) + '</b></div></div>' +
          '<span class="led"></span>' +
        '</li>'
      );
    });

    const list = $('mapList');
    list.innerHTML = rows.join('');
    const setLegend = rule => {
      if (!rule) {
        $('mapLegend').innerHTML = '<span class="ml-hint">Haz clic en cualquier regla para abrir su guía.</span>';
        return;
      }
      $('mapLegend').innerHTML =
        '<div class="ml-txt">' + esc(rule.summary || rule.es) + '</div>' +
        '<div class="ml-hint">Clic en la regla para ver la guía completa</div>';
    };
    list.querySelectorAll('.mrow[data-rule]').forEach(el => {
      el.onmouseenter = () => {
        const rule = R.RULES[el.dataset.rule];
        if (rule) setLegend(rule);
      };
      el.onclick = () => {
        const rule = R.RULES[el.dataset.rule];
        if (rule) openNotebook(el.dataset.rule);
      };
    });
    const firstRule = clues[0] ? R.RULES[clues[0].rule] : (extras[0] ? R.RULES[extras[0]] : null);
    setLegend(firstRule);
  }

  // ---------- Detección en vivo y evaluación ----------
  function looksLikeFullSentence(raw, item) {
    const s = String(raw || '').trim().toLowerCase().replace(/^["'\u201c\u2018]+/, '');
    const sp = E.PEOPLE[item.s];
    const speakers = sp && sp.self ? ['i'] : [item.s.toLowerCase(), sp ? sp.s : ''];
    const verbs = ['told', 'said', 'claimed', 'explained', 'promised', 'warned', 'asked', 'advised', 'encouraged', 'wanted\\s+to\\s+know', 'wondered'];
    const re = new RegExp('^(' + speakers.filter(Boolean).join('|') + ')\\s+(' + verbs.join('|') + ')\\b');
    return re.test(s);
  }

  function buildCandidateText() {
    const raw = $('answer').value.trim();
    const item = run.item;
    if (!item) return raw;
    if (looksLikeFullSentence(raw, item)) return raw;
    if (run.selectedVerb) {
      const head = E.fixedHead(run.selectedVerb, item.s, item.l);
      return raw ? (head + ' ' + raw) : head;
    }
    return raw;
  }

  function onAnswerInput(silent) {
    if (!run.item) return;
    if (!silent) S.play('key');
    const candidate = buildCandidateText();
    const tokens = E.tokenize(candidate);
    const bodyTokens = E.stripHead(run.item, tokens);
    // Para pistas "absent" (omitir Do/Please), exigir al menos una palabra útil del cuerpo (no solo "that")
    const hasBodyInput = bodyTokens.some(t => t !== 'that');
    const nextLocked = run.compiled.clues.map(cl => {
      if (cl.absent && !hasBodyInput) return false;
      return E.clueMet(cl, bodyTokens);
    });
    const newlyLocked = nextLocked.some((v, i) => v && !run.lockedClues[i]);
    run.prevLocked = run.lockedClues.slice();
    run.lockedClues = nextLocked;
    if (newlyLocked) S.play('lock');
    renderQuote();
    renderShiftMap();
  }

  function renderDiffHtml(ops, showExpected) {
    if (!ops || !ops.length) return '';
    return ops.map(o => {
      if (o.op === 'ok') return '<span>' + esc(o.a) + '</span>';
      if (o.op === 'extra') return '<span class="bad">' + esc(o.a) + '</span>';
      if (o.op === 'sub') {
        return '<span class="bad">' + esc(o.a) + '</span>' + (showExpected ? ' <span class="add">' + esc(o.e) + '</span>' : '');
      }
      // miss
      return showExpected ? '<span class="add">' + esc(o.e) + '</span>' : '<span class="miss" title="missing word"></span>';
    }).join(' ');
  }

  function submitReport() {
    if (!run.item || $('result').classList.contains('on')) return;
    const item = run.item;
    const raw = $('answer').value.trim();

    if (item.pick && !run.selectedVerb && !looksLikeFullSentence(raw, item)) {
      S.play('err');
      $('heads').classList.remove('need');
      void $('heads').offsetWidth;
      $('heads').classList.add('need');
      $('evTip').textContent = 'Elige primero el verbo de reporte arriba (o escribe la frase entera).';
      return;
    }

    if (!raw) {
      S.play('err');
      $('typeline').classList.remove('shake');
      void $('typeline').offsetWidth;
      $('typeline').classList.add('shake');
      $('answer').focus();
      return;
    }

    const full = buildCandidateText();
    const res = E.evaluate(item, full);

    if (res.ok) {
      handleSuccess(item, full, res);
    } else {
      handleFailure(item, full, res);
    }
  }

  function handleSuccess(item, full, res) {
    S.play('stamp');
    setTimeout(() => S.play('ok'), 120);
    $('feedback').classList.remove('on');
    $('feedback').innerHTML = '';

    // Calcular estrellas
    let stars = 3;
    if (run.revealedFull) stars = 1;
    else if (run.attempts >= 2) stars = 1;
    else if (run.attempts === 1) stars = 2;

    const prev = state.stars[item.id] || 0;
    if (stars > prev) state.stars[item.id] = stars;
    // Guardar la frase del jugador formateada limpiamente
    const clean = full.replace(/\s+/g, ' ').trim();
    const formatted = clean.charAt(0).toUpperCase() + clean.slice(1).replace(/[.!?]*$/, '') + '.';
    state.answers[item.id] = formatted;

    // Actualizar dominio de reglas si resolvió limpio
    if (stars >= 2) {
      for (const rk of itemRuleKeys(item)) {
        state.mastered[rk] = (state.mastered[rk] || 0) + 1;
      }
    }

    // Asegurar que todas las pistas queden bloqueadas visualmente
    run.prevLocked = run.lockedClues.slice();
    run.lockedClues = run.compiled.clues.map(() => true);
    renderQuote();
    renderShiftMap();

    saveState();
    updateHud();

    // Mostrar resultado
    const starsHtml = [1, 2, 3].map(i => '<span class="' + (i <= stars ? '' : 'off') + '">★</span>').join('');
    $('resStars').innerHTML = starsHtml;
    $('resSentence').innerHTML = highlightResultSentence(formatted, run.compiled.clues);

    const noteEl = $('resNote');
    if (res.soft) {
      noteEl.textContent = res.soft;
      noteEl.classList.add('on');
    } else {
      noteEl.textContent = '';
      noteEl.classList.remove('on');
    }

    const lineEl = $('resLine');
    if (item.line) {
      lineEl.innerHTML = '<img src="' + esc(charImg(item.line.w)) + '" alt="' + esc(item.line.w) + '"><span><b>' + esc(item.line.w) + ':</b> “' + esc(item.line.t) + '”</span>';
      lineEl.style.display = 'flex';
    } else {
      lineEl.innerHTML = '';
      lineEl.style.display = 'none';
    }

    $('btnNext').textContent = run.mode === 'practice' && run.qIndex + 1 >= run.queue.length ? 'Finish practice ▸' : 'Next ▸';
    $('result').classList.add('on');
  }

  function highlightResultSentence(sentence, clues) {
    // Resaltar de forma segura las palabras objetivo sobre texto plano antes de convertir a HTML
    const ranges = [];
    const seen = new Set();
    for (const cl of clues) {
      if (cl.absent || !cl.display || seen.has(cl.display.toLowerCase())) continue;
      seen.add(cl.display.toLowerCase());
      const cat = R.CATS[R.RULES[cl.rule].cat];
      const escapedTerm = cl.display.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pre = /^[A-Za-z0-9]/.test(cl.display) ? '(?<![A-Za-z0-9])' : '';
      const post = /[A-Za-z0-9]$/.test(cl.display) ? '(?![A-Za-z0-9])' : '';
      const re = new RegExp(pre + escapedTerm + post, 'i');
      const m = re.exec(sentence);
      if (m) {
        const start = m.index, end = m.index + m[0].length;
        if (!ranges.some(r => start < r.end && end > r.start)) {
          ranges.push({ start, end, color: cat.color });
        }
      }
    }
    if (!ranges.length) return esc(sentence);
    ranges.sort((a, b) => a.start - b.start);
    let out = '', last = 0;
    for (const r of ranges) {
      out += esc(sentence.slice(last, r.start));
      out += '<span class="hl" style="--c:' + r.color + '">' + esc(sentence.slice(r.start, r.end)) + '</span>';
      last = r.end;
    }
    out += esc(sentence.slice(last));
    return out;
  }

  function handleFailure(item, full, res) {
    run.attempts++;
    S.play('err');
    $('typeline').classList.remove('shake');
    void $('typeline').offsetWidth;
    $('typeline').classList.add('shake');

    // Auto-revelar señales para ayudar al jugador a ver qué cambió
    if (!run.revealed) {
      run.revealed = true;
      updateScanControls();
      renderQuote();
      renderShiftMap();
    }

    const showExpectedDiff = run.attempts >= 2 || res.closeCall;
    const diffHtml = res.near ? renderDiffHtml(res.near.ops, showExpectedDiff) : esc(full);

    const bullets = [];
    for (const n of res.notes) {
      bullets.push(
        '<li style="--c:#ff9b8f">' +
          '<span class="fb-chip">Estructura</span>' +
          '<span class="fb-desc">' + esc(n.es) + '</span>' +
        '</li>'
      );
    }
    for (const cr of res.clues) {
      if (!cr.met) {
        const rule = R.RULES[cr.clue.rule];
        const cat = R.CATS[rule.cat];
        const chipTxt = cr.clue.absent
          ? 'omitir «' + cr.clue.from + '»'
          : cr.clue.from + ' → ' + cr.clue.display;
        bullets.push(
          '<li style="--c:' + cat.color + '">' +
            '<span class="fb-chip">' + esc(chipTxt) + '</span>' +
            '<span class="fb-desc">' + esc(rule.summary || rule.es) + '</span>' +
          '</li>'
        );
      }
    }
    if (!bullets.length && res.near) {
      bullets.push(
        '<li style="--c:#ffd76a">' +
          '<span class="fb-chip">Revisa</span>' +
          '<span class="fb-desc">Comprueba el orden o las palabras marcadas arriba.' +
            (res.closeCall ? ' Estás muy cerca.' : '') + '</span>' +
        '</li>'
      );
    }

    const fb = $('feedback');
    fb.innerHTML =
      '<div class="fb">' +
        '<div class="fb-head">' +
          '<h4>' + (res.closeCall ? 'Almost there — revisa un detalle' : 'Revisa estas señales') + '</h4>' +
          (run.attempts >= 2 ? '<button class="btn small ghost" id="btnShowSol">Mostrar respuesta válida</button>' : '') +
        '</div>' +
        '<div class="yours">' + diffHtml + '</div>' +
        '<ul class="fb-list">' + bullets.join('') + '</ul>' +
      '</div>';
    fb.classList.add('on');

    if ($('btnShowSol')) {
      $('btnShowSol').onclick = () => {
        S.play('click');
        run.revealedFull = true;
        fillCanonicalSolution();
      };
    }
    $('answer').focus();
  }

  function fillCanonicalSolution() {
    const item = run.item;
    const canon = run.compiled.canonical.replace(/\.$/, '');
    if (item.pick) {
      // Seleccionar el primer verbo compatible disponible en #heads
      const choices = verbChoicesFor(item) || [];
      const firstValid = choices.find(v => isVerbCompatible(item, v));
      if (firstValid) {
        const btn = $('heads').querySelector('[data-verb="' + firstValid + '"]');
        if (btn) btn.click();
      }
    }
    const head = $('headChip').textContent.trim();
    if (head && canon.toLowerCase().startsWith(head.toLowerCase() + ' ')) {
      $('answer').value = canon.slice(head.length + 1);
    } else {
      $('answer').value = canon;
    }
    onAnswerInput(true);
    $('answer').focus();
  }

  // ---------- Deducción ----------
  function showDeduce(ded) {
    const panel = $('dedPanel');
    const act = C.ACTS[state.act];
    const leadChar = act.id === 1 ? 'Vera' : 'Theo';
    const letters = ['A', 'B', 'C', 'D'];
    let solved = false;
    panel.innerHTML =
      '<div class="ded-top">' +
        '<img src="' + esc(charImg(leadChar)) + '" alt="' + esc(leadChar) + '">' +
        '<div>' +
          '<div class="ded-k">Case deduction · Act ' + esc(act.roman) + '</div>' +
          '<div class="ded-q">' + esc(ded.q) + '</div>' +
          '<div class="ded-es">' + esc(ded.es) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ded-opts">' +
        ded.options.map((o, i) =>
          '<button class="ded-opt" data-i="' + i + '">' +
            '<span class="ded-key">' + (letters[i] || (i + 1)) + '</span>' +
            '<span class="ded-txt">' + esc(o.t) + '</span>' +
          '</button>'
        ).join('') +
      '</div>' +
      '<div class="ded-why" id="dedWhy"></div>' +
      '<div class="modal-foot">' +
        '<button type="button" class="btn small ghost" id="dedHome">⌂ Main menu</button>' +
        '<button class="btn primary" id="dedNext" disabled>Continue investigation ▸</button>' +
      '</div>';

    openModal('deduce');
    $('dedHome').onclick = goMainMenu;
    panel.querySelectorAll('.ded-opt').forEach(btn => {
      btn.onclick = () => {
        if (solved) return;
        const opt = ded.options[Number(btn.dataset.i)];
        const whyEl = $('dedWhy');
        whyEl.textContent = opt.why;
        whyEl.classList.add('on');
        whyEl.classList.toggle('ok', !!opt.ok);
        whyEl.classList.toggle('no', !opt.ok);
        if (opt.ok) {
          solved = true;
          S.play('ok');
          btn.classList.add('ok');
          $('dedNext').disabled = false;
        } else {
          S.play('err');
          btn.classList.add('no');
        }
      };
    });
    $('dedNext').onclick = () => {
      S.play('click');
      closeModal('deduce');
      advanceStory();
    };
  }

  // ---------- Resumen de acto / práctica ----------
  function showActSummary(actIdx) {
    const act = C.ACTS[actIdx];
    const st = actItemStats(actIdx);
    const pct = st.maxStars ? Math.round((st.stars / st.maxStars) * 100) : 0;
    // Reunir reglas del acto
    const actRules = new Set();
    act.scenes.forEach(sc => sc.steps.forEach(step => {
      if (step.id) itemRuleKeys(step).forEach(rk => actRules.add(rk));
    }));
    const tags = [...actRules].map(rk => {
      const rule = R.RULES[rk];
      const cat = rule ? R.CATS[rule.cat] : null;
      return rule && cat
        ? '<span style="--c:' + cat.color + '"><b>' + esc(cat.icon) + '</b> ' + esc(rule.title) + '</span>'
        : '';
    }).join('');

    const isLastAct = actIdx + 1 >= C.ACTS.length;
    $('sumPanel').innerHTML =
      '<div class="sum-head">' +
        '<div class="ded-k">ACT ' + esc(act.roman) + ' COMPLETE · ' + esc(act.cls) + '</div>' +
        '<h2>' + esc(act.title) + '</h2>' +
        '<div class="sum-sub">' + esc(act.topic) + ' · ' + esc(act.topicEs) + '</div>' +
      '</div>' +
      '<div class="sum-score">' +
        '<div class="sum-big">★ ' + st.stars + ' <span>/ ' + st.maxStars + '</span></div>' +
        '<div class="sum-bar"><span style="width:' + pct + '%"></span></div>' +
      '</div>' +
      '<div class="sum-label">Señales trabajadas en este acto</div>' +
      '<div class="sum-sigs">' + tags + '</div>' +
      '<div class="sum-actions">' +
        '<button class="btn ghost" id="sumTitle">⌂ Main menu</button>' +
        '<button class="btn primary" id="sumNext">' + (isLastAct ? 'Publish morning edition ▸' : 'Continue to Act ' + C.ACTS[actIdx + 1].roman + ' ▸') + '</button>' +
      '</div>';

    S.play('ok');
    openModal('summary');
    $('sumNext').onclick = () => {
      S.play('click');
      closeModal('summary');
      if (isLastAct) {
        renderFrontPage();
      } else {
        startStory(actIdx + 1, 0, 0, false);
      }
    };
    $('sumTitle').onclick = () => {
      S.play('click');
      closeModal('summary');
      renderTitle();
    };
  }

  function showPracticeSummary() {
    let earned = 0;
    run.queue.forEach(id => { earned += state.stars[id] || 0; });
    const max = run.queue.length * 3;
    const pct = max ? Math.round((earned / max) * 100) : 0;
    $('sumPanel').innerHTML =
      '<div class="sum-head">' +
        '<div class="ded-k">PRACTICE COMPLETE</div>' +
        '<h2>Signal Drill</h2>' +
        '<div class="sum-sub">Repasaste ' + run.queue.length + ' testimonios de The Northglass Files.</div>' +
      '</div>' +
      '<div class="sum-score">' +
        '<div class="sum-big">★ ' + earned + ' <span>/ ' + max + '</span></div>' +
        '<div class="sum-bar"><span style="width:' + pct + '%"></span></div>' +
      '</div>' +
      '<div class="sum-actions">' +
        '<button class="btn ghost" id="sumTitle">⌂ Main menu</button>' +
        '<button class="btn primary" id="sumAgain">Practice another 10 ▸</button>' +
      '</div>';
    S.play('ok');
    openModal('summary');
    $('sumAgain').onclick = () => { closeModal('summary'); startPractice(); };
    $('sumTitle').onclick = () => { closeModal('summary'); renderTitle(); };
  }

  // ---------- Portada final del periódico ----------
  function playerOrCanon(id) {
    if (state.answers[id]) return state.answers[id];
    const item = C.ITEMS[id];
    return item ? E.compileItem(item).canonical : '';
  }

  function renderFrontPage() {
    setBg('title');
    if (S.setTheme) S.setTheme('venus');
    showScreen('front');
    S.play('page');
    const q = id => '<span class="yours">' + esc(playerOrCanon(id)) + '</span>';
    $('paper').innerHTML =
      '<div class="mast">' +
        '<h1>THE NORTHGLASS COURIER</h1>' +
        '<div class="meta"><span>VOL. XLII · SPECIAL MORNING EDITION</span><span>MONDAY · DAWN</span><span>ALL STATEMENTS VERIFIED</span></div>' +
      '</div>' +
      '<div class="head">AURORA PROTOTYPE SAFE AFTER NIGHT OF MISREAD SIGNALS</div>' +
      '<div class="sub">No theft, no cover-up — just a failing cooler, an old floor plan, and words that travelled too fast.</div>' +
      '<div class="by">By Quinn · Night Desk · Total stars earned: ★ ' + totalStars() + '</div>' +
      '<div class="cols">' +
        '<p>When the main glass display in Northglass Observatory was found empty late Sunday night, staff feared the priceless Aurora lens had been stolen. Early logs deepened the mystery: ' + q('a1-15') + ' Worse still, ' + q('a1-17') + '</p>' +
        '<p>Security recordings revealed that the protocol had been strict from the beginning. Hours before the scare, ' + q('a2-15') + ' When the cooling unit began to fail, ' + q('a3-04') + '</p>' +
        '<p>Once the full team gathered under the telescope dome at dawn, the missing pieces came together in their own words. ' + q('a3-17') + ' Meanwhile, engineer Theo Marsh cleared his name: ' + q('a3-16') + '</p>' +
        '<p>Why had the loading bay been searched first? ' + q('a3-28') + ' A misread room number had sent half the team in the wrong direction while the prototype sat chilled and intact in cold storage.</p>' +
        '<p>By sunrise, normal operations resumed on the mountain. ' + q('a3-27') + ' Every quote in this morning’s edition was filed directly from the night’s recordings — accurately reported, word for word.</p>' +
      '</div>' +
      '<div class="foot">' +
        '<span>Classes 32 · 33 · 34 Complete · The Northglass Files</span>' +
        '<div style="display:flex;gap:10px">' +
          '<button class="btn" id="fpFiles">Case files</button>' +
          '<button class="btn" id="fpTitle">Title screen</button>' +
        '</div>' +
      '</div>';

    $('fpFiles').onclick = () => { S.play('click'); renderChapters(); };
    $('fpTitle').onclick = () => { S.play('click'); renderTitle(); };
  }

  // ---------- Cuaderno de reportero ----------
  function openNotebook(focusRule) {
    S.play('page');
    const panel = $('nbPanel');
    const allKeys = Object.keys(R.RULES);
    const unlockedCount = state.seenRules.length;

    const catsHtml = Object.keys(R.CATS).map(catKey => {
      const cat = R.CATS[catKey];
      const rules = allKeys.filter(rk => R.RULES[rk].cat === catKey);
      if (!rules.length) return '';
      let catUnlocked = 0;
      const btns = rules.map(rk => {
        const rule = R.RULES[rk];
        const unlocked = state.seenRules.includes(rk) || (state.mastered[rk] || 0) > 0;
        if (unlocked) catUnlocked++;
        const m = state.mastered[rk] || 0;
        return '<button type="button" class="nb-card' + (unlocked ? '' : ' locked') + '" style="--c:' + cat.color + '" data-rk="' + esc(rk) + '">' +
          '<span>' + esc(unlocked ? rule.title : '???') + '</span>' +
          (m > 0 ? '<span class="m">★' + m + '</span>' : '') +
        '</button>';
      }).join('');
      return '<div class="nb-cat" style="--c:' + cat.color + '">' +
        '<div class="nb-cat-head"><h5>' + esc(cat.icon + ' ' + cat.name + ' · ' + cat.es) + '</h5><span>' + catUnlocked + '/' + rules.length + '</span></div>' +
        '<div class="nb-cards">' + btns + '</div>' +
      '</div>';
    }).join('');

    panel.innerHTML =
      '<div class="nb-head">' +
        '<div class="nb-title-wrap">' +
          '<h2>Reporter’s Notebook</h2>' +
          '<span class="nb-count">' + unlockedCount + ' / ' + allKeys.length + ' señales</span>' +
        '</div>' +
        '<div class="nb-actions">' +
          '<button class="btn small ghost" id="nbHome">⌂ Main menu</button>' +
          '<button class="btn small ghost" id="nbClose">✕ Close</button>' +
        '</div>' +
      '</div>' +
      '<div class="nb-body">' +
        '<div class="nb-list">' + catsHtml + '</div>' +
        '<div class="nb-detail" id="nbDetail"><div class="empty">Selecciona cualquier señal desbloqueada para consultar su guía y ejemplo.</div></div>' +
      '</div>';

    openModal('notebook');
    $('nbClose').onclick = () => { S.play('click'); closeModal('notebook'); };
    $('nbHome').onclick = goMainMenu;

    const showDetail = rk => {
      const rule = R.RULES[rk];
      if (!rule) return;
      const cat = R.CATS[rule.cat];
      panel.querySelectorAll('.nb-card').forEach(b => b.classList.toggle('sel', b.dataset.rk === rk));
      const detail = $('nbDetail');
      detail.style.setProperty('--c', cat.color);
      detail.innerHTML = renderRuleGuide(rk, { context: 'notebook', mastery: state.mastered[rk] || 0 });
    };

    panel.querySelectorAll('.nb-card:not(.locked)').forEach(btn => {
      btn.onclick = () => { S.play('click'); showDetail(btn.dataset.rk); };
    });

    const initial = focusRule && (state.seenRules.includes(focusRule) || R.RULES[focusRule])
      ? focusRule
      : state.seenRules[0];
    if (initial) showDetail(initial);
  }

  // ---------- Menú de pausa ----------
  function openPauseMenu() {
    S.play('click');
    $('menuPanel').innerHTML =
      '<div class="menu-head">' +
        '<div class="eyebrow">The Northglass Files</div>' +
        '<h2>Investigation Menu</h2>' +
        '<div class="menu-sub">Clases 32 · 33 · 34</div>' +
      '</div>' +
      '<div class="menu-group">' +
        '<button class="btn primary" id="mResume">▸ Resume investigation</button>' +
        '<button class="btn" id="mNotebook">✎ Reporter’s notebook</button>' +
        '<button class="btn" id="mChapters">☰ Case files (switch act)</button>' +
        '<button class="btn" id="mPractice">◎ Practice signals</button>' +
      '</div>' +
      '<div class="menu-group secondary">' +
        '<button class="btn ghost" id="mMusic">' + musicLabel() + '</button>' +
        '<button class="btn ghost" id="mTitle">⌂ Main menu</button>' +
      '</div>';
    openModal('menu');
    $('mResume').onclick = () => { S.play('click'); closeModal('menu'); };
    $('mNotebook').onclick = () => { closeModal('menu'); openNotebook(); };
    $('mChapters').onclick = () => { closeModal('menu'); renderChapters(); };
    $('mPractice').onclick = () => { closeModal('menu'); startPractice(); };
    $('mMusic').onclick = () => { S.play('click'); toggleMusic(); };
    $('mTitle').onclick = goMainMenu;
  }

  // ---------- Eventos ----------
  function bindEvents() {
    document.querySelectorAll('[data-go]').forEach(el => {
      el.onclick = () => {
        S.play('click');
        if (el.dataset.go === 'title') renderTitle();
      };
    });

    $('btnNotebook').onclick = () => openNotebook();
    $('btnHome').onclick = goMainMenu;
    $('btnPrevStep').onclick = () => { S.play('click'); retreatStory(); };
    $('btnSound').onclick = () => {
      if (!S.enabled || !S.musicEnabled) {
        state.sound = true;
        state.music = true;
        S.enabled = true;
        S.musicEnabled = true;
      } else {
        state.sound = false;
        S.enabled = false;
      }
      updateSoundBtn();
      saveState();
      if (S.enabled && S.musicEnabled) ensureAmbient();
    };
    $('btnMenu').onclick = openPauseMenu;
    $('btnScan').onclick = revealSignals;
    $('btnFile').onclick = submitReport;
    $('btnNext').onclick = () => { S.play('click'); advanceStory(); };
    $('answer').addEventListener('input', () => onAnswerInput(false));

    $('narr').onclick = handleNarrAdvance;
    $('btnNarrPrev').onclick = e => {
      e.stopPropagation();
      if (!canRetreat()) return;
      S.play('click');
      retreatStory();
    };
    $('btnNarrNext').onclick = e => {
      e.stopPropagation();
      handleNarrAdvance();
    };
    $('btnEs').onclick = e => {
      e.stopPropagation();
      S.play('click');
      state.esOn = !state.esOn;
      $('nEs').classList.toggle('on', state.esOn);
      $('btnEs').classList.toggle('on', state.esOn);
      saveState();
    };

    // Cerrar modales haciendo clic fuera de su panel (solo notebook y menu)
    $('notebook').onclick = e => { if (e.target === $('notebook')) closeModal('notebook'); };
    $('menu').onclick = e => { if (e.target === $('menu')) closeModal('menu'); };

    const unlockAudio = () => {
      if (S.enabled && S.musicEnabled) ensureAmbient();
    };
    document.addEventListener('pointerdown', unlockAudio, { once: true });
    document.addEventListener('keydown', unlockAudio, { once: true });

    document.addEventListener('keydown', e => {
      if ($('actcard').classList.contains('on')) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); run.actDismiss && run.actDismiss(); }
        else if (e.key === 'Escape') { e.preventDefault(); goMainMenu(); }
        return;
      }
      if ($('discover').classList.contains('on')) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); $('btnDiscOk') && $('btnDiscOk').click(); }
        return;
      }
      if ($('notebook').classList.contains('on')) {
        if (e.key === 'Escape') closeModal('notebook');
        return;
      }
      if ($('menu').classList.contains('on')) {
        if (e.key === 'Escape') closeModal('menu');
        return;
      }
      if ($('deduce').classList.contains('on')) {
        if (e.key === 'ArrowLeft' && canRetreat()) { e.preventDefault(); S.play('click'); retreatStory(); }
        return;
      }
      if ($('summary').classList.contains('on')) return;

      if ($('stage').classList.contains('on')) {
        if ($('result').classList.contains('on')) {
          if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); $('btnNext').click(); }
          else if (e.key === 'ArrowLeft' && canRetreat()) { e.preventDefault(); S.play('click'); retreatStory(); }
          return;
        }
        if ($('stage').classList.contains('narrating')) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); handleNarrAdvance(); }
          else if (e.key === 'ArrowLeft' && canRetreat()) { e.preventDefault(); S.play('click'); retreatStory(); }
          return;
        }
        if (e.key === 'ArrowLeft' && (document.activeElement !== $('answer') || $('answer').value === '') && canRetreat()) {
          e.preventDefault();
          S.play('click');
          retreatStory();
          return;
        }
        if (e.key === 'Enter' && document.activeElement === $('answer')) {
          e.preventDefault();
          submitReport();
          return;
        }
        if (e.key === 'Escape') {
          openPauseMenu();
          return;
        }
        if ((e.key === 'n' || e.key === 'N') && document.activeElement !== $('answer')) {
          e.preventDefault();
          openNotebook();
        }
      }
    });
  }

  // ---------- Arranque ----------
  function boot() {
    loadLocal();
    startDust();
    bindEvents();
    renderTitle();
    syncServerProgress();
  }

  boot();
})();

/* Робот Винтик — интерфейс игры. */
(function () {
  'use strict';

  const C = window.VintikCore;
  const ALL = (window.TASKS || []).slice().sort(function (a, b) {
    return a.level - b.level ||
      (a.gen ? 1 : 0) - (b.gen ? 1 : 0) ||
      String(a.id).localeCompare(String(b.id), 'ru');
  });

  const LEVELS = [
    { n: 1, name: 'Дорожка', diff: 'easy', diffName: 'легко', about: 'ровно N команд', rule: 'Ровно N команд — ни одной лишней' },
    { n: 2, name: 'Дворик', diff: 'easy', diffName: 'легко', about: 'лимит поворотов и лужи', rule: 'Не больше 2 поворотов' },
    { n: 3, name: 'Улицы', diff: 'mid', diffName: 'средне', about: 'детали и возврат на базу', rule: 'Вернись на базу после деталей' },
    { n: 4, name: 'Лабиринт', diff: 'mid', diffName: 'средне', about: 'лампы-чекпоинты', rule: 'Зажги все лампы' },
    { n: 5, name: 'Мастерская', diff: 'hard', diffName: 'сложно', about: 'ремонт одной карточки', rule: 'Замени ровно одну карточку' }
  ];

  const MOD_NAMES = { conveyor: 'конвейер', slide: 'скольжение', energy: 'энергия', twoBases: 'две базы', noRevisit: 'без повторов' };


  const KEYS = {
    completed: 'vintik.completed.v2',
    log: 'vintik.log.v2',
    settings: 'vintik.settings.v2'
  };

  const $ = function (sel) { return document.querySelector(sel); };
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ---------------- Иконки ---------------- */
  const ICON = {
    arrow: function (angle) {
      return '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">' +
        '<g transform="rotate(' + angle + ' 50 50)"><path d="M50 18v64"/><path d="M28 42l22-24 22 24"/></g></svg>';
    },
    turnLeft: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M68 84V58a20 20 0 0 0-20-20H30"/><path d="M44 22L26 38l18 16"/></svg>',
    turnRight: '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M32 84V58a20 20 0 0 1 20-20h18"/><path d="M56 22l18 16-18 16"/></svg>',
    gear: function (color) {
      let teeth = '';
      for (let i = 0; i < 8; i++) {
        teeth += '<rect x="45" y="6" width="10" height="18" rx="4" transform="rotate(' + (i * 45) + ' 50 50)"/>';
      }
      return '<svg viewBox="0 0 100 100"><g fill="' + (color || '#e8a33d') + '">' + teeth +
        '<circle cx="50" cy="50" r="31"/></g><circle cx="50" cy="50" r="14" fill="#fff8e8"/><circle cx="50" cy="50" r="7" fill="' + (color || '#e8a33d') + '" opacity=".45"/></svg>';
    },
    garage: '<svg viewBox="0 0 100 100"><path d="M16 52L50 24l34 28v30a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#2f9e8f"/>' +
      '<path d="M16 52L50 24l34 28" fill="none" stroke="#1f6f64" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="38" y="58" width="24" height="28" rx="3" fill="#1c6157"/><rect x="43" y="64" width="14" height="4" rx="2" fill="#8fd8cc" opacity=".7"/>' +
      '<rect x="43" y="72" width="14" height="4" rx="2" fill="#8fd8cc" opacity=".5"/></svg>',
    puddle: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="56" rx="36" ry="24" fill="#8fd0ea"/>' +
      '<ellipse cx="50" cy="54" rx="36" ry="24" fill="#a8dcf1"/>' +
      '<ellipse cx="38" cy="47" rx="12" ry="5" fill="#dcf3fb" opacity=".85"/><ellipse cx="62" cy="63" rx="7" ry="3" fill="#6fbcd9" opacity=".6"/></svg>',
    crate: '<svg viewBox="0 0 100 100"><rect x="16" y="18" width="68" height="64" rx="9" fill="#cd9152"/>' +
      '<rect x="16" y="18" width="68" height="64" rx="9" fill="none" stroke="#a86f36" stroke-width="5"/>' +
      '<path d="M22 26h56M22 74h56" stroke="#b57c40" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M30 18v64M70 18v64" stroke="#b57c40" stroke-width="4" opacity=".5"/>' +
      '<rect x="44" y="42" width="12" height="16" rx="2" fill="#8d5a28"/></svg>',
    robot: '<svg viewBox="0 0 100 100">' +
      '<defs><linearGradient id="rgRobo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dbe4f3"/></linearGradient></defs>' +
      '<ellipse cx="50" cy="92" rx="25" ry="5" fill="#3b2a16" opacity=".18"/>' +
      '<rect x="18" y="48" width="10" height="20" rx="5" fill="#c2cde0"/><rect x="72" y="48" width="10" height="20" rx="5" fill="#c2cde0"/>' +
      '<rect x="26" y="34" width="48" height="44" rx="15" fill="url(#rgRobo)" stroke="#a9b8d0" stroke-width="2.5"/>' +
      '<rect x="33" y="44" width="34" height="21" rx="8" fill="#26374f"/>' +
      '<circle cx="42" cy="54.5" r="4.6" fill="#8ef0ff"/><circle cx="58" cy="54.5" r="4.6" fill="#8ef0ff"/>' +
      '<circle cx="43.5" cy="53" r="1.6" fill="#fff"/><circle cx="59.5" cy="53" r="1.6" fill="#fff"/>' +
      '<rect x="44" y="24" width="12" height="11" rx="4" fill="#c2cde0"/>' +
      '<circle cx="50" cy="19" r="5.4" fill="#f08a2c"/><circle cx="48.4" cy="17.4" r="1.7" fill="#ffe0b8"/>' +
      '<rect x="38" y="70" width="24" height="7" rx="3.5" fill="#f08a2c" opacity=".9"/>' +
      '<rect x="29" y="79" width="15" height="9" rx="4.5" fill="#8f9bb0"/><rect x="56" y="79" width="15" height="9" rx="4.5" fill="#8f9bb0"/>' +
      '</svg>'
  };

  ICON.lamp = '<svg viewBox="0 0 100 100"><path d="M50 12a22 22 0 0 0-13 40c4 3 5 8 5 12h16c0-4 1-9 5-12A22 22 0 0 0 50 12z" fill="#f7d774" stroke="#c9a43a" stroke-width="4"/><rect x="40" y="65" width="20" height="11" rx="3" fill="#b8b2a4"/><rect x="43" y="78" width="14" height="6" rx="3" fill="#8d8578"/></svg>';

  const CARDS = {
    U: { label: 'вверх', icon: ICON.arrow(0), kind: 'move' },
    R: { label: 'вправо', icon: ICON.arrow(90), kind: 'move' },
    D: { label: 'вниз', icon: ICON.arrow(180), kind: 'move' },
    L: { label: 'влево', icon: ICON.arrow(270), kind: 'move' },
    F: { label: 'шаг', icon: ICON.arrow(0), kind: 'move' },
    TL: { label: 'налево', icon: ICON.turnLeft, kind: 'turn' },
    TR: { label: 'направо', icon: ICON.turnRight, kind: 'turn' }
  };

  const ORDER = {
    abs: ['U', 'R', 'D', 'L'],
    rel: ['F', 'TL', 'TR']
  };

  const ROT = { N: 0, E: 90, S: 180, W: 270 };

  /* ---------------- Состояние ---------------- */
  const S = {
    idx: 0,
    task: null,
    program: [],
    running: false,
    hintLevel: 0,
    debug: null,
    attempt: null,
    completed: {},
    log: [],
    settings: { voice: true, askDebug: true, child: '', mods: null },
    mods: { conveyor: false, slide: false, energy: false, twoBases: false, noRevisit: false },
    selected: null,
    editsLeft: 0,
    stepMode: false,
    stepActive: false,
    stepFailed: false,
    slots: 0,
    energy: 0,
    compatible: true
  };
  let G = { cell: 80, gap: 8, pad: 16 };

  /* ---------------- Хранение ---------------- */
  function loadStore() {
    try {
      S.completed = JSON.parse(localStorage.getItem(KEYS.completed) || '{}') || {};
      S.log = JSON.parse(localStorage.getItem(KEYS.log) || '[]') || [];
      const st = JSON.parse(localStorage.getItem(KEYS.settings) || 'null');
      if (st) {
        S.settings = Object.assign(S.settings, st);
        if (st.mods) S.mods = Object.assign(S.mods, st.mods);
        if (st.stepMode) S.stepMode = true;
      }
    } catch (e) { /* пусто */ }
  }
  function saveCompleted() { try { localStorage.setItem(KEYS.completed, JSON.stringify(S.completed)); } catch (e) {} }
  function saveLog() { try { localStorage.setItem(KEYS.log, JSON.stringify(S.log.slice(-800))); } catch (e) {} }
  function saveSettings() { try { localStorage.setItem(KEYS.settings, JSON.stringify(S.settings)); } catch (e) {} }

  /* ---------------- Речь ---------------- */
  let speechTimer = null;
  function say(text, silent) {
    const sp = $('#speech');
    sp.textContent = text;
    sp.classList.add('visible');
    clearTimeout(speechTimer);
    speechTimer = setTimeout(function () { sp.classList.remove('visible'); }, 6500);
    placeSpeech();
    if (!silent) speak(text);
  }
  function speak(text) {
    if (!S.settings.voice || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[—«»]/g, ' '));
      u.lang = 'ru-RU'; u.rate = 0.96; u.pitch = 1.08;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function placeSpeech() {
    if (!S.task) return;
    const board = $('#board'), area = $('#boardArea'), sp = $('#speech');
    if (!board || !area) return;
    const br = board.getBoundingClientRect(), ar = area.getBoundingClientRect();
    const st = S.robotState || C.startState(S.task);
    const cx = br.left - ar.left + G.pad + st.x * (G.cell + G.gap) + G.cell / 2;
    const cy = br.top - ar.top + G.pad + st.y * (G.cell + G.gap) + G.cell / 2;
    let top = cy - G.cell * 0.62;
    let below = false;
    if (top < 46) { top = cy + G.cell * 0.55; below = true; }
    sp.classList.toggle('below', below);
    sp.style.left = Math.max(10, Math.min(ar.width - 150, cx)) + 'px';
    sp.style.top = top + 'px';
    sp.style.transform = below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)';
  }

  function status(text, kind) {
    const el = $('#status');
    el.textContent = text;
    el.className = 'status' + (kind ? ' ' + kind : '');
  }

  /* ---------------- Отрисовка ---------------- */
  function render() {
    const t = S.task;
    if (!t) return;

    const lvl = LEVELS[t.level - 1];
    $('#badgeLevel').textContent = 'Уровень ' + t.level + ' · ' + lvl.name;
    $('#lvlLabel').textContent = 'Уровень ' + t.level + ' · ' + lvl.name;
    $('#taskCounter').textContent = (S.idx + 1) + ' / ' + ALL.length;
    $('#taskTitle').textContent = t.title;
    $('#taskGoal').textContent = t.goalText;

    const modeBtn = $('#btnMode');
    if (modeBtn) {
      modeBtn.textContent = S.stepMode ? 'Режим: по шагам' : 'Режим: сразу';
      modeBtn.classList.toggle('active', !!S.stepMode);
    }
    buildRulebar();
    buildBoard();
    buildStrip();
    buildPalette();
    layout();
    updateLaunchState();
    updateCounters();

    S.robotState = C.startState(t);
    positionRobot(false);
    placeSpeech();
  }

  function buildBoard() {
    const t = S.task;
    const grid = $('#grid');
    grid.innerHTML = '';
    grid.style.gridTemplateColumns = 'repeat(' + t.cols + ', ' + G.cell + 'px)';

    for (let y = 0; y < t.rows; y++) {
      for (let x = 0; x < t.cols; x++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.x = x; cell.dataset.y = y;

        if (x === t.goal.x && y === t.goal.y) {
          cell.classList.add('goal');
          cell.innerHTML = ICON.garage;
        }
        if ((t.puddles || []).some(function (p) { return p.x === x && p.y === y; })) {
          cell.innerHTML = ICON.puddle;
        } else if ((t.walls || []).some(function (w) { return w.x === x && w.y === y; })) {
          cell.innerHTML = ICON.crate;
        }
        if (x === t.goal.x && y === t.goal.y) cell.innerHTML = ICON.garage;

        if ((t.returnToBase || S.mods.twoBases) && x === t.start.x && y === t.start.y) {
          cell.classList.add('baseCell');
          const b = document.createElement('span');
          b.className = 'baseLabel';
          b.textContent = 'БАЗА';
          cell.appendChild(b);
        }
        if (S.mods.conveyor && (t.arrows || []).some(function (a) { return a.x === x && a.y === y; })) {
          const a = t.arrows.find(function (q) { return q.x === x && q.y === y; });
          const conv = document.createElement('div');
          conv.className = 'convArrow';
          conv.innerHTML = ICON.arrow({ N: 0, E: 90, S: 180, W: 270 }[a.dir] || 0);
          cell.appendChild(conv);
        }
        const badge = document.createElement('div');
        badge.className = 'fx';
        cell.appendChild(badge);
        grid.appendChild(cell);
      }
    }

    (t.items || []).forEach(function (it, i) {
      const cell = grid.querySelector('.cell[data-x="' + it.x + '"][data-y="' + it.y + '"]');
      if (!cell) return;
      cell.classList.add(it.kind === 'lamp' ? 'lampCell' : 'item');
      const g = document.createElement('div');
      g.className = it.kind === 'lamp' ? 'lampBadge' : 'gearBadge';
      g.dataset.item = i;
      g.innerHTML = it.kind === 'lamp'
        ? ICON.lamp
        : ICON.gear('#e8a33d') + (it.order ? '<span class="onum">' + it.order + '</span>' : '');
      cell.appendChild(g);
    });

    const wrap = document.createElement('div');
    wrap.className = 'robotWrap';
    wrap.id = 'robotWrap';
    wrap.innerHTML = '<div class="dirWrap"><div class="dirArrow"></div></div><div class="robot">' + ICON.robot + '</div>';
    grid.appendChild(wrap);
    applyItemState();
  }

  function applyItemState() {
    const taken = S.taken || {};
    const items = (S.task && S.task.items) || [];
    document.querySelectorAll('.gearBadge, .lampBadge').forEach(function (b) {
      const idx = Number(b.dataset.item);
      const it = items[idx];
      if (it && it.kind === 'lamp') {
        b.classList.toggle('lit', !!taken[idx]);
        return;
      }
      const locked = it && it.order != null && items.some(function (o, j) {
        return o.order != null && o.order < it.order && !taken[j];
      });
      b.classList.toggle('taken', !!taken[idx]);
      b.classList.toggle('locked', !!locked);
    });
  }

  function buildStrip() {
    const t = S.task;
    const strip = $('#strip');
    strip.innerHTML = '';
    for (let i = 0; i < S.slots; i++) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.dataset.i = i;
      const cmd = S.program[i];
      if (cmd) {
        const card = CARDS[cmd];
        slot.classList.add('filled', card.kind);
        slot.innerHTML = card.icon;
        slot.title = t.maxEdits ? 'Заменить' : 'Убрать';
      } else {
        slot.textContent = i + 1;
      }
      if (S.selected === i) slot.classList.add('selected');
      if (t.maxEdits && S.editsLeft <= 0 && S.selected === null) slot.classList.add('lockedSlot');
      strip.appendChild(slot);
    }
    updateCounters();
  }

  function buildPalette() {
    const t = S.task;
    const pal = $('#palette');
    pal.innerHTML = '';
    ORDER[t.mode].forEach(function (cmd) {
      const btn = document.createElement('button');
      btn.className = 'palBtn';
      btn.dataset.cmd = cmd;
      btn.innerHTML = CARDS[cmd].icon + '<span>' + CARDS[cmd].label + '</span>';
      btn.addEventListener('click', function () { addCard(cmd); });
      pal.appendChild(btn);
    });
  }

  function buildPicker() {
    return '';
  }

  function computeLimits() {
    const t = S.task;
    const any = Object.keys(S.mods).some(function (k) { return S.mods[k]; });
    const sol = any ? C.solveTask(t, S.mods) : null;
    let slots = t.slots;
    if (any) {
      if (!sol) {
        S.compatible = false;
        slots = Math.max(t.slots, 6);
      } else {
        S.compatible = true;
        if (t.exact) slots = Math.max(sol.length, 2);
        else slots = Math.max(t.slots, Math.min(14, sol.length + 1));
      }
    } else {
      S.compatible = true;
    }
    S.slots = slots;
    S.energy = Math.max(t.energy || 0, sol ? sol.length : 0, 1);
  }

  function buildRulebar() {
    const t = S.task;
    const parts = ['<span class="rulerule">' + LEVELS[t.level - 1].rule + '</span>'];
    if (t.maxTurns) parts.push('<span class="rcounter" id="cntTurns">Повороты: 0 / ' + t.maxTurns + '</span>');
    if ((t.items || []).some(function (i) { return i.kind === 'lamp'; })) {
      parts.push('<span class="rcounter" id="cntLamps">Лампы: 0 / ' + (t.items || []).length + '</span>');
    }
    if (S.mods.energy) parts.push('<span class="rcounter" id="cntEnergy">Команды: 0 / ' + S.energy + '</span>');
    if (t.maxEdits) parts.push('<span class="rcounter" id="cntEdits">Правки: 0 / ' + t.maxEdits + '</span>');
    const active = Object.keys(S.mods).filter(function (k) { return S.mods[k]; });
    if (active.length) parts.push('<span class="rmods">' + active.map(function (k) { return MOD_NAMES[k]; }).join(' · ') + '</span>');
    $('#rulebar').innerHTML = parts.join('');
  }

  function updateCounters() {
    const t = S.task;
    if (!t) return;
    const res = C.simulate(t, S.program, null, null, S.mods);
    const set = function (id, text, bad) {
      const e = document.getElementById(id);
      if (!e) return;
      e.textContent = text;
      e.classList.toggle('bad', !!bad);
    };
    if (t.maxTurns) set('cntTurns', 'Повороты: ' + (res.turns || 0) + ' / ' + t.maxTurns, (res.turns || 0) > t.maxTurns);
    let lit = 0, total = 0;
    (t.items || []).forEach(function (it, i) { if (it.kind === 'lamp') { total++; if (S.taken[i]) lit++; } });
    if (total) set('cntLamps', 'Лампы: ' + lit + ' / ' + total, lit < total);
    if (S.mods.energy) set('cntEnergy', 'Команды: ' + S.program.length + ' / ' + S.energy, S.program.length > S.energy);
    if (t.maxEdits) set('cntEdits', 'Правки: ' + (t.maxEdits - S.editsLeft) + ' / ' + t.maxEdits);
  }

  /* ---------------- Геометрия ---------------- */
  function layout() {
    const t = S.task;
    if (!t) return;
    const area = $('#boardArea');
    const board = $('#board');
    const grid = $('#grid');
    const ar = area.getBoundingClientRect();
    const pad = 16, gap = 8;
    const availW = Math.max(240, ar.width - 16);
    const availH = Math.max(160, ar.height - 8);
    let cell = Math.min(
      (availW - pad * 2 - gap * (t.cols - 1)) / t.cols,
      (availH - pad * 2 - gap * (t.rows - 1)) / t.rows
    );
    cell = Math.max(44, Math.min(138, Math.floor(cell)));
    G = { cell: cell, gap: gap, pad: pad };

    const w = t.cols * cell + gap * (t.cols - 1);
    const h = t.rows * cell + gap * (t.rows - 1);
    board.style.width = (w + pad * 2) + 'px';
    board.style.height = (h + pad * 2) + 'px';
    grid.style.gridTemplateColumns = 'repeat(' + t.cols + ', ' + cell + 'px)';
    grid.style.gridTemplateRows = 'repeat(' + t.rows + ', ' + cell + 'px)';
    grid.style.gap = gap + 'px';

    const wrap = $('#robotWrap');
    if (wrap) {
      wrap.style.width = Math.round(cell * 0.76) + 'px';
      wrap.style.height = Math.round(cell * 0.76) + 'px';
    }
    positionRobot(false);
    placeSpeech();
  }

  function positionRobot(animate, cls) {
    const t = S.task;
    const wrap = $('#robotWrap');
    if (!t || !wrap) return;
    const st = S.robotState || C.startState(t);
    wrap.style.left = (st.x * (G.cell + G.gap) + G.cell / 2) + 'px';
    wrap.style.top = (st.y * (G.cell + G.gap) + G.cell / 2) + 'px';
    wrap.style.setProperty('--rot', ROT[st.dir] + 'deg');
    wrap.classList.remove('hop', 'turn', 'pick', 'shake');
    if (cls) {
      void wrap.offsetWidth;
      wrap.classList.add(cls);
    }
  }

  function highlightSlot(i) {
    document.querySelectorAll('.slot').forEach(function (s) {
      s.classList.toggle('current', Number(s.dataset.i) === i);
    });
  }

  /* ---------------- Игровой поток ---------------- */
  function startAttempt() {
    S.attempt = {
      id: 'a' + Date.now(),
      taskId: S.task.id,
      level: S.task.level,
      mode: S.task.mode,
      title: S.task.title,
      t0: Date.now(),
      firstCardAt: null,
      cards: 0,
      launches: 0,
      fails: 0,
      hints: 0,
      hintMax: 0,
      debugCorrect: 0,
      success: false,
      ms: 0
    };
  }

  function finishAttempt(success) {
    if (!S.attempt) return;
    const a = S.attempt;
    if (!a.cards && !a.launches && !a.hints) { S.attempt = null; return; }
    a.success = !!success;
    a.ms = Date.now() - a.t0;
    S.log.push(a);
    saveLog();
    S.attempt = null;
  }

  function jumpTo(n) {
    if (!isFinite(n)) return;
    loadTask(Math.max(0, Math.min(ALL.length - 1, Math.round(n) - 1)));
  }

  function syncHash() {
    try { history.replaceState(null, '', '#t' + (S.idx + 1)); } catch (e) {}
  }

  function hashIndex() {
    const m = (location.hash || '').match(/^#t?(\d+)$/i);
    if (m) { const n = Number(m[1]); if (n >= 1 && n <= ALL.length) return n - 1; }
    const q = new URLSearchParams(location.search).get('task');
    if (q) { const n = Number(q); if (n >= 1 && n <= ALL.length) return n - 1; }
    return null;
  }

  function loadTask(idx) {
    if (S.running) return;
    closeModal();
    if (S.attempt) finishAttempt(false);
    S.idx = Math.max(0, Math.min(ALL.length - 1, idx));
    S.task = ALL[S.idx];
    window.__task = S.task;
    syncHash();
    S.program = [];
    S.hintLevel = 0;
    S.debug = null;
    S.selected = null;
    S.editsLeft = S.task.maxEdits || 0;
    S.taken = {};
    S.robotState = C.startState(S.task);
    if (S.task.broken && S.task.broken.length) S.program = S.task.broken.slice();
    computeLimits();
    S.stepActive = S.stepMode && !S.task.exact && !S.task.maxEdits;
    startAttempt();
    render();
    status('Выложи программу и нажми «Запуск»');
    if (S.task.broken && S.task.broken.length) {
      say('Мне выдали программу, но она сломана. Найди ошибку и почини её.', true);
      status('Найди ошибку в программе и нажми «Запуск»');
    } else {
      say(S.task.level <= 2 ? 'Я готов! Выложи команды и запусти меня.' : 'Я жду программу. Сначала повороты, потом шаги.', true);
    }
    if (!S.compatible) {
      status('Это правило несовместимо с заданием — выключите усложнение.', 'warn');
    } else if (S.stepActive) {
      status('Пошаговый режим: выложи первую карточку.');
    }
    setTimeout(layout, 30);
  }

  function addCard(cmd) {
    if (S.running) return;
    const t = S.task;
    if (S.stepActive && S.stepFailed) { say('Сначала отмени последний шаг.'); return; }
    if (t.maxEdits && S.selected != null) {
      S.program[S.selected] = cmd;
      S.editsLeft--;
      S.selected = null;
      if (S.attempt) { S.attempt.cards++; if (!S.attempt.firstCardAt) S.attempt.firstCardAt = Date.now(); }
      resetRobotAfterEdit();
      buildStrip();
      updateLaunchState();
      layout();
      status('Одна замена использована — остальные карточки трогать нельзя.', 'warn');
      return;
    }
    if (S.program.length >= S.slots) {
      say(t.maxEdits ? 'Сначала выбери карточку, которую хочешь заменить.' : 'Лента заполнена. Нажми на карточку, чтобы убрать её.');
      return;
    }
    if (S.debug) { say('Сначала найдём карточку с ошибкой.'); return; }
    S.program.push(cmd);
    if (S.stepActive) {
      if (S.attempt) { S.attempt.cards++; if (!S.attempt.firstCardAt) S.attempt.firstCardAt = Date.now(); }
      buildStrip();
      updateLaunchState();
      updateCounters();
      layout();
      stepForward();
      return;
    }
    if (S.attempt && !S.attempt.firstCardAt) S.attempt.firstCardAt = Date.now();
    if (S.attempt) S.attempt.cards++;
    resetRobotAfterEdit();
    buildStrip();
    updateLaunchState();
    layout();
  }

  function removeCard(i) {
    if (S.running) return;
    S.program.splice(i, 1);
    resetRobotAfterEdit();
    buildStrip();
    updateLaunchState();
    layout();
  }

  function resetRobotAfterEdit() {
    S.taken = {};
    applyItemState();
    S.robotState = C.startState(S.task);
    positionRobot(false);
    highlightSlot(-1);
    status('Выложи программу и нажми «Запуск»');
  }

  function updateLaunchState() {
    const btn = $('#btnLaunch');
    if (S.stepActive) {
      btn.disabled = true;
      btn.style.display = 'none';
      return;
    }
    btn.style.display = '';
    btn.disabled = !S.compatible || S.running || S.program.length === 0 ||
      !!(S.task && S.task.exact && S.program.length < S.slots);
  }

  function setBusy(busy) {
    S.running = busy;
    document.querySelectorAll('.palBtn').forEach(function (b) { b.disabled = busy; });
    if (busy) $('#btnLaunch').disabled = true; else updateLaunchState();
    $('#btnHint').disabled = busy;
    $('#btnClear').disabled = busy;
  }

  function applyPrefixState() {
    const t = S.task;
    const res = C.simulate(t, S.program, null, null, S.mods);
    S.taken = {};
    res.collected.forEach(function (i) { S.taken[i] = true; });
    S.robotState = res.end;
    positionRobot(false);
    applyItemState();
    buildStrip();
    updateCounters();
    updateLaunchState();
    highlightSlot(-1);
    if (!S.program.length) {
      S.robotState = C.startState(t);
      positionRobot(false);
    }
  }

  async function stepForward() {
    if (S.running) return;
    S.running = true;
    setBusy(true);
    const t = S.task;
    if (S.attempt) S.attempt.launches++;
    const res = C.simulate(t, S.program, null, null, S.mods);
    const step = res.steps[res.steps.length - 1];

    if (step) {
      highlightSlot(step.idx);
      if (step.ev === 'turn') {
        S.robotState = step.state;
        positionRobot(true, 'turn');
        await sleep(240);
      } else if (step.ev === 'bump') {
        const cell = document.querySelector('.cell[data-x="' + res.end.x + '"][data-y="' + res.end.y + '"]');
        if (cell) { cell.classList.add('bump'); setTimeout(function () { cell.classList.remove('bump'); }, 500); }
        const wrap = $('#robotWrap');
        if (wrap) { void wrap.offsetWidth; wrap.classList.add('shake'); }
        await sleep(600);
      } else if (step.ev === 'repeat' || step.ev === 'overheat') {
        const wrap = $('#robotWrap');
        if (wrap) { void wrap.offsetWidth; wrap.classList.add('shake'); }
        await sleep(500);
      } else {
        S.robotState = step.state;
        positionRobot(true, (step.ev === 'pick' || step.ev === 'lamp') ? 'pick' : 'hop');
        await sleep(260);
      }
    }

    S.taken = {};
    res.collected.forEach(function (i) { S.taken[i] = true; });
    applyItemState();
    highlightSlot(-1);
    S.running = false;
    setBusy(false);
    updateCounters();

    if (!res.ok) {
      S.stepFailed = true;
      if (S.attempt) S.attempt.fails++;
      if (res.reason === 'overheat') {
        status('Перегрев: больше ' + t.maxTurns + ' поворотов нельзя. Убери лишний поворот.', 'warn');
        say('Ой, я перегрелся! Убери последний поворот и поезжай иначе.');
      } else if (res.reason === 'repeat') {
        status('Нельзя проезжать по одной клетке дважды.', 'warn');
        say('Я здесь уже проезжал. Отмени шаг и выбери другой путь.');
      } else if (res.reason === 'energy') {
        status('Энергия закончилась: не больше ' + t.energy + ' команд.', 'warn');
        say('Батарейка села. Слишком много команд.');
      } else {
        status('Винтик врезался. Отмени последний шаг.', 'warn');
        say('Ой! Я врезался. Убери эту карточку и попробуй другую.');
      }
      return;
    }

    S.stepFailed = false;
    if (res.win) { onWin(); return; }
    if ((t.returnToBase || S.mods.twoBases) && !res.baseDone && res.allItems) {
      status('Детали собраны. Теперь вернись на базу, потом в гараж.', 'warn');
      say('Детали у меня. Теперь на базу!');
      return;
    }
    status('Дальше: выложи следующую карточку.');
    say('Еду дальше. Что следующее?', true);
  }

  async function launch() {
    if (S.running || !S.program.length) return;
    if (S.task.exact && S.program.length < S.slots) {
      say('Нужно ровно ' + S.slots + ' команд — заполни все окошки, ни одной лишней.');
      status('Ровно ' + S.slots + ' команд', 'warn');
      return;
    }
    if (S.debug) {
      S.debug = null;
      document.querySelectorAll('.slot').forEach(function (s) { s.classList.remove('ask'); });
    }
    setBusy(true);
    if (S.attempt) S.attempt.launches++;
    S.taken = {};
    applyItemState();
    S.robotState = C.startState(S.task);
    positionRobot(false);
    await sleep(60);

    const t = S.task;
    const res = C.simulate(t, S.program, null, null, S.mods);
    let state = C.startState(t);
    let lockedSaid = false;

    for (let k = 0; k < res.steps.length; k++) {
      const step = res.steps[k];
      highlightSlot(step.idx);
      if (step.ev === 'turn') {
        state = step.state;
        S.robotState = state;
        positionRobot(true, 'turn');
        await sleep(230);
      } else if (step.ev === 'bump') {
        const cell = document.querySelector('.cell[data-x="' + state.x + '"][data-y="' + state.y + '"]');
        if (cell) {
          cell.classList.add('bump');
          setTimeout(function () { cell.classList.remove('bump'); }, 520);
        }
        const wrap = $('#robotWrap');
        if (wrap) { void wrap.offsetWidth; wrap.classList.add('shake'); }
        await sleep(620);
        break;
      } else if (step.ev === 'locked') {
        state = step.state;
        S.robotState = state;
        positionRobot(true, 'hop');
        const itIdx = (t.items || []).findIndex(function (it) { return it.x === state.x && it.y === state.y; });
        const badge = document.querySelector('.gearBadge[data-item="' + itIdx + '"]');
        if (badge) {
          badge.animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }],
            { duration: 380, easing: 'ease-out' }
          );
        }
        if (!lockedSaid) {
          const nm = itIdx >= 0 && t.items[itIdx].order ? t.items[itIdx].order : 2;
          say('Эта деталь ещё закрыта. Сначала возьми деталь №' + (nm - 1) + '.');
          status('Деталь №' + nm + ' закрыта, пока не взята деталь №' + (nm - 1) + '.', 'warn');
          lockedSaid = true;
        }
        await sleep(300);
      } else {
        state = step.state;
        S.robotState = state;
        positionRobot(true, step.ev === 'pick' ? 'pick' : 'hop');
        if (step.ev === 'pick') {
          const idx = (t.items || []).findIndex(function (it) { return it.x === state.x && it.y === state.y; });
          if (idx >= 0) { S.taken[idx] = true; applyItemState(); }
          await sleep(180);
        }
        await sleep(240);
      }
    }

    highlightSlot(-1);
    setBusy(false);

    if (!res.ok) {
      if (S.attempt) S.attempt.fails++;
      if (res.reason === 'overheat') {
        status('Перегрев: больше ' + t.maxTurns + ' поворотов нельзя.', 'warn');
        say('Ой, я перегрелся! Поворотов больше ' + t.maxTurns + ' делать нельзя.');
      } else if (res.reason === 'repeat') {
        status('Нельзя проезжать по одной клетке дважды.', 'warn');
        say('Я уже здесь проезжал. Нужен маршрут без повторных клеток.');
      } else if (res.reason === 'energy') {
        status('Энергия закончилась: не больше ' + t.energy + ' команд.', 'warn');
        say('У меня села батарейка. В программе слишком много команд.');
      } else {
        onFail(res.failIndex);
      }
    } else if (res.win) {
      onWin();
    } else if ((t.returnToBase || S.mods.twoBases) && !res.baseDone) {
      if (S.attempt) S.attempt.fails++;
      status('Сначала вернись на базу, потом в гараж.', 'warn');
      say('Детали собраны, но я не вернулся на базу. Без этого нельзя.');
    } else if (lockedSaid) {
      if (S.attempt) S.attempt.fails++;
      const missing = (t.items || []).filter(function (it) { return !S.taken[(t.items || []).indexOf(it)]; });
      const nextOrder = missing.length && missing[0].order ? missing[0].order : 1;
      status('Детали собираются по порядку: сначала №' + nextOrder + '.', 'warn');
      say('Я не смог взять деталь: она ещё закрыта. Сначала возьми деталь №' + nextOrder + '.');
    } else {
      if (S.attempt) S.attempt.fails++;
      status('Винтик закончил программу, но не в гараже. Проверь маршрут.', 'warn');
      if (!res.allItems) {
        say('Я не собрал все лампы. Пока горят не все, гараж не откроется.');
      } else {
        say('Я доехал, но не в гараж. Давай посмотрим программу?');
      }
    }
  }

  function onFail(failIndex) {
    const t = S.task;
    if (t.maxEdits) {
      status('Винтик врезался. Найди неверную карточку и замени её.', 'warn');
      say('Я врезался. Здесь можно заменить только одну карточку — найди её.');
      return;
    }
    status('Винтик во что-то врезался. Где ошибка?', 'warn');
    if (!S.settings.askDebug) {
      say('Ой! Я врезался. Попробуй поправить программу.');
      return;
    }
    S.debug = { index: failIndex, tries: 0, solved: false };
    say('Ой! Я врезался. Какая карточка отправила меня не туда? Нажми на неё.', true);
    document.querySelectorAll('.slot').forEach(function (s, i) {
      if (i <= failIndex) s.classList.add('ask');
    });
  }

  function onSlotClick(i) {
    if (S.running) return;
    if (S.debug) { debugTap(i); return; }
    const t = S.task;
    if (S.stepActive) {
      if (i < S.program.length) {
        S.program = S.program.slice(0, i);
        applyPrefixState();
        S.stepFailed = false;
        status('Шаг отменён. Выложи другую карточку.');
      }
      return;
    }
    if (t.maxEdits) {
      if (S.editsLeft <= 0) { say('Больше нельзя: разрешена только одна замена.'); return; }
      S.selected = (S.selected === i) ? null : i;
      buildStrip();
      return;
    }
    if (S.program[i]) removeCard(i);
  }

  function debugTap(i) {
    const d = S.debug;
    if (!d) return;
    const isTurnBefore = i === d.index - 1 && (S.program[i] === 'TL' || S.program[i] === 'TR');
    const ok = i === d.index || isTurnBefore;
    if (ok) {
      d.solved = true;
      S.debug = null;
      if (S.attempt) S.attempt.debugCorrect++;
      removeCard(i);
      document.querySelectorAll('.slot').forEach(function (s) { s.classList.remove('ask'); });
      say('Вот она! Я убрал эту карточку. Поставь правильную и запусти меня снова.');
      status('Карточка убрана. Дополни программу и нажми «Запуск»');
    } else {
      d.tries++;
      const slot = document.querySelector('.slot[data-i="' + i + '"]');
      if (slot) { slot.classList.add('wrong'); setTimeout(function () { slot.classList.remove('wrong'); }, 450); }
      if (d.tries >= 2) {
        const right = document.querySelector('.slot[data-i="' + d.index + '"]');
        if (right) right.classList.add('ask');
        say('Посмотри на карточку, после которой я врезался.');
        status('Подсказка: ошибка в карточке №' + (d.index + 1), 'warn');
      } else {
        say('Не эта. Посмотри ещё раз, куда я поехал.');
      }
    }
  }

  function onWin() {
    const t = S.task;
    S.completed[t.id] = true;
    saveCompleted();
    finishAttempt(true);
    status('Готово! Винтик доехал до гаража.', 'good');
    say('Ура! Я на месте! Ты собрал программу сам.');
    confetti();
    const next = S.idx + 1 < ALL.length ? S.idx + 1 : -1;
    openModal(
      '<div class="winCard">' +
      '<div class="big">🏁</div>' +
      '<h2>Винтик доехал!</h2>' +
      '<p>' + (next >= 0 ? 'Следующее задание уже ждёт.' : 'Это было последнее задание в игре.') + '</p>' +
      '<div class="winBtns">' +
      '<button class="btn" data-act="again">Ещё раз</button>' +
      (next >= 0 ? '<button class="btn primary" data-act="next">Дальше</button>' : '') +
      '</div></div>'
    );
  }

  function nextTaskIndex() {
    for (let i = S.idx + 1; i < ALL.length; i++) if (!S.completed[ALL[i].id]) return i;
    for (let i = 0; i <= S.idx; i++) if (!S.completed[ALL[i].id]) return i;
    return -1;
  }

  function confetti() {
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#f08a2c', '#2f9e8f', '#4d7fd0', '#e8c33d', '#df5a4d', '#8fbf5a'];
    for (let i = 0; i < 42; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
      p.style.animationDelay = (Math.random() * 0.35) + 's';
      p.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3600);
  }

  /* ---------------- Подсказки ---------------- */
  function hint() {
    if (S.running || !S.task) return;
    S.hintLevel = Math.min(6, S.hintLevel + 1);
    if (S.attempt) { S.attempt.hints++; S.attempt.hintMax = Math.max(S.attempt.hintMax, S.hintLevel); }

    if (S.hintLevel === 1) {
      say(S.task.hint);
      status('Подсказка 1: подумай, куда ехать сначала');
      return;
    }
    if (S.hintLevel === 2) {
      const goal = document.querySelector('.cell[data-x="' + S.task.goal.x + '"][data-y="' + S.task.goal.y + '"]');
      if (goal) goal.animate(
        [{ boxShadow: '0 0 0 0 rgba(240,138,44,.7)' }, { boxShadow: '0 0 0 12px rgba(240,138,44,0)' }],
        { duration: 900, iterations: 3 }
      );
      say('Вот гараж — сюда нужно приехать.');
      status('Подсказка 2: посмотри на гараж');
      return;
    }
    if (S.hintLevel === 3) {
      openModal(
        '<div class="modalHead"><div><h2>Как собрать программу</h2><p class="sub">Три шага, которые делают все программисты</p></div>' +
        '<button class="closeBtn" data-act="close">×</button></div>' +
        '<div class="memo">' +
        '<div class="memoItem"><b>1. План</b><span>посмотри на поле и придумай путь</span></div>' +
        '<div class="memoArrow">→</div>' +
        '<div class="memoItem"><b>2. Запуск</b><span>выложи карточки и нажми кнопку</span></div>' +
        '<div class="memoArrow">→</div>' +
        '<div class="memoItem"><b>3. Проверка</b><span>доехал? если нет — найди ошибку</span></div>' +
        '</div>'
      );
      status('Подсказка 3: план → запуск → проверка');
      return;
    }

    const nh = C.nextHintCard(S.task, S.program, S.mods);
    if (nh.kind === 'done') { say('Программа уже правильная. Нажимай «Запуск»!'); return; }
    if (nh.kind === 'error') {
      const s = document.querySelector('.slot[data-i="' + nh.index + '"]');
      if (s) s.classList.add('ask');
      say('В программе уже есть ошибка. Посмотри на карточку №' + (nh.index + 1) + '.');
      return;
    }
    if (nh.kind === 'card') {
      if (S.hintLevel === 4) {
        const btn = document.querySelector('.palBtn[data-cmd="' + nh.card + '"]');
        if (btn) { btn.classList.add('hot'); setTimeout(function () { btn.classList.remove('hot'); }, 3200); }
        say('Следующая команда — «' + CARDS[nh.card].label + '».');
        status('Подсказка 4: нужная команда подсвечена');
      } else if (S.hintLevel === 5) {
        addCard(nh.card);
        say('Я поставил одну карточку. Продолжай сам.');
        status('Подсказка 5: первая карточка поставлена');
      } else {
        const sol = C.solveTask(S.task, S.mods);
        if (sol && sol.length <= S.task.slots) {
          S.program = sol.slice();
          buildStrip(); layout(); updateLaunchState();
          say('Вот один из вариантов программы. Нажми «Запуск» и проверь.');
          status('Подсказка 6: показана готовая программа');
        }
      }
      return;
    }
    say('Попробуй начать с поворота: посмотри, куда смотрит Винтик.');
  }

  /* ---------------- Модальные окна ---------------- */
  const overlay = document.getElementById('overlay');
  const modal = document.getElementById('modal');

  function openModal(html) {
    modal.innerHTML = html;
    overlay.classList.add('open');
  }
  function closeModal() {
    overlay.classList.remove('open');
  }
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
  modal.addEventListener('click', function (e) {
    const act = e.target.closest('[data-act]');
    if (!act) return;
    const a = act.dataset.act;
    if (a === 'close') closeModal();
    if (a === 'again') { closeModal(); S.taken = {}; S.program = []; S.hintLevel = 0; startAttempt(); render(); }
    if (a === 'next') { closeModal(); loadTask(S.idx + 1 < ALL.length ? S.idx + 1 : 0); }
    if (a === 'start') { closeModal(); const i = ALL.findIndex(function (t) { return !S.completed[t.id]; }); loadTask(i < 0 ? 0 : i); }
    if (a === 'random') { closeModal(); loadTask(Math.floor(Math.random() * ALL.length)); }
    if (a === 'pick-task') { closeModal(); loadTask(Number(act.dataset.idx)); }
    if (a === 'tab') { renderPicker(Number(act.dataset.level)); }
  });

  function renderPicker(level) {
    const lvl = level || S.task.level;
    const list = ALL.filter(function (t) { return t.level === lvl; });
    const done = list.filter(function (t) { return S.completed[t.id]; }).length;
    let tabs = '';
    LEVELS.forEach(function (L) {
      const cnt = ALL.filter(function (t) { return t.level === L.n; }).length;
      tabs += '<button class="tab ' + (L.n === lvl ? 'active' : '') + '" data-act="tab" data-level="' + L.n + '">' +
        L.name + '<span class="cnt">' + cnt + '</span></button>';
    });
    let grid = '';
    list.forEach(function (t) {
      const idx = ALL.indexOf(t);
      grid += '<button class="taskBtn ' + (S.completed[t.id] ? 'done ' : '') + (t.id === S.task.id ? 'current' : '') +
        '" data-act="pick-task" data-idx="' + idx + '" title="№ ' + (idx + 1) + ' · ' + t.title + '">' + (idx + 1) + '</button>';
    });
    openModal(
      '<div class="modalHead"><div><h2>Все задания</h2>' +
      '<p class="sub">' + ALL.length + ' заданий · «' + LEVELS[lvl - 1].name + '»: ' + LEVELS[lvl - 1].about + ' · пройдено ' + done + ' из ' + list.length + '</p></div>' +
      '<button class="closeBtn" data-act="close">×</button></div>' +
      '<div class="jumpRow">' +
      '<span class="jumpLabel">Перейти к заданию №</span>' +
      '<input id="jumpInput" type="number" min="1" max="' + ALL.length + '" inputmode="numeric" placeholder="73">' +
      '<button class="btn primary" id="jumpGo">Открыть</button>' +
      '<span class="jumpHint">с любого номера: 73, 150…</span>' +
      '</div>' +
      '<div class="tabs">' + tabs + '</div>' +
      '<div class="diffRow">' +
      '<span><i class="dot easy"></i>легко</span><span><i class="dot mid"></i>средне</span><span><i class="dot hard"></i>сложно</span>' +
      '<span style="margin-left:auto">✓ — задание пройдено</span></div>' +
      '<div class="taskGrid">' + grid + '</div>' +
      '<div class="modalActions">' +
      '<button class="btn primary" data-act="start">Продолжить с первого непройденного</button>' +
      '<button class="btn" data-act="random">Случайное задание</button>' +
      '</div>'
    );
    const inp = $('#jumpInput');
    const go = function () {
      const n = Number(inp.value);
      if (!n) { inp.focus(); return; }
      closeModal();
      jumpTo(n);
    };
    $('#jumpGo').addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  }

  function renderSpecialist() {
    const total = S.log.length;
    const ok = S.log.filter(function (a) { return a.success; }).length;
    const withFirst = S.log.filter(function (a) { return a.firstCardAt; });
    const avgPlan = withFirst.length
      ? Math.round(withFirst.reduce(function (s, a) { return s + (a.firstCardAt - a.t0); }, 0) / withFirst.length / 100) / 10
      : 0;
    const avgHints = total ? Math.round(S.log.reduce(function (s, a) { return s + a.hintMax; }, 0) / total * 10) / 10 : 0;
    const rows = S.log.slice(-14).reverse().map(function (a) {
      const d = new Date(a.t0);
      const plan = a.firstCardAt ? ((a.firstCardAt - a.t0) / 1000).toFixed(1) + ' с' : '—';
      return '<tr><td>' + d.toLocaleDateString('ru-RU') + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + '</td>' +
        '<td>Ур. ' + a.level + '</td><td>' + a.title + '</td>' +
        '<td class="num">' + plan + '</td><td class="num">' + a.launches + '</td>' +
        '<td class="num">' + a.hintMax + '</td>' +
        '<td>' + (a.success ? '✅' : '—') + '</td></tr>';
    }).join('');

    openModal(
      '<div class="modalHead"><div><h2>Для специалиста</h2>' +
      '<p class="sub">Настройки занятия и протокол наблюдений</p></div>' +
      '<button class="closeBtn" data-act="close">×</button></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + ok + '/' + total + '</b><span>успешных попыток</span></div>' +
      '<div class="stat"><b>' + avgPlan + ' с</b><span>среднее время до 1-й карточки</span></div>' +
      '<div class="stat"><b>' + avgHints + '</b><span>средний уровень подсказки</span></div>' +
      '<div class="stat"><b>' + Object.keys(S.completed).length + '</b><span>заданий пройдено</span></div>' +
      '</div>' +
      '<div class="field"><div><div class="fieldLabel">Голос робота</div><div class="fieldHint">озвучивание реплик и подсказок</div></div>' +
      '<label class="switch"><input type="checkbox" id="setVoice" ' + (S.settings.voice ? 'checked' : '') + '><span></span></label></div>' +
      '<div class="field"><div><div class="fieldLabel">Спрашивать «какая карточка подвела»</div><div class="fieldHint">этап отладки после столкновения</div></div>' +
      '<label class="switch"><input type="checkbox" id="setDebug" ' + (S.settings.askDebug ? 'checked' : '') + '><span></span></label></div>' +
      '<div class="field"><div><div class="fieldLabel">Имя или код ребёнка</div><div class="fieldHint">попадёт в выгрузку протокола</div></div>' +
      '<input type="text" id="setChild" value="' + (S.settings.child || '').replace(/"/g, '&quot;') + '" placeholder="например, М-7"></div>' +
      '<div class="modsBox">' +
      '<div class="fieldLabel" style="margin-bottom:4px">Усложнения</div>' +
      '<div class="fieldHint" style="margin-bottom:8px">Можно включать и выключать в любой момент — задание начнётся заново.</div>' +
      [['conveyor', 'Конвейер', 'стрелки на полу везут робота'], ['slide', 'Скольжение', 'робот едет до препятствия'],
       ['energy', 'Энергия', 'бюджет команд на задание'], ['twoBases', 'Две базы', 'сначала на базу, потом в гараж'],
       ['noRevisit', 'Без повторов', 'нельзя проезжать клетку дважды']].map(function (m) {
        return '<label class="modRow"><input type="checkbox" data-mod="' + m[0] + '"' + (S.mods[m[0]] ? ' checked' : '') + '>' +
          '<span><b>' + m[1] + '</b> — ' + m[2] + '</span></label>';
      }).join('') +
      '<button class="btn" id="modsReset" style="margin-top:8px;font-size:11.5px;padding:7px 10px">Сбросить все усложнения</button>' +
      '</div>' +
      '<h3 style="margin:16px 0 6px;font-size:14px">Последние попытки</h3>' +
      (total ? '<div style="overflow:auto"><table class="log"><thead><tr><th>Когда</th><th>Ур.</th><th>Задание</th><th>До 1-й карточки</th><th>Запуски</th><th>Подсказка</th><th>Итог</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<p class="sub">Пока нет записей. Сыграйте одно задание — протокол появится здесь.</p>') +
      '<div class="modalActions">' +
      '<button class="btn" id="btnCsv">Скачать CSV</button>' +
      '<button class="btn" id="btnJson">Скачать JSON</button>' +
      '<button class="btn danger" id="btnReset">Сбросить прогресс</button>' +
      '</div>'
    );

    $('#setVoice').addEventListener('change', function (e) { S.settings.voice = e.target.checked; saveSettings(); });
    $('#setDebug').addEventListener('change', function (e) { S.settings.askDebug = e.target.checked; saveSettings(); });
    $('#setChild').addEventListener('change', function (e) { S.settings.child = e.target.value.trim(); saveSettings(); });
    const mr = document.getElementById('modsReset');
    if (mr) mr.addEventListener('click', function () {
      Object.keys(S.mods).forEach(function (k) { S.mods[k] = false; });
      S.settings.mods = S.mods;
      saveSettings();
      applyMods();
      renderSpecialist();
    });
    document.querySelectorAll('[data-mod]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        S.mods[cb.dataset.mod] = cb.checked;
        S.settings.mods = S.mods;
        saveSettings();
        applyMods();
      });
    });
    $('#btnCsv').addEventListener('click', exportCsv);
    $('#btnJson').addEventListener('click', exportJson);
    $('#btnReset').addEventListener('click', function () {
      if (!confirm('Сбросить прогресс и журнал? Это действие нельзя отменить.')) return;
      S.completed = {}; S.log = []; saveCompleted(); saveLog(); closeModal(); loadTask(0);
    });
  }

  function applyMods() {
    if (S.running) return;
    window.__mods = S.mods;
    S.program = S.task.broken ? S.task.broken.slice() : [];
    S.taken = {};
    S.selected = null;
    S.debug = null;
    S.hintLevel = 0;
    S.editsLeft = S.task.maxEdits || 0;
    computeLimits();
    startAttempt();
    render();
    const sol = C.solveTask(S.task, S.mods);
    if (!sol) {
      status('Это правило несовместимо с заданием — выключите его или выберите другое.', 'warn');
      say('С этим усложнением я не вижу пути. Попробуй другое правило.');
    } else {
      status('Правила обновлены. Выложи программу и нажми «Запуск».');
    }
  }

  function exportCsv() {
    const head = ['дата', 'время', 'ребёнок', 'задание', 'уровень', 'режим', 'до первой карточки, с', 'запусков', 'ошибок', 'подсказок', 'макс. подсказка', 'сам нашёл ошибку', 'успех', 'длительность, с'];
    const rows = S.log.map(function (a) {
      const d = new Date(a.t0);
      return [
        d.toLocaleDateString('ru-RU'), d.toLocaleTimeString('ru-RU'),
        S.settings.child || '', a.title, a.level, a.mode === 'rel' ? 'повороты' : 'стрелки',
        a.firstCardAt ? ((a.firstCardAt - a.t0) / 1000).toFixed(1) : '',
        a.launches, a.fails, a.hints, a.hintMax, a.debugCorrect ? 'да' : 'нет',
        a.success ? 'да' : 'нет', (a.ms / 1000).toFixed(1)
      ].join(';');
    });
    download('vintik-protocol.csv', '\uFEFF' + head.join(';') + '\n' + rows.join('\n'), 'text/csv;charset=utf-8');
  }

  function exportJson() {
    download('vintik-protocol.json', JSON.stringify({ child: S.settings.child, exportedAt: new Date().toISOString(), attempts: S.log }, null, 2), 'application/json');
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type: type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------------- События ---------------- */
  $('#btnLaunch').addEventListener('click', launch);
  $('#btnClear').addEventListener('click', function () {
    if (S.running) return;
    S.program = []; S.debug = null; resetRobotAfterEdit(); buildStrip(); updateLaunchState(); layout();
  });
  $('#btnMode').addEventListener('click', function () {
    if (S.running) return;
    S.stepMode = !S.stepMode;
    S.settings.stepMode = S.stepMode;
    saveSettings();
    S.program = [];
    S.taken = {};
    S.selected = null;
    S.debug = null;
    S.stepFailed = false;
    S.stepActive = S.stepMode && !S.task.exact && !S.task.maxEdits;
    S.robotState = C.startState(S.task);
    startAttempt();
    render();
    if (!S.stepMode) status('Режим программы: сначала все карточки, потом запуск.');
    else if (S.stepActive) status('Пошаговый режим: каждая карточка сразу выполняется.');
    else status('В этом задании программа собирается целиком — пошаговый режим недоступен.', 'warn');
  });
  $('#btnHint').addEventListener('click', hint);
  $('#btnPrev').addEventListener('click', function () { loadTask((S.idx - 1 + ALL.length) % ALL.length); });
  $('#btnNextTask').addEventListener('click', function () { loadTask((S.idx + 1) % ALL.length); });
  $('#btnLevels').addEventListener('click', function () { renderPicker(S.task.level); });
  $('#btnPick').addEventListener('click', function () { renderPicker(S.task.level); });
  $('#btnMenu').addEventListener('click', renderSpecialist);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); return; }
    if (overlay.classList.contains('open')) return;
    if (S.running) return;
    if (e.key === 'PageDown') { loadTask((S.idx + 1) % ALL.length); return; }
    if (e.key === 'PageUp') { loadTask((S.idx - 1 + ALL.length) % ALL.length); return; }
    const map = { '1': 0, '2': 1, '3': 2, '4': 3 };
    if (map[e.key] !== undefined) {
      const cmd = ORDER[S.task.mode][map[e.key]];
      if (cmd) addCard(cmd);
    }
    if (e.key === 'Backspace') { e.preventDefault(); if (S.program.length) removeCard(S.program.length - 1); }
    if (e.key === 'Enter') launch();
  });

  window.addEventListener('resize', function () { layout(); });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe($('#boardArea'));

  /* ---------------- Старт ---------------- */
  loadStore();
  window.__mods = S.mods;
  $('#logo').innerHTML = ICON.robot;

  const strip = $('#strip');
  strip.addEventListener('click', function (e) {
    const slot = e.target.closest('.slot');
    if (!slot) return;
    onSlotClick(Number(slot.dataset.i));
  });

  if (!ALL.length) {
    document.body.innerHTML = '<p style="padding:40px;font:16px system-ui">Нет заданий: проверьте, что рядом лежат файлы generated.js и curated.js.</p>';
    return;
  }

  const fromUrl = hashIndex();
  const firstUnfinished = ALL.findIndex(function (t) { return !S.completed[t.id]; });
  loadTask(fromUrl !== null ? fromUrl : (firstUnfinished < 0 ? 0 : firstUnfinished));

  window.addEventListener('hashchange', function () {
    const i = hashIndex();
    if (i !== null && i !== S.idx) loadTask(i);
  });
})();

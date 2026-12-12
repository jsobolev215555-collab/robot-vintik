/* Робот Винтик — игровая логика (без DOM).
   Мир: сетка cols x rows, x вправо, y вниз.
   Команды: abs — U/R/D/L; rel — F (шаг), TL/TR (поворот).
   Условия задания: maxTurns, energy, returnToBase (база = старт), lamps.
   Усложнения (mods): conveyor, slide, energy, twoBases, noRevisit. */
(function (global) {
  'use strict';

  const DIRS = {
    N: { dx: 0, dy: -1, left: 'W', right: 'E' },
    E: { dx: 1, dy: 0, left: 'N', right: 'S' },
    S: { dx: 0, dy: 1, left: 'E', right: 'W' },
    W: { dx: -1, dy: 0, left: 'S', right: 'N' }
  };
  const ABS = {
    U: { dx: 0, dy: -1, dir: 'N' },
    R: { dx: 1, dy: 0, dir: 'E' },
    D: { dx: 0, dy: 1, dir: 'S' },
    L: { dx: -1, dy: 0, dir: 'W' }
  };

  function isInside(task, x, y) {
    return x >= 0 && y >= 0 && x < task.cols && y < task.rows;
  }
  function isBlocked(task, x, y) {
    if (!isInside(task, x, y)) return true;
    if ((task.walls || []).some(w => w.x === x && w.y === y)) return true;
    if ((task.puddles || []).some(p => p.x === x && p.y === y)) return true;
    return false;
  }
  function itemAt(task, x, y) {
    return (task.items || []).findIndex(it => it.x === x && it.y === y);
  }
  function arrowAt(task, x, y) {
    return (task.arrows || []).find(a => a.x === x && a.y === y) || null;
  }
  function canPick(task, idx, collected) {
    const it = (task.items || [])[idx];
    if (!it || it.order == null) return true;
    return !(task.items || []).some((o, j) => o.order != null && o.order < it.order && !collected.has(j));
  }

  function startState(task) {
    return { x: task.start.x, y: task.start.y, dir: task.start.dir || 'N' };
  }

  /* Один шаг: команда -> новое состояние. Возвращает {st, ev, cells}. */
  function step(task, st, cmd, mods) {
    mods = mods || {};
    let state = { x: st.x, y: st.y, dir: st.dir };
    const cells = [];

    if (cmd === 'TL' || cmd === 'TR') {
      state.dir = DIRS[st.dir][cmd === 'TL' ? 'left' : 'right'];
      return { st: state, ev: 'turn', cells: [], turn: true };
    }

    const move = cmd === 'F' ? DIRS[st.dir] : ABS[cmd];
    if (!move) throw new Error('Неизвестная команда: ' + cmd);
    const turn = cmd !== 'F' && move.dir !== st.dir;

    if (mods.slide) {
      let x = st.x, y = st.y;
      while (!isBlocked(task, x + move.dx, y + move.dy)) {
        x += move.dx; y += move.dy; cells.push({ x, y });
      }
      if (!cells.length) return { st: { ...state, dir: move.dir || st.dir }, ev: 'bump', cells: [], turn: turn };
      state = { x, y, dir: cmd === 'F' ? st.dir : move.dir };
    } else {
      const nx = st.x + move.dx, ny = st.y + move.dy;
      if (isBlocked(task, nx, ny)) return { st: { ...state, dir: cmd === 'F' ? st.dir : move.dir }, ev: 'bump', cells: [], turn: turn };
      state = { x: nx, y: ny, dir: cmd === 'F' ? st.dir : move.dir };
      cells.push({ x: nx, y: ny });
    }

    /* конвейер: въехали на стрелку — едем по ней, пока не упрёмся */
    if (mods.conveyor) {
      let guard = 0;
      for (;;) {
        const arr = arrowAt(task, state.x, state.y);
        if (!arr || guard++ > 30) break;
        const d = DIRS[arr.dir];
        if (isBlocked(task, state.x + d.dx, state.y + d.dy)) break;
        state = { x: state.x + d.dx, y: state.y + d.dy, dir: arr.dir };
        cells.push({ x: state.x, y: state.y });
      }
    }

    return { st: state, ev: 'move', cells, turn };
  }

  function simulate(task, program, from, collectedInit, mods) {
    mods = mods || {};
    let st = from ? { x: from.x, y: from.y, dir: from.dir } : startState(task);
    const collected = new Set(collectedInit ? Array.from(collectedInit) : []);
    const visited = new Set([st.x + ',' + st.y]);
    const steps = [];
    let turns = 0;
    let baseDone = false;
    const needBase = !!(mods.twoBases || task.returnToBase);
    const budget = mods.energy ? (task.energy || (task.slots + 1)) : 999;

    if (needBase && st.x === task.start.x && st.y === task.start.y && collected.size >= (task.items || []).length && (task.items || []).length > 0) {
      baseDone = true;
    }

    for (let i = 0; i < program.length; i++) {
      if (i >= budget) return { steps, ok: false, failIndex: i, reason: 'energy', end: st, collected, visited };

      const res = step(task, st, program[i], mods);
      if (res.turn) {
        turns++;
        if (task.maxTurns && turns > task.maxTurns) {
          steps.push({ idx: i, cmd: program[i], ev: 'overheat', state: { ...res.st } });
          return { steps, ok: false, failIndex: i, reason: 'overheat', end: res.st, collected, visited, turns };
        }
      }
      if (res.ev === 'bump') {
        steps.push({ idx: i, cmd: program[i], ev: 'bump', state: { ...res.st } });
        return { steps, ok: false, failIndex: i, reason: 'bump', end: st, collected, visited, turns };
      }
      if (res.turn) {
        st = res.st;
        steps.push({ idx: i, cmd: program[i], ev: 'turn', state: { ...st } });
        continue;
      }

      /* проезд по клеткам: проверяем повторный проезд и собираем детали */
      let ev = 'move';
      for (let k = 0; k < res.cells.length; k++) {
        const c = res.cells[k];
        const key = c.x + ',' + c.y;
        if (mods.noRevisit && visited.has(key)) {
          st = res.st;
          steps.push({ idx: i, cmd: program[i], ev: 'repeat', state: { ...st } });
          return { steps, ok: false, failIndex: i, reason: 'repeat', end: st, collected, visited, turns };
        }
        visited.add(key);
        const it = itemAt(task, c.x, c.y);
        if (it >= 0 && !collected.has(it) && canPick(task, it, collected)) {
          collected.add(it);
          ev = (task.items[it].kind === 'lamp') ? 'lamp' : 'pick';
        }
      }
      st = res.st;

      if (needBase && !baseDone && st.x === task.start.x && st.y === task.start.y && collected.size >= (task.items || []).length) {
        baseDone = true;
        ev = 'base';
      }

      steps.push({ idx: i, cmd: program[i], ev, state: { ...st } });
    }

    const atGoal = st.x === task.goal.x && st.y === task.goal.y;
    const allItems = collected.size >= (task.items || []).length;
    return {
      steps, ok: true, failIndex: -1, end: st, collected, visited, turns, baseDone,
      atGoal, allItems, win: atGoal && allItems && (!needBase || baseDone)
    };
  }

  /* BFS с учётом правил движения (slide/conveyor). noRevisit учитывается отдельно. */
  function bfs(task, from, target, mods) {
    mods = mods || {};
    const rel = task.mode === 'rel';
    const key = function (s) {
      const base = rel ? s.x + ',' + s.y + ',' + s.dir : s.x + ',' + s.y;
      return task.maxTurns ? base + ',' + s.turns : base;
    };
    const start = { x: from.x, y: from.y, dir: from.dir || 'N', turns: from.turns || 0 };
    const queue = [start];
    const seen = new Set([key(start)]);
    const prev = new Map();
    let found = null;

    while (queue.length) {
      const cur = queue.shift();
      if (cur.x === target.x && cur.y === target.y) { found = cur; break; }

      const options = [];
      if (rel) {
        options.push(['TL', { x: cur.x, y: cur.y, dir: DIRS[cur.dir].left }, true]);
        options.push(['TR', { x: cur.x, y: cur.y, dir: DIRS[cur.dir].right }, true]);
      }
      const cmds = rel ? ['F'] : ['U', 'R', 'D', 'L'];
      for (const c of cmds) {
        const res = step(task, cur, c, mods);
        if (res.ev === 'bump') continue;
        if (res.ev === 'move') options.push([c, res.st, !!res.turn]);
      }
      for (const [c, nxt, isTurn] of options) {
        const turns = cur.turns + (isTurn ? 1 : 0);
        if (task.maxTurns && turns > task.maxTurns) continue;
        const state = { x: nxt.x, y: nxt.y, dir: nxt.dir, turns };
        const k = key(state);
        if (seen.has(k)) continue;
        seen.add(k);
        prev.set(k, { from: cur, cmd: c });
        queue.push(state);
      }
    }
    if (!found) return null;
    const cmds = [];
    let node = found;
    for (;;) {
      const p = prev.get(key(node));
      if (!p) break;
      cmds.unshift(p.cmd);
      node = p.from;
    }
    return { cmds, end: found };
  }

  function solveRemaining(task, from, collected, mods) {
    const have = collected || new Set();
    const remaining = (task.items || []).map((_, i) => i).filter(i => !have.has(i));
    const hasOrder = remaining.some(i => task.items[i].order != null);
    let orders;
    if (hasOrder) {
      orders = [remaining.slice().sort((a, b) => (task.items[a].order ?? 99) - (task.items[b].order ?? 99))];
    } else if (remaining.length === 2) {
      orders = [[remaining[0], remaining[1]], [remaining[1], remaining[0]]];
    } else {
      orders = [remaining];
    }

    let best = null;
    for (const order of orders) {
      let st = { x: from.x, y: from.y, dir: from.dir };
      let cmds = [];
      let ok = true;
      const targets = order.map(i => task.items[i]);
      if (task.returnToBase || (mods && mods.twoBases)) targets.push({ x: task.start.x, y: task.start.y });
      targets.push(task.goal);
      for (const t of targets) {
        const seg = bfs(task, st, t, mods);
        if (!seg) { ok = false; break; }
        cmds = cmds.concat(seg.cmds);
        st = seg.end;
      }
      if (ok && (!best || cmds.length < best.length)) best = cmds;
    }
    return best;
  }

  function solveTask(task, mods) {
    return solveRemaining(task, startState(task), new Set(), mods);
  }

  /* Подсказка: следующая команда по кратчайшему решению. */
  function nextHintCard(task, program, mods) {
    const prefix = simulate(task, program, null, null, mods);
    if (!prefix.ok) return { kind: 'error', index: prefix.failIndex };
    if (prefix.win) return { kind: 'done' };
    const rest = solveRemaining(task, prefix.end, prefix.collected, mods);
    if (!rest || !rest.length) return { kind: 'none' };
    return { kind: 'card', card: rest[0] };
  }

  function validateTask(task, mods) {
    const sol = solveTask(task, mods);
    return { id: task.id, level: task.level, solvable: !!sol, len: sol ? sol.length : -1, fits: !!sol && sol.length <= task.slots, sol: sol || [] };
  }

  global.VintikCore = {
    DIRS, ABS, isInside, isBlocked, itemAt, arrowAt, canPick, startState,
    step, simulate, bfs, solveRemaining, solveTask, nextHintCard, validateTask
  };
})(typeof window !== 'undefined' ? window : globalThis);

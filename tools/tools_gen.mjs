/* Генератор заданий. node tools_gen.mjs
   Обязательные условия уровней:
     1 — ровно N команд (exact)
     2 — не больше 2 поворотов (maxTurns) + лужи
     3 — две детали и возврат на базу (returnToBase)
     4 — зажечь все лампы (items kind=lamp) и доехать
     5 — сломанная программа, можно заменить ровно одну карточку (maxEdits)
   Дополнительно в задания кладутся: energy (бюджет), arrows (конвейер). */
import fs from 'fs';
import vm from 'vm';

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('game/core.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync('game/curated.js', 'utf8'), ctx);
const C = ctx.window.VintikCore;
const CURATED = ctx.window.CURATED_TASKS;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261211);
const ri = (n) => Math.floor(rnd() * n);
const pick = (a) => a[ri(a.length)];
const DIRS = ['N', 'E', 'S', 'W'];

const TITLES = {
  1: ['Ровно N', 'Точная программа', 'Без лишних', 'Считай команды', 'Ровный рейс', 'Ни шагу лишнего', 'По счёту', 'Точность'],
  2: ['Экономный поворот', 'Два поворота', 'Не больше двух', 'Поворотный лимит', 'Лужи и повороты', 'Береги руль', 'Экономия', 'Тихий ход'],
  3: ['Возвращение', 'Туда и обратно', 'На базу', 'Две детали и домой', 'Круг', 'Обратный путь', 'Рейс туда-обратно', 'Домой'],
  4: ['Все лампы', 'Свет', 'Зажги всё', 'Ламповый маршрут', 'Светлячок', 'Освещение', 'Все точки', 'Гирлянда'],
  5: ['Почини программу', 'Ремонт', 'Одна карточка', 'Найди ошибку', 'Сервис', 'Диагностика', 'Починка', 'Мастерская']
};
const HINTS = {
  1: 'Посчитай клетки и выложи ровно столько команд — ни одной лишней.',
  2: 'Следи за счётчиком поворотов: третий поворот перегреет робота.',
  3: 'После деталей нужно вернуться на базу, а уже потом ехать в гараж.',
  4: 'Лампы — это чекпоинты. Пока горят не все, гараж не откроется.',
  5: 'Одна карточка неверная. Найди её — остальные трогать нельзя.'
};
const GOAL_TEXT = {
  1: 'Ровно N команд: привези шестерёнку в гараж',
  2: 'Не больше 2 поворотов: привези шестерёнку в гараж',
  3: 'Собери две детали, вернись на базу и привези их в гараж',
  4: 'Зажги все лампы и приезжай в гараж',
  5: 'Винтик получил сломанную программу. Замени ровно одну карточку'
};

const CFG = [
  { level: 1, count: 24, cols: [3], rows: [2, 3], mode: 'abs', obst: [0, 0], obstTypes: [], items: 1, ordered: false, lamps: 0, len: [3, 4], slots: 4, exact: true },
  { level: 2, count: 34, cols: [3, 4], rows: [3], mode: 'rel', obst: [1, 2], obstTypes: ['puddle'], items: 1, ordered: false, lamps: 0, len: [4, 6], slots: 6, maxTurns: 2 },
  { level: 3, count: 37, cols: [4], rows: [4], mode: 'rel', obst: [1, 2], obstTypes: ['crate'], items: 2, ordered: false, lamps: 0, len: [7, 9], slots: 10, returnToBase: true },
  { level: 4, count: 34, cols: [5], rows: [5], mode: 'rel', obst: [2, 3], obstTypes: ['mixed'], items: 0, ordered: false, lamps: 3, len: [7, 10], slots: 11 },
  { level: 5, count: 30, cols: [5], rows: [5], mode: 'rel', obst: [2, 3], obstTypes: ['mixed'], items: 1, ordered: false, lamps: 0, len: [6, 9], slots: 10, broken: true, maxEdits: 1 }
];

const seen = new Set();
CURATED.forEach(t => seen.add(layoutKey(t)));

function layoutKey(t) {
  const c = [`${t.cols}x${t.rows}`, t.mode, `s${t.start.x},${t.start.y},${t.start.dir}`, `g${t.goal.x},${t.goal.y}`];
  (t.items || []).forEach(i => c.push(`i${i.x},${i.y},${i.order || 0},${i.kind || ''}`));
  (t.walls || []).forEach(w => c.push(`w${w.x},${w.y}`));
  (t.puddles || []).forEach(p => c.push(`p${p.x},${p.y}`));
  if (t.broken) c.push('b' + t.broken.join(''));
  return c.sort().join('|');
}

function free(task, x, y, opts) {
  opts = opts || {};
  if (x < 0 || y < 0 || x >= task.cols || y >= task.rows) return false;
  if (task.start.x === x && task.start.y === y) return false;
  if (task.goal.x === x && task.goal.y === y) return false;
  if ((task.items || []).some(i => i.x === x && i.y === y)) return false;
  if ((task.walls || []).some(w => w.x === x && w.y === y)) return false;
  if ((task.puddles || []).some(p => p.x === x && p.y === y)) return false;
  if ((task.arrows || []).some(a => a.x === x && a.y === y)) return false;
  return true;
}

function solutionCells(task, sol) {
  const res = C.simulate(task, sol);
  const cells = new Set([task.start.x + ',' + task.start.y]);
  res.steps.forEach(s => cells.add(s.state.x + ',' + s.state.y));
  return cells;
}

function attempt(cfg) {
  const cols = pick(cfg.cols), rows = pick(cfg.rows);
  const task = {
    cols, rows, mode: cfg.mode,
    start: { x: ri(cols), y: ri(rows), dir: pick(DIRS) },
    goal: { x: 0, y: 0 }, items: [], walls: [], puddles: [], arrows: []
  };
  do { task.goal = { x: ri(cols), y: ri(rows) }; }
  while (task.goal.x === task.start.x && task.goal.y === task.start.y);

  for (let i = 0; i < cfg.items; i++) {
    let p, tries = 0;
    do { p = { x: ri(cols), y: ri(rows) }; tries++; }
    while ((!free(task, p.x, p.y) || p.x === task.goal.x) && tries < 80);
    if (!free(task, p.x, p.y) || p.x === task.goal.x) return null;
    task.items.push(p);
  }
  for (let i = 0; i < cfg.lamps; i++) {
    let p, tries = 0;
    do { p = { x: ri(cols), y: ri(rows) }; tries++; }
    while ((!free(task, p.x, p.y)) && tries < 80);
    if (!free(task, p.x, p.y)) return null;
    p.kind = 'lamp';
    task.items.push(p);
  }

  const nObst = cfg.obst[0] + ri(cfg.obst[1] - cfg.obst[0] + 1);
  for (let i = 0; i < nObst; i++) {
    let type = cfg.obstTypes.length === 1 ? cfg.obstTypes[0] : (rnd() < 0.5 ? 'puddle' : 'crate');
    let p, tries = 0;
    do { p = { x: ri(cols), y: ri(rows) }; tries++; } while (!free(task, p.x, p.y) && tries < 80);
    if (!free(task, p.x, p.y)) continue;
    if (type === 'puddle') task.puddles.push(p); else task.walls.push(p);
  }

  if (cfg.maxTurns) task.maxTurns = cfg.maxTurns;
  if (cfg.returnToBase) task.returnToBase = true;
  if (cfg.exact) task.exact = true;
  if (cfg.maxEdits) task.maxEdits = cfg.maxEdits;

  const sol = C.solveTask(task);
  if (!sol) return null;
  if (sol.length < cfg.len[0] || sol.length > cfg.len[1]) return null;

  /* точная программа: лента ровно по длине решения */
  task.slots = cfg.exact ? sol.length : Math.min(cfg.slots, sol.length + 2);
  if (sol.length > task.slots) return null;

  /* бюджет энергии и конвейерные стрелки — на свободных клетках вне решения */
  task.energy = sol.length;
  const used = solutionCells(task, sol);
  const freeCells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (free(task, x, y) && !used.has(x + ',' + y)) freeCells.push({ x, y });
  }
  for (let i = 0; i < 2 && freeCells.length; i++) {
    const c = freeCells.splice(ri(freeCells.length), 1)[0];
    task.arrows.push({ x: c.x, y: c.y, dir: pick(DIRS) });
  }

  if (cfg.broken) {
    const broken = makeBroken(task, sol);
    if (!broken) return null;
    task.broken = broken;
    task.slots = sol.length;
  }
  task.sol = sol;
  return task;
}

function makeBroken(task, sol) {
  for (let k = 0; k < 80; k++) {
    const prog = sol.slice();
    const i = ri(prog.length);
    const opts = ['F', 'TL', 'TR'].filter(c => c !== prog[i]);
    prog[i] = pick(opts);
    const res = C.simulate(task, prog);
    if (!res.ok || !res.win) return prog;
  }
  return null;
}

const out = [];
let n = 0;
for (const cfg of CFG) {
  let made = 0, guard = 0;
  while (made < cfg.count && guard < 400000) {
    guard++;
    const t = attempt(cfg);
    if (!t) continue;
    const key = layoutKey(t);
    if (seen.has(key)) continue;
    seen.add(key);
    n++;
    t.id = 'g' + cfg.level + '-' + String(made + 1).padStart(2, '0');
    t.level = cfg.level;
    t.title = TITLES[cfg.level][made % TITLES[cfg.level].length] + (made >= TITLES[cfg.level].length ? ' ' + (Math.floor(made / 8) + 2) : '');
    t.goalText = GOAL_TEXT[cfg.level];
    t.hint = HINTS[cfg.level];
    t.gen = true;
    delete t.sol;
    out.push(t);
    made++;
  }
  console.log('level', cfg.level, 'made', made, 'of', cfg.count);
}

const byLevel = {};
for (const t of out) (byLevel[t.level] = byLevel[t.level] || []).push(t);
const sorted = [];
for (const lvl of Object.keys(byLevel)) {
  const arr = byLevel[lvl];
  arr.sort((a, b) => a.slots - b.slots || a.id.localeCompare(b.id));
  sorted.push(...arr);
}
fs.writeFileSync('game/generated.js', '/* Сгенерированные задания (проверены решателем). */\nwindow.GENERATED_TASKS = ' + JSON.stringify(sorted, null, 2) + ';\n');
console.log('generated:', sorted.length, 'total:', CURATED.length + sorted.length);

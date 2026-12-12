import fs from 'fs'; import vm from 'vm';
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('game/core.js','utf8'), ctx);
vm.runInContext(fs.readFileSync('game/levels.js','utf8'), ctx);
const C = ctx.window.VintikCore;
let bad = 0;
for (const t of ctx.window.TASKS) {
  const v = C.validateTask(t);
  if (!v.solvable || !v.fits) bad++;
  console.log([v.id, 'L'+v.level, v.mode, 'slots='+v.slots, 'len='+v.len, v.solvable? (v.fits?'OK':'TOO LONG'):'UNSOLVABLE'].join('  '));
}
console.log('---'); console.log('problems:', bad);

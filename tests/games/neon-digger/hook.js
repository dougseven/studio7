/* Test hook for neon-digger.html: inserted just before the game loop by lib/game-page.js.
   It sets window.__K so the tests can read and drive the game. */
window.__camera = camera;
window.__K = {
  get s() { return { phase, level, score, lives, demo, paused, P: P && { x: P.x, y: P.y, face: P.face, dir: P.dir, st: P.st, lock: P.lock }, foes: foes.map(f => ({ kind: f.kind, x: f.x, y: f.y, alive: f.alive, frost: f.frost, ghost: f.ghost, wait: f.wait })), rocks: rocks.map(b => ({ c: b.c, r: b.r, y: b.y, st: b.st, alive: b.alive, kills: b.kills })), cells: cells.map(e => ({ c: e.c, r: e.r, got: e.got })), stats, layout, beam: beamS.t > 0, levelT }; },
  get P() { return P; }, get foes() { return foes; }, get rocks() { return rocks; }, grid, keys, tb, gpad, BOT, cfgOf,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); render(dt); },
  run(n, dt = 1 / 60, every = 30) { for (let i = 0; i < n; i++) { update(dt); if (i % every === 0) render(dt); } render(dt); },
  setupLevel, resetWorld, start, gameOver, loseLife, respawn, fire, setPhase(v) { phase = v; phT = 0; }, setLives(v) { lives = v; }, setScore(v) { score = v; },
  dig(c, r) { grid[r * GW + c] = 1; groundDirty = true; }, fill(c, r) { grid[r * GW + c] = 0; groundDirty = true; },
  place(c, r, face = 1) { Object.assign(P, { x: c, y: r, fc: c, fr: r, tc: c, tr: r, dir: -1, face }); },
  placeFoe(i, c, r) { const f = foes[i]; Object.assign(f, { x: c, y: r, fc: c, fr: r, tc: c, tr: r, dir: -1, wait: 0, ghost: false }); },
  keepFoes(n) { foes.forEach((f, i) => { if (i >= n) { f.alive = false; f.m.visible = false; } }); },
  freezeAll(v) { for (const f of foes) f.wait = v; },
  bot(on) { window.__bot = on; }, distField, open, passable, pal: () => pal
};
window.__K.botWant = () => botWant(); window.__K.cost = cost;
Object.assign(window.__K, {
  clean(L = 1) { fade.t = 9; fade.fn = null; setupLevel(L); phase = 'play'; phT = 0; grid.fill(0); for (let c = 0; c < GW; c++) grid[c] = 1; groundDirty = true; for (const f of foes) f.wait = 1e9; },
  rocksAt(list) { rocks = list.map(([c, r], i) => ({ c, r, y: r, st: 'rest', t: 0, kills: 0, alive: true, m: boulderPool[i] })); boulderPool.forEach((m, i) => m.visible = i < rocks.length); groundDirty = true; },
  cellsAt(list) { cells = list.map(([c, r], i) => ({ c, r, got: false, m: cellPool[i] })); cellPool.forEach((m, i) => m.visible = i < cells.length); },
  digLine(c0, r0, c1, r1) { for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) grid[r * GW + c] = 1; groundDirty = true; },
  press(code, on = true) { keys[code] = on; const i = dirOrder.indexOf(code); if (i >= 0) dirOrder.splice(i, 1); if (on) dirOrder.push(code); },
  park() { foes.forEach((f, i) => { if (i >= 1) { f.alive = false; f.m.visible = false; } }); grid[14 * GW + 12] = 1; groundDirty = true; Object.assign(foes[0], { x: 12, y: 14, fc: 12, fr: 14, tc: 12, tr: 14, dir: -1, wait: 1e9, ghost: false, alive: true }); foes[0].m.visible = true; },
  set crushPending(v) { crushPending = v; }, get cfg() { return cfg; }, setLevelT(v) { levelT = v; }, fade
});
window.__K.beamInfo = () => ({ vis: beam.visible, pos: beam.position.toArray(), sx: beamCore.scale.x, rot: beam.rotation.z, b: beamS });
window.__K.noMsg = () => { msgT = 0; document.querySelector('#msg').classList.remove('on'); };
{ const realUpdate = update; let inStep = false;
  update = dt => { if (window.__hold && !inStep) return; realUpdate(dt); };
  const st = window.__K.step, rn = window.__K.run;
  window.__K.step = (n, dt) => { inStep = true; try { st(n, dt); } finally { inStep = false; } };
  window.__K.run = (n, dt, e) => { inStep = true; try { rn(n, dt, e); } finally { inStep = false; } };
}

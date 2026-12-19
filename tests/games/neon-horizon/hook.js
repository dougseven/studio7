/* Test hook for neon-horizon.html: inserted just before the game loop by lib/game-page.js.
   It sets window.__K so the tests can read and drive the game. */
window.__K = {
  get s() { return { phase, demo, paused, wave, score, lives, fallen, t: +t.toFixed(1), waveT: +waveT.toFixed(1), camX: +camX.toFixed(2), viewHalf: +viewHalf.toFixed(2), layout,
    P: P && { x: +P.x.toFixed(2), y: +P.y.toFixed(2), vx: +P.vx.toFixed(2), vy: +P.vy.toFixed(2), face: P.face, st: P.st, inv: +P.inv.toFixed(1), bombs: P.bombs, carry: !!P.carry },
    foes: foes.length, kinds: foes.reduce((a, f) => (a[f.type] = (a[f.type] || 0) + 1, a), {}), queue: queue.length, cols: cols.length, colSt: cols.map(c => c.st), beams: beams.length, buls: buls.length, mines: mines.length, stats }; },
  P: () => P, foes: () => foes, cols: () => cols, beams: () => beams, buls: () => buls, mines: () => mines, keys, tb, gpad,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); render(dt); },
  run(n, dt = 1 / 60, every = 20) { for (let i = 0; i < n; i++) { update(dt); if (i % every === 0) render(dt); } render(dt); },
  up(dt = 1 / 60) { update(dt); }, rend(dt = 1 / 60) { render(dt); },
  startWave, mkFoe, comp, kill, die, start, wd, wrapx,
  clear() { foes = []; beams = []; buls = []; mines = []; queue = []; },
  addFoe(type, x, y) { const f = mkFoe(type, x, y, 0); f.st = 'live'; f.t = .6; foes.push(f); return f; },
  addBul(x, y, vx, vy) { buls.push({ x, y, vx, vy, t: 0 }); }, addMine(x, y) { mines.push({ x, y, t: 0, ph: 0 }); },
  place(x, y, face = 1) { Object.assign(P, { x, y, vx: 0, vy: 0, st: 'live', inv: 0, face }); camX = wrapx(x + face * viewHalf * .36); },
  setLives(v) { lives = v; }, setPhase(v) { phase = v; }, setScore(v) { score = v; }, setWaveT(v) { waveT = v; }, setQueue(v) { queue = v; }, setSpawnT(v) { spawnT = v; },
  get retro() { return post ? post.retro : null; }
};
window.__poll = pollPad;
window.__deaths = [];
{ const _die = die; die = function () {
  let best = null, bd = 1e9;
  for (const o of [...foes.filter(f => f.st !== 'warp').map(f => ({ k: f.type, x: f.x, y: f.y, vx: f.vx, vy: f.vy })), ...buls.map(b => ({ k: 'bul', x: b.x, y: b.y, vx: b.vx, vy: b.vy })), ...mines.map(m => ({ k: 'mine', x: m.x, y: m.y }))]) { const d = Math.hypot(wd(o.x - P.x), o.y - P.y); if (d < bd) { bd = d; best = o; } }
  window.__deaths.push({ wave, t: +waveT.toFixed(1), by: best && best.k, d: +bd.toFixed(2), P: { y: +P.y.toFixed(1), vx: +P.vx.toFixed(1), face: P.face }, o: best && { dx: +wd(best.x - P.x).toFixed(1), dy: +(best.y - P.y).toFixed(1), vx: +(best.vx || 0).toFixed(1), vy: +(best.vy || 0).toFixed(1) } });
  _die();
}; }
window.__cam = () => camera; window.__vis = (x, y) => { vis(x, y, 0); return [vv.x, vv.y, vv.z]; };

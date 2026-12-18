/* Test hook for neon-riot.html: inserted just before the game loop by lib/game-page.js.
   It sets window.__K so the tests can read and drive the game. */
window.__K = {
  get s() { return { phase, demo, paused, wave, score, lives, t: +t.toFixed(1), waveT: +waveT.toFixed(1), AW, AH,
    P: P && { x: +P.x.toFixed(2), z: +P.z.toFixed(2), st: P.st, inv: +P.inv.toFixed(1), bombs: P.bombs, pw: P.pw, shield: +P.shield.toFixed(1), ax: +P.ax.toFixed(2), az: +P.az.toFixed(2) },
    foes: foes.length, kinds: foes.reduce((a, f) => (a[f.type] = (a[f.type] || 0) + 1, a), {}), crew: crew.length, sparks: sparks.length, shots: shots.length, orbs: orbs.length, pickups: pickups.map(p => p.k), stats }; },
  P: () => P, foes: () => foes, crew: () => crew, sparks: () => sparks, orbs: () => orbs, pickups: () => pickups, keys, tb, gpad, mouse,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); render(dt); },
  run(n, dt = 1 / 60, every = 20) { for (let i = 0; i < n; i++) { update(dt); if (i % every === 0) render(dt); } render(dt); },
  up(dt = 1 / 60) { update(dt); }, rend(dt = 1 / 60) { render(dt); },
  startWave, mkFoe, mkCrew, comp, kill, die, collect,
  clear() { foes = []; crew = []; sparks = []; shots = []; orbs = []; pickups = []; bombFx = null; pickT = 999; },
  addFoe(type, x, z) { const f = mkFoe(type, x, z, 0); f.st = 'live'; f.t = .5; foes.push(f); return f; },
  addCrew(x, z) { const c = mkCrew(x, z); crew.push(c); return c; },
  addSpark(x, z) { sparks.push({ x, z, ph: 0 }); },
  addOrb(x, z, vx, vz) { orbs.push({ x, z, vx, vz, t: 0 }); },
  addPick(k, x, z) { pickups.push({ k, x, z, t: 0 }); },
  place(x, z) { Object.assign(P, { x, z, vx: 0, vz: 0, st: 'live', inv: 0 }); },
  setLives(v) { lives = v; }, setPhase(v) { phase = v; }, setScore(v) { score = v; }, setWave(v) { wave = v; }, setPickT(v) { pickT = v; },
  get retro() { return post ? post.retro : null; }, get cam() { return camera.position.toArray().map(v => +v.toFixed(2)); }
};
window.__cam = () => camera; window.__fence = () => fenceMat.color.getHexString(); window.__poll = pollPad;

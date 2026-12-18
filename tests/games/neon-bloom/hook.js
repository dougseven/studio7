/* Test hook for neon-bloom.html: inserted just before the game loop by lib/game-page.js.
   It sets window.__K so the tests can read and drive the game. */
window.__camera = camera;
window.__K = {
  get s() { return { phase, wave, score, lives, demo, paused, P: { ...P }, segs: segs.filter(s => s.alive).map(s => ({ c: s.c, r: s.r, head: !s.prev, dive: s.dive })), shots: shots.length,
    crystals: hp.reduce((a, v) => a + (v > 0), 0), cor: cor.reduce((a, v) => a + v, 0), hop: hop && { ...hop }, drop: drop && { ...drop }, drift: drift && { ...drift }, stats: { ...stats }, layout, cfg }; },
  keys, drag, gpad, BOT, cfgOf, fade, hp, cor, GW, GH, ZTOP,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); render(dt); },
  run(n, dt = 1 / 60, every = 30) { for (let i = 0; i < n; i++) { update(dt); if (i % every === 0) render(dt); } render(dt); },
  setupWave, resetWorld, start, gameOver, loseLife, fire, setPhase(v) { phase = v; phT = 0; }, setLives(v) { lives = v; }, setScore(v) { score = v; },
  clean(w = 1) { fade.t = 9; fade.fn = null; score = 0; nextExtra = EXTRA_EVERY; setupWave(w, true); hp.fill(0); cor.fill(0); crysDirty = true; P.x = 0; P.z = ZMAX; P.alive = true; ship.visible = true; },
  park() { for (const s of segs) { s.alive = false; if (s.m) s.m.visible = false; } segs = []; spawnChain(1, 20, 0, 1); assignMeshes(); cfg.tick = 1e9; tickT = 0; },
  clearSegs() { for (const s of segs) { s.alive = false; if (s.m) s.m.visible = false; } segs = []; },
  chain(n, c, r, hx, vy = 1) { spawnChain(n, c, r, hx); for (const s of segs) if (s.vy === undefined) s.vy = vy; segs.slice(-n).forEach(s => s.vy = vy); assignMeshes(); },
  crystal(c, r, h = CHP, corr = 0) { hp[r * GW + c] = h; cor[r * GW + c] = corr; crysDirty = true; },
  ship(x, z) { P.x = x; P.z = z; }, get segsRaw() { return segs; }, tick, tickF, segX, segZ, cx, rz, XMIN, XMAX, ZMIN, ZMAX,
  spawnHopper, get hopRaw() { return hop; }, setHop(o) { hop = o; hopper.visible = !!o; }, setDrop(o) { drop = o; dropper.visible = !!o; }, setDrift(o) { drift = o; drifter.visible = !!o; },
  quiet() { hopT = 1e9; dropT = 1e9; driftT = 1e9; hop = drop = drift = null; hopper.visible = dropper.visible = drifter.visible = false; },
  bot(on) { window.__bot = on; }, botWant: () => botWant(),
  noMsg() { msgT = 0; document.querySelector('#msg').classList.remove('on'); }
};
{ const realUpdate = update; let inStep = false;
  update = dt => { if (window.__hold && !inStep) return; realUpdate(dt); };
  const st = window.__K.step, rn = window.__K.run;
  window.__K.step = (n, dt) => { inStep = true; try { st(n, dt); } finally { inStep = false; } };
  window.__K.run = (n, dt, e) => { inStep = true; try { rn(n, dt, e); } finally { inStep = false; } };
}

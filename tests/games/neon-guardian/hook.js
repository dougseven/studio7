/* Test hook for neon-guardian.html: inserted just before the game loop by lib/game-page.js.
   It sets window.__K so the tests can read and drive the game. */
window.__camera = camera;
window.__K = {
  get s() { return { phase, stage, wave, score, shields, demo, paused, inv, s, killed, aim: { ...aim }, ship: { ...ship }, drones: drones.length, bolts: bolts.length, shots: shots.length,
    towers: towers.length, beacons: towers.filter(w => w.hit).length, gates: gates.map(g => g.kind), turrets: turrets.filter(u => u.alive).length, core: core && { alive: core.alive, s: core.s }, stats: { ...stats }, layout, fade: fade.t, cfg }; },
  keys, tb, mouse, gpad, BOT, cfgOf, fade,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); render(dt); },
  run(n, dt = 1 / 60, every = 30) { for (let i = 0; i < n; i++) { update(dt); if (i % every === 0) render(dt); } render(dt); },
  setupStage, resetWorld, start, gameOver, damage, fire, setPhase(v) { phase = v; phT = 0; }, setShields(v) { shields = v; }, setScore(v) { score = v; },
  setS(v) { s = v; track.position.z = s; }, setAim(x, y) { aim.x = x; aim.y = y; }, setShip(x, y) { ship.x = x; ship.y = y; ship.vx = ship.vy = 0; },
  clean(w = 1, st = 0) { fade.t = 9; fade.fn = null; inv = 0; setupStage(w, st); },
  bot(on) { window.__bot = on; }, botWant: () => botWant(), xhPos: () => xhPos(), aimFor: p => aimFor(new THREE.Vector3(...p)),
  get drones() { return drones; }, get bolts() { return bolts; }, get towers() { return towers; }, get gates() { return gates; }, get turrets() { return turrets; }, get core() { return core; },
  spawnDrone, shootBolt: (p, v) => shootBolt(new THREE.Vector3(...p), v), pathX, pathW, setInv(v) { inv = v; }, setKilled(v) { killed = v; },
  noMsg() { msgT = 0; document.querySelector('#msg').classList.remove('on'); }, rays: () => ({ plates: coreObj.userData.plates.map(p => p.rotation.z) })
};
{ const realUpdate = update; let inStep = false;
  update = dt => { if (window.__hold && !inStep) return; realUpdate(dt); };
  const st = window.__K.step, rn = window.__K.run;
  window.__K.step = (n, dt) => { inStep = true; try { st(n, dt); } finally { inStep = false; } };
  window.__K.run = (n, dt, e) => { inStep = true; try { rn(n, dt, e); } finally { inStep = false; } };
}

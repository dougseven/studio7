/* Test hook for neon-tower.html: inserted just before the game loop by lib/game-page.js.
   It sets window.__K so the tests can read and drive the game. */
window.__camera = camera;
window.__K = {
  get s() { return { phase, stage, score, lives, demo, paused, bonus, P: P && { x: P.x, y: P.y, st: P.st, b: P.b && P.b.i, lift: !!(P.b && P.b.lift), face: P.face, pulseCD: P.pulseCD, why: P.why },
    drums: drums.map(d => ({ x: d.x, y: d.y, st: d.st, b: d.b && d.b.i, hop: d.hop })), sparks: sparks.map(s => ({ x: s.x, y: s.y, st: s.st, b: s.b.i })),
    bolts: bolts.map(o => o.got), R: R && { x: R.x, y: R.y, st: R.st }, stats: { ...stats }, layout, cfg, kind: cfg.kind, beacon: beacon && { lit: beacon.lit }, CR: CR && { tilt: CR.tilt, fall: CR.fall } }; },
  keys, tb, gpad, BOT, cfgOf, fade, LAYOUTS,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); render(dt); },
  run(n, dt = 1 / 60, every = 30) { for (let i = 0; i < n; i++) { update(dt); if (i % every === 0) render(dt); } render(dt); },
  setupStage, resetWorld, start, gameOver, loseLife, setPhase(v) { phase = v; phT = 0; }, setLives(v) { lives = v; }, setScore(v) { score = v; },
  go(N) { fade.t = 9; fade.fn = null; setupStage(N); phase = 'play'; phT = 0; },
  quiet() { R.t = 1e9; R.sparkT = 1e9; R.st = 'idle'; for (const d of drums) d.m.visible = false; drums = []; for (const s of sparks) s.m.visible = false; sparks = []; },
  put(bi, x) { const b = beams[bi]; P.b = b; P.x = x; P.y = beamY(b, x); P.st = 'ground'; P.vx = P.vy = 0; P.lad = null; },
  drum(bi, x, dir = -1, hop = false) { const b = beams[bi]; const m = drumPool.find((q, i) => !q.visible && (hop ? i >= 9 : i < 9)); m.visible = true; const d = { x, y: beamY(b, x), vx: 0, vy: 0, st: 'roll', b, lad: null, dir, hop, m, ang: 0, tried: new Set(ladders), over: false, bounces: 0, hopT: 9 }; drums.push(d); return drums.length - 1; },
  spark(bi, x, dir = -1) { const b = beams[bi]; const m = sparkPool.find(q => !q.visible); m.visible = true; sparks.push({ x, y: beamY(b, x), b, dir, st: 'walk', lad: null, m, wob: 0, cool: 1e9 }); },
  get drumsRaw() { return drums; }, get beams() { return beams; }, get ladders() { return ladders; }, get lifts() { return lifts; }, get boltsRaw() { return bolts; },
  get Pr() { return P; }, get Rr() { return R; }, beamY, plan: () => plan(), botWant: () => botWant(), relight,
  bot(on) { window.__bot = on; },
  noMsg() { msgT = 0; document.querySelector('#msg').classList.remove('on'); }
};
{ const realUpdate = update; let inStep = false;
  update = dt => { if (window.__hold && !inStep) return; realUpdate(dt); };
  const st = window.__K.step, rn = window.__K.run;
  window.__K.step = (n, dt) => { inStep = true; try { st(n, dt); } finally { inStep = false; } };
  window.__K.run = (n, dt, e) => { inStep = true; try { rn(n, dt, e); } finally { inStep = false; } };
}

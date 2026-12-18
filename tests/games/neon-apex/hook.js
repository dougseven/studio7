/* Test hook for neon-apex.html: inserted just before the game loop by lib/game-page.js.
   It sets window.__K so the tests can read and drive the game. */
window.__K = {
  get s() { return { phase, stage, demo, paused, circuit, score, clock: +clock.toFixed(1), grid, t: +t.toFixed(1), layout, stats, track: TR && { name: TR.name, L: +TR.L.toFixed(0), ref: +TR.ref.toFixed(1) },
    P: P && { s: +P.s.toFixed(1), prog: +P.prog.toFixed(1), d: +P.d.toFixed(2), v: +P.v.toFixed(1), vd: +P.vd.toFixed(2), gear: P.gear, st: P.st, lap: P.lap, pos: P.pos, ghost: +P.ghost.toFixed(1), off: P.off }, cars: cars.length }; },
  P: () => P, cars: () => cars, keys, tb, gpad, BOT, S,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); render(dt); },
  run(n, dt = 1 / 60, every = 30) { for (let i = 0; i < n; i++) { update(dt); if (i % every === 0) render(dt); } render(dt); },
  up(dt = 1 / 60) { update(dt); }, rend(dt = 1 / 60) { render(dt); },
  start, resetWorld, setupQual, setupRace, nextCircuit, buildScene, botCtl, kAt, vAt, tp, crash, gameOver, timeUp,
  setPhase(v) { phase = v; phT = 0; }, setClock(v) { clock = v; }, setGrid(v) { grid = v; }, setCircuit(c) { circuit = c; buildScene(c); }, setDemo(v) { demo = v; },
  shift() { shiftPress = true; }, retro: toggleRetro,
  place(prog, d = 0, v = 0) { Object.assign(P, { prog, s: wrapS(prog), d, v, vd: 0, st: 'drive', ghost: 0, steer: 0, spin: 0 }); },
  fade: () => fade.t
};
window.__K.useBot = (pace = .96, wobble = 0) => { BOT.pace = pace; BOT.wobble = wobble; ctl = () => botCtl(pace); };
window.__K.useKeys = () => { ctl = ctl0; };
const ctl0 = ctl;
window.__K.log = [];
{ const lapDone0 = lapDone; lapDone = function () { const st = stage, lt = t - P.lapT0; lapDone0(); window.__K.log.push({ c: circuit, stage: st, lap: P.lap, lt: +lt.toFixed(2), clock: +clock.toFixed(1), pos: P.pos, grid, crashes: stats.crashes }); }; }
window.__camera = camera;

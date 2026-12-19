module.exports = async (page, mode, OUT, t) => {
  const g = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const run = n => g(n => window.__K.run(n, 1 / 60, 30), n);
  const S = () => g(() => window.__K.s);
  const X0 = 75;
  const fresh = (x = X0, y = 6, face = 1) => g(([x, y, face]) => { const K = window.__K; K.clear(); K.setQueue(['harv']); K.setSpawnT(1e9); K.setPhase('play'); K.setLives(3); K.setWaveT(-999); K.place(x, y, face); Object.assign(K.P(), { bombs: 3, cd: 0, carry: null }); for (const k in K.keys) K.keys[k] = false; for (const c of K.cols()) if (c.st !== 'walk') Object.assign(c, { st: 'walk', y: 0, vy: 0, by: null }); }, [x, y, face]);
  const hold = async (key, n) => { await page.keyboard.down(key); await run(n); await page.keyboard.up(key); };
  const still = f => { f.vx = f.vy = 0; f.dir = 0; f.cd = 1e9; f.ct = 1e9; f.alt = f.y; return f; };
  await page.click('#start'); await page.waitForTimeout(300);
  await run(30);
  // flying
  await fresh(); await hold('KeyD', 30); let s = await S(); ok('flyRight', s.P.vx > 10 && s.P.face === 1, s.P);
  await fresh(); await hold('ArrowLeft', 30); s = await S(); ok('turnLeft', s.P.vx < -10 && s.P.face === -1, s.P);
  await fresh(X0, 6); await hold('KeyW', 30); s = await S(); ok('climb', s.P.y > 8.5, s.P);
  await fresh(X0, 6); await hold('ArrowDown', 60); s = await S(); ok('diveToFloor', Math.abs(s.P.y - .9) < .05, s.P);
  await fresh(X0, 6); await hold('KeyW', 90); s = await S(); ok('ceiling', Math.abs(s.P.y - 12) < .05, s.P);
  await fresh(); await hold('KeyD', 20); await run(90); s = await S(); ok('drift', Math.abs(s.P.vx) < 8, s.P);
  await fresh(299, 6); await g(() => { window.__K.P().vx = 24; }); await run(10); s = await S(); ok('wrapAround', s.P.x < 10, s.P);
  // the camera keeps the ship toward the back of the screen
  await fresh(); await run(120); s = await S(); let off = await g(() => window.__K.wd(window.__K.P().x - window.__K.s.camX)); ok('cameraLead', off < -3, { off });
  // shooting
  await fresh();
  await g(X => { const f = window.__K.addFoe('harv', X + 10, 6); Object.assign(f, { vx: 0, vy: 0, dir: 0, cd: 1e9, ct: 1e9, alt: 6 }); }, X0);
  let sc0 = (await S()).score; await hold('Space', 20); s = await S(); ok('beamKills', !s.kinds.harv && s.score - sc0 >= 150, s);
  await fresh(); await g(X => { const f = window.__K.addFoe('harv', X + 10, 9); Object.assign(f, { vx: 0, vy: 0, dir: 0, cd: 1e9, ct: 1e9, alt: 9 }); }, X0);
  await hold('Space', 20); s = await S(); ok('beamMissesHigh', s.kinds.harv === 1, s);
  await fresh(X0, 6, -1); await g(X => { const f = window.__K.addFoe('harv', X - 10, 6); Object.assign(f, { vx: 0, vy: 0, dir: 0, cd: 1e9, ct: 1e9, alt: 6 }); }, X0);
  await hold('Space', 20); s = await S(); ok('beamBackward', !s.kinds.harv, s);
  await fresh(); await g(X => { const f = window.__K.addFoe('harv', X + 30, 6); Object.assign(f, { vx: 0, vy: 0, dir: 0, cd: 1e9, ct: 1e9, alt: 6 }); }, X0);
  await hold('Space', 30); s = await S(); ok('beamRange', s.kinds.harv === 1, s);
  // seeder takes two hits
  await fresh(); await g(X => { const f = window.__K.addFoe('seeder', X + 8, 6); Object.assign(f, { vx: 0, vy: 0, dir: 0, cd: 1e9, alt: 5 }); }, X0);
  await page.keyboard.press('Space'); await run(10); let mid = await S(); await hold('Space', 20); s = await S(); ok('seederTwoHits', mid.kinds.seeder === 1 && !s.kinds.seeder, { mid: mid.kinds, s: s.kinds });
  // abduction, catch and set down
  await fresh(); let cx = await g(X => { const K = window.__K, c = K.cols()[0]; c.x = X + 6; c.home = X + 6; c.hd = 0; const f = K.addFoe('harv', X + 6, 3); Object.assign(f, { dir: 0, cd: 1e9 }); f.ct = .01; K.setWaveT(10); return c.x; }, X0);
  await run(120); s = await S(); ok('harvesterGrabs', s.colSt[0] === 'held', s.colSt);
  await run(60); let cy = await g(() => window.__K.cols()[0].y); ok('liftsUp', cy > 2.5, { cy });
  await g(() => { const K = window.__K; K.setWaveT(-999); const f = K.foes().find(f => f.type === 'harv'); f.y = 6; f.vy = 0; K.P().y = 6; }); await run(1);
  sc0 = (await S()).score; await page.keyboard.down('Space'); await run(12); await page.keyboard.up('Space'); s = await S(); ok('shootLifter', s.colSt[0] === 'fall' && !s.kinds.harv, s.colSt);
  await g(() => { const K = window.__K, c = K.cols()[0]; K.P().x = c.x; K.P().y = c.y; K.P().vx = 0; }); await run(3); s = await S(); ok('catchFalling', s.colSt[0] === 'carried' && s.P.carry && s.stats.caught >= 1, s);
  sc0 = s.score; await hold('KeyS', 60); s = await S(); ok('setDown', s.colSt[0] === 'walk' && !s.P.carry && s.score - sc0 >= 500, { st: s.colSt[0], ds: s.score - sc0 });
  // a long fall kills, a short one does not
  await fresh(); await g(X => { const c = window.__K.cols()[1]; Object.assign(c, { st: 'fall', y: 8, vy: 0, x: X - 15 }); }, X0); let n0 = (await S()).cols; await run(120); s = await S(); ok('longFallKills', s.cols === n0 - 1, s);
  await fresh(); await g(X => { const c = window.__K.cols()[1]; Object.assign(c, { st: 'fall', y: 2, vy: 0, x: X - 15 }); }, X0); n0 = (await S()).cols; sc0 = (await S()).score; await run(60); s = await S(); ok('shortFallLands', s.cols === n0 && s.score - sc0 >= 250, s);
  // reaching orbit turns a harvester into a raider and the colonist is lost
  await fresh(); await g(X => { const K = window.__K, c = K.cols()[1], f = K.addFoe('harv', X - 15, 12.5); f.st = 'lift'; f.carry = c; Object.assign(c, { st: 'held', by: f }); }, X0); n0 = (await S()).cols; await run(60); s = await S(); ok('orbitMakesRaider', s.kinds.raider === 1 && !s.kinds.harv && s.cols === n0 - 1, s);
  // collisions
  await fresh(); await g(X => window.__K.addFoe('raider', X + .5, 6), X0); await run(2); s = await S(); ok('raiderContact', s.P.st === 'dead', s.P); await run(150);
  s = await S(); ok('respawn', s.P.st === 'live' && s.lives === 2 && s.P.inv > 0, s);
  await fresh(); await g(X => window.__K.addMine(X + .4, 6), X0); await run(2); s = await S(); ok('mineKills', s.P.st === 'dead', s.P); await run(150);
  await fresh(); await g(X => window.__K.addBul(X + 1.5, 6, -8, 0), X0); await run(15); s = await S(); ok('shotKills', s.P.st === 'dead', s.P); await run(150);
  await fresh(); await g(X => window.__K.addMine(X + 8, 6), X0); sc0 = (await S()).score; await hold('Space', 15); s = await S(); ok('shootMine', s.mines === 0 && s.score - sc0 >= 25, s);
  // seeders lay mines; clusters burst into darts
  await fresh(); await g(X => { const f = window.__K.addFoe('seeder', X + 12, 10); f.cd = .5; }, X0); await run(60); s = await S(); ok('seederLaysMines', s.mines >= 1, s);
  await fresh(); await g(X => { const f = window.__K.addFoe('cluster', X + 8, 6); Object.assign(f, { dir: 0 }); }, X0); 
  /* fire, step and count in one go: on a slow machine the game's own loop can
     fire extra shots between the test's commands and pick off a dart */
  const kinds = await g(() => { const K = window.__K; K.keys.Space = true; K.run(8, 1 / 60, 30); K.keys.Space = false; return K.s.kinds; });
  ok('clusterDarts', !kinds.cluster && kinds.dart === 3, kinds);
  await run(30); let dd = await g(X => window.__K.foes().filter(f => f.type === 'dart').map(f => Math.hypot(window.__K.wd(f.x - window.__K.P().x), f.y - window.__K.P().y)), X0); await g(() => { window.__K.P().inv = 99; }); await run(60); let dd2 = await g(() => window.__K.foes().filter(f => f.type === 'dart').map(f => Math.hypot(window.__K.wd(f.x - window.__K.P().x), f.y - window.__K.P().y)));
  ok('dartsHome', dd2.length && Math.min(...dd2) < Math.min(...dd), { dd, dd2 });
  await run(400); s = await S(); ok('dartsBurnOut', !s.kinds.dart, s.kinds); await g(() => { window.__K.P().inv = 0; });
  // the Warden
  await fresh(); await g(() => window.__K.setWaveT(89.95)); await run(10); s = await S(); ok('wardenArrives', s.kinds.warden === 1, s.kinds);
  await g(X => { const f = window.__K.foes().find(f => f.type === 'warden'); f.x = X + 8; f.y = 6; f.vx = f.vy = 0; f.stun = 99; }, X0); await hold('Space', 20); s = await S(); ok('wardenImmune', s.kinds.warden === 1, s.kinds);
  // nova
  await fresh(); await g(X => { const K = window.__K; K.addFoe('raider', X + 6, 9); K.addFoe('harv', X - 5, 3); K.addFoe('harv', X + 80, 6); K.addMine(X + 4, 2); const w = K.addFoe('warden', X + 9, 4); }, X0);
  sc0 = (await S()).score; await page.keyboard.press('KeyB'); await run(2); s = await S();
  let wst = await g(() => window.__K.foes().find(f => f.type === 'warden')?.stun);
  ok('novaClearsScreen', s.kinds.harv === 1 && !s.kinds.raider && s.mines === 0 && s.P.bombs === 2 && s.score - sc0 >= 350 && s.kinds.warden === 1 && wst > 2, { k: s.kinds, m: s.mines, b: s.P.bombs, wst });
  await page.keyboard.press('ShiftLeft'); await run(2); s = await S(); ok('novaShift', s.P.bombs === 1, s.P);
  // fallen colony and restore
  await fresh(); await g(X => { const K = window.__K; K.addFoe('harv', X + 15, 8); K.cols().length = 0; }, X0); await run(2); s = await S();
  let bg = await g(() => window.__K.s.fallen); ok('colonyFalls', s.fallen && s.kinds.raider === 1 && !s.kinds.harv, s);
  await g(() => { const K = window.__K; K.clear(); }); await run(200); s = await S(); ok('restoredNextWave', s.wave === 2 && s.cols === 8 && !s.fallen, s);
  // wave clear bonus
  await fresh(); let pre = await g(() => { const K = window.__K, s = K.s; K.setQueue([]); return s; }); sc0 = pre.score; let w0 = pre.wave, nc = pre.cols; await run(5); s = await S();
  ok('waveBonus', s.phase === 'clear' && s.score - sc0 === nc * Math.min(750, 250 + 50 * w0), { d: s.score - sc0, nc, w0 }); await run(200); s = await S(); ok('nextWave', s.wave === w0 + 1 && s.phase === 'play', s);
  await g(() => window.__K.startWave(6)); s = await S(); let th = await g(() => document.querySelector('#scan') && true); ok('themeChange', s.wave === 6, s);
  // extra life
  await fresh(); await g(() => window.__K.setScore(24900)); await g(X => { const f = window.__K.addFoe('harv', X + 8, 6); Object.assign(f, { vx: 0, vy: 0, dir: 0, cd: 1e9, ct: 1e9, alt: 6 }); }, X0); await hold('Space', 15); s = await S(); ok('extraLife', s.lives === 4 && s.P.bombs === 4, s);
  // scanner, pause, retro, mute
  ok('scannerShown', await g(() => !document.querySelector('#scan').hidden && document.querySelector('#scan').width > 100));
  await page.keyboard.press('KeyP'); let ps = (await S()).paused; await page.keyboard.press('KeyP'); ok('pauseKey', ps && !(await S()).paused);
  let r0 = await g(() => window.__K.retro); await page.keyboard.press('KeyR'); let r1 = await g(() => window.__K.retro); await page.keyboard.press('KeyR'); ok('retroToggle', r0 !== r1);
  await page.keyboard.press('KeyM'); let mt = await g(() => document.querySelector('#mute').textContent); await page.keyboard.press('KeyM'); ok('mute', mt === 'Sound off');
  // controller
  await g(() => { window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.__pad] }); });
  const pad = (axes, btn) => g(([axes, btn]) => { const p = window.__pad; p.axes = axes; p.buttons.forEach((b, i) => { b.pressed = btn.includes(i); b.value = b.pressed ? 1 : 0; }); window.__poll(); }, [axes, btn]);
  await fresh(); await pad([-1, -1, 0, 0], []); await run(30); s = await S(); ok('padFly', s.P.vx < -8 && s.P.face === -1 && s.P.y > 8, s.P);
  await fresh(); await pad([0, 0, 0, 0], [15]); await run(20); s = await S(); ok('padDpad', s.P.vx > 5, s.P);
  await fresh(); await pad([0, 0, 0, 0], [0]); await run(4); s = await S(); ok('padFire', s.beams > 0, s);
  await pad([0, 0, 0, 0], []); await pad([0, 0, 0, 0], [1]); await run(2); s = await S(); ok('padNova', s.P.bombs === 2, s.P); await pad([0, 0, 0, 0], []);
  await pad([0, 0, 0, 0], [9]); let pp = (await S()).paused; await pad([0, 0, 0, 0], []); await pad([0, 0, 0, 0], [9]); let pp2 = (await S()).paused; await pad([0, 0, 0, 0], []);
  ok('padPause', pp && !pp2, { pp, pp2 });
  ok('padHint', await g(() => !document.querySelector('#gkeys').hidden));
  await g(() => { Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [] }); window.__poll(); });
  // game over and the board
  await fresh(); await g(() => window.__K.setLives(1)); await g(() => window.__K.setScore(12345)); await g(X => window.__K.addFoe('raider', X + .3, 6), X0); await run(150); s = await S();
  ok('gameOver', s.phase === 'over' && await g(() => !document.querySelector('#over').hidden), s);
  await page.fill('#nameIn', 'abc'); await page.click('#saveForm button'); await page.waitForTimeout(200);
  let board = await g(() => JSON.parse(localStorage.getItem('neonHorizonScores') || '[]'));
  ok('boardSaved', board[0] && board[0].n === 'ABC' && board[0].s === 12345, board);
  await page.screenshot({ path: `${OUT}/nh-board.png` });
  await page.click('#back'); await page.click('#quit2'); await page.keyboard.press('Enter'); await run(5); s = await S(); ok('enterStarts', !s.demo && s.wave === 1, s);
};

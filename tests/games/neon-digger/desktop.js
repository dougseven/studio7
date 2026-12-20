module.exports = async (page, mode, OUT, t) => {
  const E = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const S = () => E(() => window.__K.s);
  const step = n => E(n => window.__K.step(n), n);
  // start
  ok('demoRuns', await E(() => window.__K.s.demo && window.__K.s.phase !== 'over'));
  await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  let s = await S();
  ok('enterStarts', !s.demo && s.level === 1 && s.phase === 'ready' && s.lives === 3, s);
  await step(100); s = await S(); ok('readyThenPlay', s.phase === 'play', s.phase);
  ok('hudShown', await E(() => !document.querySelector('#hud').hidden && document.querySelectorAll('#lives i').length === 3 && document.querySelector('#lv').textContent === '1'));
  // digging down from the surface
  await E(() => window.__K.clean(1)); await E(() => { window.__K.rocksAt([]); window.__K.cellsAt([]); window.__K.place(6, 0); });
  await page.keyboard.down('ArrowDown'); await step(60); await page.keyboard.up('ArrowDown');
  s = await S(); const dug = await E(() => [1, 2, 3].filter(r => window.__K.grid[r * 13 + 6] === 1).length);
  ok('digDown', s.P.y > 2.5 && dug >= 3 && s.score >= 30, { P: s.P, dug, score: s.score });
  await step(30); s = await S(); ok('stopsOnRelease', Number.isInteger(s.P.y) && s.P.dir === -1, s.P);
  // tunnel is faster than digging
  const tDig = await E(() => { const K = window.__K; K.clean(1); K.rocksAt([]); K.place(0, 5, 0); K.press('KeyD'); let n = 0; while (K.P.x < 4 && n < 999) { K.run(1, 1 / 60, 999); n++; } K.press('KeyD', false); return n; });
  const tTun = await E(() => { const K = window.__K; K.place(4, 5, 2); K.press('KeyA'); let n = 0; while (K.P.x > 0 && n < 999) { K.run(1, 1 / 60, 999); n++; } K.press('KeyA', false); return n; });
  ok('tunnelFaster', tTun < tDig * .9, { tDig, tTun });
  // turning back mid-cell and buffered turns
  await E(() => { const K = window.__K; K.clean(1); K.digLine(2, 5, 8, 5); K.digLine(5, 5, 5, 9); K.place(2, 5, 0); });
  await page.keyboard.down('ArrowRight'); await step(8); s = await S(); const midX = s.P.x;
  await page.keyboard.down('ArrowLeft'); await step(4); s = await S();
  ok('reverseMidCell', midX > 2 && midX < 3 && s.P.dir === 2 && s.P.x < midX, { midX, P: s.P });
  await page.keyboard.up('ArrowLeft'); await page.keyboard.up('ArrowRight');
  /* a turn pressed between squares waits for the next square's centre. Where
     the digger is when Down is pressed depends on how fast the machine is, so
     read it in the same instant as the press */
  await E(() => window.__K.place(3, 5, 0)); await page.keyboard.down('ArrowRight'); await step(12);
  const xAtPress = await E(() => { const K = window.__K; const x = K.P.x; K.press('ArrowDown'); K.press('ArrowRight', false); return x; });
  await page.keyboard.up('ArrowRight'); await step(50); await E(() => window.__K.press('ArrowDown', false));
  s = await S(); ok('turnAtCentre', s.P.x === Math.ceil(xAtPress - 1e-9) && s.P.y > 6, { xAtPress, P: s.P });
  // boulders block
  await E(() => { const K = window.__K; K.clean(1); K.rocksAt([[6, 3]]); K.digLine(6, 1, 6, 2); K.place(6, 1, 1); });
  await page.keyboard.down('ArrowDown'); await step(40); await page.keyboard.up('ArrowDown'); s = await S();
  ok('boulderBlocks', s.P.y <= 2 && s.rocks[0].st === 'rest', { P: s.P, r: s.rocks[0] });
  // frost beam
  await E(() => { const K = window.__K; K.clean(1); K.rocksAt([]); K.keepFoes(1); K.digLine(2, 6, 7, 6); K.place(2, 6, 0); K.placeFoe(0, 5, 6); K.foes[0].wait = 1e9; });
  await page.keyboard.down('Space'); await step(2); s = await S(); await page.keyboard.up('Space');
  ok('beamFires', s.beam && s.P.lock > 0 && s.foes[0].frost === 1, { beam: s.beam, f: s.foes[0], P: s.P });
  await step(20); s = await S(); ok('beamEnds', !s.beam, s.beam);
  await step(Math.round(60 * 1.5)); s = await S(); ok('thaws', s.foes[0].frost === 0, s.foes[0]);
  const sc0 = (await S()).score;
  await page.keyboard.down('KeyZ'); await step(60); await page.keyboard.up('KeyZ'); s = await S();
  ok('threeHitsShatter', !s.foes[0].alive && s.stats.beaten === 1 && s.score - sc0 === 300, { f: s.foes[0], d: s.score - sc0, st: s.stats });
  // beam stops at solid ground
  await E(() => { const K = window.__K; K.clean(1); K.keepFoes(1); K.digLine(2, 6, 3, 6); K.digLine(5, 6, 6, 6); K.place(2, 6, 0); K.placeFoe(0, 5, 6); K.foes[0].wait = 1e9; });
  await page.keyboard.press('Space'); await step(5); s = await S();
  ok('beamStopsAtGround', s.foes[0].frost === 0, s.foes[0]);
  // contact: frozen is harmless, unfrozen kills
  await E(() => { const K = window.__K; K.clean(1); K.keepFoes(1); K.digLine(2, 6, 6, 6); K.place(3, 6, 0); K.placeFoe(0, 4, 6); K.foes[0].wait = 1e9; K.foes[0].frost = 2; K.foes[0].x = 3.5; });
  await step(5); s = await S(); ok('frozenHarmless', s.P.st === 'live', s.P);
  await E(() => { const K = window.__K; K.foes[0].frost = 0; K.foes[0].thaw = 0; });
  await step(3); s = await S(); ok('touchKills', s.P.st === 'dead' && s.phase === 'dead', s.P);
  await step(130); s = await S(); ok('lifeLostRespawn', s.lives === 2 && s.phase === 'ready' && s.P.x === 6 && s.P.y === 0 && s.foes[0].x === s.foes[0].x, s);
  ok('hudLives', await E(() => document.querySelectorAll('#lives i').length === 2));
  // boulders: wait while you are under, then wobble, fall and land
  await E(() => { const K = window.__K; K.clean(1); K.park(); K.rocksAt([[6, 4]]); K.digLine(6, 5, 6, 8); K.digLine(6, 5, 9, 5); K.place(6, 5, 3); });
  await step(60); s = await S(); ok('boulderWaitsWhileUnder', s.rocks[0].st === 'rest', s.rocks[0]);
  await page.keyboard.down('ArrowRight'); await step(25); await page.keyboard.up('ArrowRight'); await step(2); s = await S();
  ok('boulderWobbles', s.rocks[0].st === 'wobble', s.rocks[0]);
  await step(70); s = await S(); ok('boulderFalls', s.rocks[0].st === 'fall' || s.rocks[0].st === 'break' || !s.rocks[0].alive, s.rocks[0]);
  await step(60); s = await S(); ok('boulderLands', !s.rocks[0].alive && s.rocks[0].y === 8, s.rocks[0]);
  // crushing: one creature, then two at once
  // read the score in the same call as the set-up: the game's own loop can drop the boulder before a separate read
  const sc1 = await E(() => { const K = window.__K; K.clean(1); K.keepFoes(2); K.rocksAt([[3, 3]]); K.digLine(3, 4, 3, 10); K.digLine(4, 4, 6, 4); K.place(6, 4, 2); K.placeFoe(0, 3, 7); K.placeFoe(1, 3, 9); K.foes[0].wait = K.foes[1].wait = 1e9; return K.s.score; });
  await step(170); s = await S();
  ok('crushTwo', !s.foes[0].alive && !s.foes[1].alive && s.stats.crushed === 2 && s.score - sc1 === 2500, { f: s.foes, d: s.score - sc1, st: s.stats });
  ok('levelClearAfterCrush', s.phase === 'clear', s.phase);
  const sc2 = await E(() => { const K = window.__K; K.clean(1); K.keepFoes(1); K.rocksAt([[3, 3]]); K.digLine(3, 4, 3, 8); K.digLine(4, 4, 6, 4); K.place(6, 4, 2); K.placeFoe(0, 3, 7); K.foes[0].wait = 1e9; return K.s.score; });
  await step(120); s = await S();
  ok('crushOne', !s.foes[0].alive && s.score - sc2 === 1000, { d: s.score - sc2 });
  // a falling boulder crushes you too
  await E(() => { const K = window.__K; K.clean(1); K.park(); K.setLives(3); K.rocksAt([[3, 3]]); K.digLine(3, 4, 3, 8); K.rocks[0].st = 'fall'; K.crushPending = 1; K.place(3, 6, 1); });
  await step(30); s = await S(); ok('crushPlayer', s.P.st === 'dead', s.P);
  await step(130);
  // energy cells
  await E(() => { const K = window.__K; K.clean(1); K.keepFoes(1); K.rocksAt([]); K.cellsAt([[6, 9], [2, 2]]); K.place(6, 7, 1); K.placeFoe(0, 0, 14); K.digLine(0, 14, 1, 14); K.foes[0].wait = 1e9; });
  const sc3 = (await S()).score;
  await page.keyboard.down('ArrowDown'); await step(50); await page.keyboard.up('ArrowDown'); s = await S();
  ok('cellCollect', s.cells[0].got && s.stats.cells >= 1 && s.score - sc3 >= 750, { c: s.cells, d: s.score - sc3 });
  ok('hudCells', await E(() => document.querySelector('#cells').textContent === '1/2'));
  await E(() => { const K = window.__K; K.cellsAt([[6, 9]]); K.P; window.__K.cells; });
  await E(() => { const K = window.__K; K.cellsAt([]); });
  // all cells bonus and clearing the level
  await E(() => { const K = window.__K; K.cellsAt([[6, 12]]); K.place(6, 10, 1); });
  await page.keyboard.down('ArrowDown'); await step(40); await page.keyboard.up('ArrowDown');
  const sc4 = (await S()).score;
  await E(() => { const K = window.__K; K.foes[0].alive = false; }); await step(2); s = await S();
  ok('allCellsBonus', s.phase === 'clear' && s.score - sc4 >= 2000 && s.score - sc4 <= 2020, { ph: s.phase, d: s.score - sc4 });
  await step(60 * 4); s = await S();
  ok('nextLevel', s.level === 2 && s.foes.some(f => f.kind === 'wisp') && s.phase !== 'clear', { level: s.level, foes: s.foes });
  ok('hudLevel', await E(() => document.querySelector('#lv').textContent === '2'));
  // wisps drift through the ground, are harmless and beam-proof while they do, then turn solid in a tunnel
  await E(() => { const K = window.__K; K.clean(2); const wi = K.foes.findIndex(f => f.kind === 'wisp'); K.foes.forEach((f, i) => { if (i !== wi) { f.alive = false; f.m.visible = false; } }); K.digLine(2, 10, 2, 12); K.digLine(9, 4, 9, 6); K.place(9, 4, 1); const w = K.foes[wi]; Object.assign(w, { x: 2, y: 11, fc: 2, fr: 11, tc: 2, tr: 11, dir: -1, wait: 0, phaseIn: .01 }); window.__wi = wi; });
  let ghostIn = false, maxGhost = 0;
  for (let i = 0; i < 40; i++) { await step(6); s = await S(); const w = s.foes[await E(() => window.__wi)]; if (w.ghost) { maxGhost++; const c = Math.round(w.x), r = Math.round(w.y); if (!(await E(([c, r]) => window.__K.open(c, r), [c, r]))) ghostIn = true; } }
  ok('wispPhasesThroughGround', ghostIn, { maxGhost });
  s = await S(); let w = s.foes[await E(() => window.__wi)];
  ok('wispSolidInTunnel', !w.ghost && await E(([c, r]) => window.__K.open(c, r), [Math.round(w.x), Math.round(w.y)]) || s.P.st === 'dead', w);
  await E(() => { const K = window.__K, w = K.foes[window.__wi]; K.place(9, 6, 3); Object.assign(w, { ghost: true, gT: 0, x: 9, y: 5.4, frost: 0 }); });
  await step(1); s = await S(); ok('ghostHarmless', s.P.st === 'live', s.P);
  await E(() => { const K = window.__K, w = K.foes[window.__wi]; K.place(9, 4, 1); Object.assign(w, { ghost: true, gT: 0, x: 9, y: 5.5 }); K.fire(); });
  s = await S(); ok('beamPassesGhost', s.foes[await E(() => window.__wi)].frost === 0, s.foes);
  // restless creatures speed up late in a level
  const sp = await E(() => { const K = window.__K; K.clean(1); K.keepFoes(1); K.digLine(0, 8, 12, 8); K.place(12, 0); K.placeFoe(0, 0, 8); const f = K.foes[0]; f.dir = 0; Object.assign(f, { wait: 0 }); K.setLevelT(0); const x0 = f.x; K.step(30); const a = f.x - x0; K.placeFoe(0, 0, 8); K.setLevelT(60); const x1 = f.x; K.step(30); return [a, f.x - x1]; });
  ok('restlessFaster', sp[1] > sp[0] * 1.15, sp);
  // extra life
  await E(() => { const K = window.__K; K.clean(1); K.setLives(2); K.setScore(19990); K.place(6, 0); K.press('ArrowDown'); K.step(20); K.press('ArrowDown', false); });
  s = await S(); ok('extraLife', s.lives === 3 && s.score >= 20000, { lives: s.lives, score: s.score });
  // keys
  await page.keyboard.press('KeyP'); s = await S(); ok('pauseKey', s.paused && await E(() => !document.querySelector('#pause').hidden));
  await page.keyboard.press('KeyP'); s = await S(); ok('unpause', !s.paused);
  await page.keyboard.press('KeyM'); ok('muteKey', await E(() => document.querySelector('#mute').textContent === 'Sound off')); await page.keyboard.press('KeyM');
  const r0 = await E(() => document.querySelector('.retroBtn').textContent); await page.keyboard.press('KeyR'); const r1 = await E(() => document.querySelector('.retroBtn').textContent); await page.keyboard.press('KeyR');
  ok('retroKey', r0 !== r1, [r0, r1]);
  // controller
  await E(() => { const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.__pad = pad; navigator.getGamepads = () => [pad]; });
  await E(() => { const K = window.__K; K.clean(1); K.keepFoes(1); K.digLine(2, 6, 7, 6); K.place(2, 6, 1); K.placeFoe(0, 5, 6); K.foes[0].wait = 1e9; window.__pad.buttons[15].pressed = true; });
  await page.waitForTimeout(150); await step(1); await page.waitForTimeout(100); await E(() => { window.__pad.buttons[15].pressed = false; }); await page.waitForTimeout(150);
  s = await S(); ok('padTurns', s.P.face === 0, s.P); ok('padHint', await E(() => !document.querySelector('#gkeys').hidden));
  await E(() => { window.__pad.buttons[0].pressed = true; }); await page.waitForTimeout(150); await step(2); await E(() => { window.__pad.buttons[0].pressed = false; }); await page.waitForTimeout(150);
  s = await S(); ok('padFires', s.foes[0].frost >= 1, s.foes[0]);
  await E(() => { window.__pad.axes[1] = .9; }); await page.waitForTimeout(150); await step(30); await E(() => { window.__pad.axes[1] = 0; }); await page.waitForTimeout(150);
  s = await S(); ok('padStickDigs', s.P.y > 6.5, s.P);
  await E(() => { window.__pad.buttons[9].pressed = true; }); await page.waitForTimeout(150); s = await S(); ok('padPause', s.paused);
  await E(() => { window.__pad.buttons[9].pressed = false; navigator.getGamepads = () => []; }); await page.waitForTimeout(100); await page.keyboard.press('KeyP');
  // game over and saving
  await E(() => { const K = window.__K; K.clean(3); K.setScore(12345); K.setLives(1); K.loseLife(false); K.step(150); });
  s = await S(); ok('gameOver', s.phase === 'over' && await E(() => !document.querySelector('#over').hidden), s.phase);
  ok('saveOffered', await E(() => !document.querySelector('#saveForm').hidden));
  ok('overStats', await E(() => document.querySelector('#bd').textContent.includes('Level reached3')));
  await page.fill('#nameIn', 'dug'); await page.click('#saveForm button');
  ok('boardSaved', await E(() => { const a = JSON.parse(localStorage.getItem('neonDiggerScores')); return a[0].n === 'DUG' && a[0].s === 12345 && a[0].w === 3 && !document.querySelector('#scores').hidden; }));
  await page.screenshot({ path: `${OUT}/dg-board.png` });
  await page.click('#back'); await page.click('#quit2'); await page.waitForTimeout(300);
  s = await S(); ok('backToDemo', s.demo && await E(() => !document.querySelector('#menu').hidden));
};

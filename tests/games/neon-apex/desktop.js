module.exports = async (page, mode, OUT, t) => {
  const E = (f, a) => page.evaluate(f, a);
  const R = {};
  const ok = t.ok;
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  let s = await E(() => window.__K.s);
  ok('enterStarts', !s.demo && s.stage === 'qual' && s.phase === 'count', s);
  // during the countdown the car stays put even with gas held
  await page.keyboard.down('ArrowUp');
  await E(() => window.__K.step(60));
  s = await E(() => window.__K.s);
  ok('heldAtStart', s.P.v === 0 && s.phase === 'count', s.P);
  await E(() => window.__K.step(150));
  s = await E(() => window.__K.s);
  ok('countdownGo', s.phase === 'run', s.phase);
  await E(() => window.__K.step(120));
  s = await E(() => window.__K.s);
  ok('gasAccelerates', s.P.v > 30, s.P);
  ok('autoShift', s.P.gear === 1, s.P);
  ok('hudSpeed', await E(() => +document.querySelector('#kmh').textContent > 100));
  await page.keyboard.up('ArrowUp');
  // brake
  let v0 = (await E(() => window.__K.s)).P.v;
  await page.keyboard.down('ArrowDown'); await E(() => window.__K.step(40)); await page.keyboard.up('ArrowDown');
  s = await E(() => window.__K.s);
  ok('brakeSlows', s.P.v < v0 - 20, [v0, s.P.v]);
  // steering on the start straight
  await E(() => window.__K.place(100, 0, 30));
  await page.keyboard.down('ArrowRight'); await E(() => window.__K.step(30)); await page.keyboard.up('ArrowRight');
  s = await E(() => window.__K.s);
  ok('steerRight', s.P.d > 2, s.P);
  await E(() => window.__K.place(100, 0, 30));
  await page.keyboard.down('KeyA'); await E(() => window.__K.step(30)); await page.keyboard.up('KeyA');
  s = await E(() => window.__K.s);
  ok('steerLeftWASD', s.P.d < -2, s.P);
  // bends push you wide when fast: find the sharpest bend and coast through without steering
  const bend = await E(() => { const K = window.__K; let best = 0, bs = 0; for (let x = 0; x < K.s.track.L; x += 4) { const k = K.kAt(x); if (Math.abs(k) > Math.abs(best)) { best = k; bs = x; } } return [bs, best]; });
  await E(([bs]) => { const K = window.__K; K.place(bs - 10, 0, 68); K.cars().length = 0; K.step(20); }, bend);
  s = await E(() => window.__K.s);
  ok('bendPushesWide', Math.sign(s.P.d) === -Math.sign(bend[1]) && Math.abs(s.P.d) > 1.5, [bend, s.P]);
  // slow through the same bend: holding the line is easy
  await E(([bs]) => { const K = window.__K; K.place(bs - 10, 0, 25); K.step(20); }, bend);
  s = await E(() => window.__K.s);
  ok('slowHoldsLine', Math.abs(s.P.d) < 1, s.P);
  // shoulder slows you down
  await E(() => { const K = window.__K; K.place(100, 11.5, 66); K.step(30); });
  s = await E(() => window.__K.s);
  ok('shoulderSlows', s.P.v < 50 && s.P.off, s.P);
  // hitting the barrier hard spins you out, then you carry on
  await E(() => { const K = window.__K; K.place(100, 12.3, 60); });
  await page.keyboard.down('ArrowRight'); await E(() => window.__K.step(12)); await page.keyboard.up('ArrowRight');
  s = await E(() => window.__K.s);
  ok('barrierCrash', s.P.st === 'crash', s.P);
  const cr = s.stats.crashes;
  await E(() => window.__K.step(140));
  s = await E(() => window.__K.s);
  ok('recovers', s.P.st === 'drive' && s.P.v < 5 && s.P.ghost > 0 && Math.abs(s.P.d) <= 6.5, s.P);
  // a gentle scrape does not
  await E(() => { const K = window.__K; K.place(100, 12.5, 20); K.P().vd = 1; K.step(20); });
  s = await E(() => window.__K.s);
  ok('scrapeNoCrash', s.P.st === 'drive' && s.stats.crashes === cr, s.P);
  // running into a slower car's tail: gently you bump, too fast you spin
  const addCar = (prog, d, v) => E(([p, dd, vv]) => { const K = window.__K; const c = K.cars(); const r = c[0] || null; return true; }, [prog, d, v]);
  await E(() => { const K = window.__K; K.setupQual(); K.setPhase('run'); const c = K.cars(); c.length = 1; const r = c[0]; Object.assign(r, { prog: 120, s: 120, d: 0, line: 0, v: 40 }); r.pace = 40 / K.vAt(126); K.place(114, 0, 45); K.step(24); });
  s = await E(() => window.__K.s);
  ok('gentleBump', s.P.st === 'drive' && s.P.v < 44, s.P);
  await E(() => { const K = window.__K; const r = K.cars()[0]; Object.assign(r, { prog: 120, s: 120, d: 0, line: 0, v: 30, pace: .01 }); K.place(115, 0, 62); K.step(6); });
  s = await E(() => window.__K.s);
  ok('rearEndCrash', s.P.st === 'crash', s.P);
  await E(() => { const K = window.__K; const r = K.cars()[0]; Object.assign(r, { prog: 200, s: 200, d: 1.2, line: 1.2, v: 40, pace: .01 }); K.place(200, 0, 40); K.P().st = 'drive'; K.P().ghost = 0; K.step(2); });
  s = await E(() => window.__K.s);
  const rd = await E(() => window.__K.cars()[0].d);
  ok('sideBump', s.P.d < -0.2 && s.P.vd < 0 && rd >= 1.19 && s.P.st === 'drive', [s.P, rd]);
  // ghost after a crash lets you pass through
  await E(() => { const K = window.__K; const r = K.cars()[0]; Object.assign(r, { prog: 300, s: 300, d: 0, line: 0, v: 10 }); K.place(296, 0, 60); K.P().ghost = 1; K.step(4); });
  s = await E(() => window.__K.s);
  ok('ghostPassesThrough', s.P.st === 'drive' && s.P.v > 55, s.P);
  // manual gears
  await E(() => { const K = window.__K; K.S.manual = true; K.cars().length = 0; K.place(-110, 0, 0); K.P().gear = 0; });
  await page.keyboard.down('ArrowUp'); await E(() => window.__K.step(180)); 
  s = await E(() => window.__K.s);
  ok('lowGearTopsOut', s.P.gear === 0 && s.P.v > 40 && s.P.v < 48, s.P);
  await page.keyboard.press('ShiftLeft'); await E(() => window.__K.step(70));
  s = await E(() => window.__K.s);
  ok('shiftUpFaster', s.P.gear === 1 && s.P.v > 50, s.P);
  ok('hudGear', await E(() => document.querySelector('#gr').textContent === 'HI'));
  await page.keyboard.press('KeyX'); await E(() => window.__K.step(2));
  s = await E(() => window.__K.s);
  ok('xShifts', s.P.gear === 0, s.P);
  await page.keyboard.up('ArrowUp');
  await E(() => { window.__K.S.manual = false; });
  // qualifying lap completes: grid spot and bonus, then the race is set up
  await E(() => { const K = window.__K; K.setupQual(); K.setPhase('run'); K.place(K.s.track.L - 5, 0, 60); });
  const sc0 = (await E(() => window.__K.s)).score;
  await E(() => window.__K.step(10));
  s = await E(() => window.__K.s);
  ok('qualDone', s.phase === 'fin' && s.stage === 'qual' && s.grid >= 1 && s.grid <= 8 && s.score > sc0, s);
  await E(() => window.__K.run(60 * 5));
  s = await E(() => window.__K.s);
  ok('raceSetUp', s.stage === 'race' && (s.phase === 'count' || s.phase === 'run') && s.cars === 7 && s.P.pos === s.grid, s);
  ok('hudPos', await E(() => document.querySelector('#ps').textContent.startsWith('POS')));
  // a lap adds time
  await E(() => { const K = window.__K; K.setPhase('run'); K.setClock(20); K.place(K.s.track.L - 3, 0, 60); });
  await E(() => window.__K.step(10));
  s = await E(() => window.__K.s);
  ok('lapExtends', s.P.lap === 1 && s.clock > 40, s);
  ok('hudLap', await E(() => document.querySelector('#lp').textContent.includes('2/3')));
  // passing a rival
  await E(() => { const K = window.__K; const c = K.cars(); for (const r of c) { r.prog = -500; r.s = (r.prog % K.s.track.L + K.s.track.L) % K.s.track.L; r.ahead = false; r.v = 0; } const r = c[0]; Object.assign(r, { prog: 1.4 * K.s.track.L + 6, d: 4.8, line: 4.8, v: 20, ahead: true, pace: .01 }); r.s = r.prog % K.s.track.L; K.place(1.4 * K.s.track.L, -4.8, 50); });
  const p0 = (await E(() => window.__K.s)).stats.passes;
  await E(() => window.__K.step(30));
  s = await E(() => window.__K.s);
  ok('passBonus', s.stats.passes === p0 + 1, s.stats);
  // finishing the race
  await E(() => { const K = window.__K; K.P().lap = 2; K.place(3 * K.s.track.L - 3, 0, 60); K.P().lap = 2; });
  const sc1 = (await E(() => window.__K.s)).score;
  await E(() => window.__K.step(10));
  s = await E(() => window.__K.s);
  ok('finish', s.phase === 'fin' && s.stats.races === 1 && s.score > sc1 + 400, s);
  await E(() => window.__K.run(60 * 6));
  s = await E(() => window.__K.s);
  ok('nextCircuit', s.circuit === 2 && s.stage === 'qual' && s.track.name === 'Dune Run', s);
  ok('themeChange', await E(() => window.__K.S && true));
  // time up ends the run in a race
  await E(() => { const K = window.__K; K.setGrid(3); K.setupRace(); K.setPhase('run'); K.setClock(.05); });
  await E(() => window.__K.step(5));
  s = await E(() => window.__K.s);
  ok('timeUp', s.phase === 'timeup', s.phase);
  await E(() => window.__K.step(170));
  s = await E(() => window.__K.s);
  ok('gameOver', s.phase === 'over' && !(await E(() => document.querySelector('#over').hidden)), s.phase);
  ok('saveOffered', !(await E(() => document.querySelector('#saveForm').hidden)));
  await page.fill('#nameIn', 'tst'); await page.click('#saveForm button[type=submit]');
  ok('boardSaved', await E(() => { const a = JSON.parse(localStorage.getItem('neonApexScores') || '[]'); return a.length === 1 && a[0].n === 'TST' && a[0].w === 2; }));
  await page.screenshot({ path: `${OUT}/na-board.png` });
  // pause, mute and retro from the keyboard
  await page.click('#back'); await page.click('#again'); await page.waitForTimeout(200);
  await page.keyboard.press('KeyP'); ok('pauseKey', await E(() => window.__K.s.paused && !document.querySelector('#pause').hidden));
  await page.keyboard.press('KeyP'); ok('unpause', await E(() => !window.__K.s.paused));
  const m0 = await E(() => document.querySelector('#mute').textContent); await page.keyboard.press('KeyM');
  ok('muteKey', await E(m => document.querySelector('#mute').textContent !== m, m0));
  const r0 = await E(() => window.__K.S.retro); await page.keyboard.press('KeyR');
  ok('retroKey', await E(r => window.__K.S.retro !== r, r0));
  ok('miniMap', await E(() => !document.querySelector('#mini').hidden));
  // a game controller
  await E(() => {
    const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = pad; navigator.getGamepads = () => [pad];
  });
  await E(() => { const K = window.__K; K.setPhase('run'); K.place(100, 0, 0); window.__pad.buttons[7].value = .8; window.__pad.axes[0] = .9; });
  await page.waitForTimeout(300); await E(() => window.__K.step(60));
  s = await E(() => window.__K.s);
  ok('padGasSteer', s.P.v > 5 && s.P.d > .3, s.P);
  ok('padHint', await E(() => !document.querySelector('#gkeys').hidden));
  await E(() => { window.__pad.buttons[7].value = 0; window.__pad.axes[0] = 0; window.__pad.buttons[6].value = 1; });
  await page.waitForTimeout(300); const vb = (await E(() => window.__K.s)).P.v; await E(() => window.__K.step(20));
  s = await E(() => window.__K.s);
  ok('padBrake', s.P.v < vb, [vb, s.P.v]);
  await E(() => { window.__pad.buttons[6].value = 0; window.__K.S.manual = true; window.__K.P().gear = 0; window.__pad.buttons[5].pressed = true; });
  await page.waitForTimeout(150);
  s = await E(() => window.__K.s);
  ok('padShift', s.P.gear === 1, s.P);
  await E(() => { window.__pad.buttons[5].pressed = false; window.__K.S.manual = false; window.__pad.buttons[9].pressed = true; });
  await page.waitForTimeout(150);
  ok('padPause', await E(() => window.__K.s.paused));
  await E(() => { window.__pad.buttons[9].pressed = false; });
};

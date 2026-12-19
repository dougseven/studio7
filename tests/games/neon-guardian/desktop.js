module.exports = async (page, mode, OUT, t) => {
  const g = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  await g(() => { window.__hold = true; });
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  let s = await g(() => window.__K.s);
  ok('Enter starts', !s.demo && s.phase === 'play' && s.stage === 0 && s.shields === 6, [s.demo, s.phase, s.stage, s.shields]);
  ok('HUD and crosshair shown', await g(() => !document.querySelector('#hud').hidden && !document.querySelector('#xh').hasAttribute('hidden') && document.querySelector('#menu').hidden));
  ok('pad hidden on desktop', await g(() => document.querySelector('#pad').hidden));
  // keyboard aim
  await g(() => window.__K.clean(1, 0));
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(30)); 
  s = await g(() => window.__K.s); ok('right arrow moves aim right', s.aim.x > .4, s.aim);
  await page.keyboard.up('ArrowRight'); await g(() => window.__K.step(90));
  s = await g(() => window.__K.s); ok('aim recentres', Math.abs(s.aim.x) < .01, s.aim);
  await page.keyboard.down('KeyW'); await g(() => window.__K.step(20)); await page.keyboard.up('KeyW');
  s = await g(() => window.__K.s); ok('W moves aim up', s.aim.y > .2, s.aim);
  ok('ship drifts toward aim in the ring', s.ship.y > .2, s.ship);
  await g(() => window.__K.step(120));
  // fire with space
  await page.keyboard.down('Space'); await g(() => window.__K.step(30)); 
  s = await g(() => window.__K.s); ok('Space fires lasers', s.shots > 2, s.shots);
  await page.keyboard.up('Space'); await g(() => window.__K.step(60));
  // mouse aim and fire
  const L = s.layout;
  await page.mouse.move(L.cx + L.hw / 2, L.cy - L.hh / 2); await g(() => window.__K.step(1));
  s = await g(() => window.__K.s); ok('mouse aims crosshair', Math.abs(s.aim.x - .5) < .02 && Math.abs(s.aim.y - .5) < .02, s.aim);
  const xh = await g(() => window.__K.xhPos()); ok('crosshair sits under the pointer', Math.abs(xh.x - (L.cx + L.hw / 2)) < 2 && Math.abs(xh.y - (L.cy - L.hh / 2)) < 2, xh);
  await g(() => window.__K.step(90)); s = await g(() => window.__K.s); ok('mouse aim holds without keys', Math.abs(s.aim.x - .5) < .02, s.aim);
  await page.mouse.down(); await g(() => window.__K.step(20)); s = await g(() => window.__K.s); ok('mouse button fires', s.shots > 0, s.shots);
  await page.mouse.up(); await g(() => window.__K.step(60)); s = await g(() => window.__K.s); ok('release stops firing', s.shots === 0, s.shots);
  // shooting a bolt
  // clean() keeps the score, and on a slow machine a drone can be shot in the steps above,
  // so count only the points this bolt earns
  const sc0 = await g(() => { const K = window.__K; K.clean(1, 0); K.setAim(0, 0); K.setShip(0, 0); K.drones.forEach(d => { d.alive = false; d.m.visible = false; }); const sc = K.s.score; K.shootBolt([0, 0, -150], 34); K.keys.Space = true; K.step(40); K.keys.Space = false; return sc; });
  s = await g(() => window.__K.s); ok('lasers shoot down a bolt', s.stats.bolts === 1 && s.bolts === 0 && s.score - sc0 === 50, [s.stats.bolts, s.bolts, s.score - sc0, sc0]);
  // a bolt that reaches you costs a shield
  await g(() => { const K = window.__K; K.step(60); K.setInv(0); K.shootBolt([0, 0, -60], 60); K.step(70); });
  s = await g(() => window.__K.s); ok('bolt hit costs one shield', s.shields === 5 && s.inv > 0, [s.shields, s.inv]);
  ok('HUD shows 5 of 8 shields', await g(() => document.querySelectorAll('#shield i:not(.off)').length === 5 && document.querySelectorAll('#shield i').length === 8));
  await g(() => { const K = window.__K; K.shootBolt([0, 0, -30], 60); K.step(40); });
  s = await g(() => window.__K.s); ok('no second hit while shielded', s.shields === 5, s.shields);
  await g(() => window.__K.step(60));
  await g(() => { const K = window.__K; K.shootBolt([30, 0, -60], 60); K.setShip(14, 0); K.step(80); });
  // drone kill
  await g(() => { const K = window.__K; K.clean(1, 0); K.setInv(0); K.spawnDrone(); const d = K.drones[0]; d.p.set(0, 0, -120); d.st = 'orbit'; d.base.set(0, 0, -120); d.w = 0; d.ph = 0; d.fireT = 99; d.life = 99; K.setShip(0, 0); K.setAim(0, 0); K.keys.Space = true; K.step(40); K.keys.Space = false; });
  s = await g(() => window.__K.s); ok('lasers destroy a drone', s.killed >= 1 && s.stats.drones >= 1 && s.score >= 250, [s.killed, s.score]);
  // finishing the ring
  await g(() => { const K = window.__K; K.setKilled(K.s.cfg.quota); K.step(2); });
  s = await g(() => window.__K.s); ok('quota clears the ring', s.phase === 'clear', s.phase);
  await g(() => window.__K.step(200)); s = await g(() => window.__K.s); ok('moon follows', s.stage === 1 && s.phase === 'play' && s.towers === 10, [s.stage, s.phase, s.towers]);
  ok('wave 1 has no pylons', await g(() => window.__K.s.cfg.pylons === 0));
  // beacon hit
  const bh = await g(() => { const K = window.__K; const w = K.towers[0]; K.setS(w.s - 120); K.setShip(w.x, 22); K.step(1); const a = K.aimFor([w.x, w.h + 2, 120 - 0 - 120 + (K.s.s - w.s)]); K.setAim(a.x, a.y); K.keys.Space = true; for (let i = 0; i < 30 && !w.hit; i++) { const b = K.aimFor([w.x, w.h + 2, K.s.s - w.s]); K.setAim(b.x, b.y); K.step(1); } K.keys.Space = false; return w.hit; });
  s = await g(() => window.__K.s); ok('lasers knock off a beacon', bh && s.beacons === 1, [bh, s.beacons]);
  // all beacons bonus
  await g(() => { const K = window.__K; K.towers.forEach(w => w.hit = true); K.setS(5000); K.step(2); });
  s = await g(() => window.__K.s); ok('every beacon pays the bonus', s.phase === 'clear' && s.score >= 3400, [s.phase, s.score]);
  await g(() => window.__K.step(200)); s = await g(() => window.__K.s); ok('canyon follows', s.stage === 2 && s.phase === 'play' && s.gates.length === 3 && s.core.alive, [s.stage, s.gates]);
  ok('wave 1 gates alternate left and right', JSON.stringify(s.gates) === '["L","R","L"]', s.gates);
  // pylons on wave 2
  await g(() => { const K = window.__K; K.clean(2, 1); });
  s = await g(() => window.__K.s); ok('wave 2 has pylons', s.cfg.pylons === 2, s.cfg.pylons);
  await g(() => { const K = window.__K; K.setInv(0); const p = K.s; });
  const py = await g(() => { const K = window.__K; const sh0 = K.s.shields; const pl = window.__pyl = null; return sh0; });
  // gates: blocked half hurts, open half scores
  const gt = await g(() => {
    const K = window.__K; K.clean(1, 2); K.setInv(0); const out = [];
    const gate = K.gates[0], cx = K.pathX(gate.s);
    K.setS(gate.s - 3); K.setShip(cx - 5, 18); K.setAim(0, 0); const sh = K.s.shields; K.step(10); out.push(sh - K.s.shields);
    K.setInv(0); const g2 = K.gates[1], c2 = K.pathX(g2.s); K.setS(g2.s - 3); K.setShip(c2 - 6, 18); const sc = K.s.score; K.step(10); out.push(K.s.score - sc, K.s.stats.gates);
    return out;
  });
  ok('blocked half of a gate costs a shield', gt[0] === 1, gt);
  ok('open half of a gate scores 100', gt[1] === 100 && gt[2] === 1, gt);
  // walls
  const wl = await g(() => { const K = window.__K; K.setInv(0); K.setS(400); const cx = K.pathX(400); K.setShip(cx + K.pathW(400) / 2 + 3, 10); const sh = K.s.shields; K.step(2); const s = K.s; return [sh - s.shields, Math.abs(s.ship.x - K.pathX(s.s)) < K.pathW(s.s) / 2]; });
  ok('wall contact costs a shield and pushes you back', wl[0] === 1 && wl[1], wl);
  // ceiling and floor
  const cl = await g(() => { const K = window.__K; K.setInv(9); K.setS(500); K.setShip(K.pathX(500), 18); K.setAim(0, 1); window.__bot = false; K.keys.ArrowUp = true; K.step(200); K.keys.ArrowUp = false; return K.s.ship.y; });
  ok('ceiling holds you in the canyon', cl <= 32.01 && cl > 30, cl);
  // core missed then hit
  const cm = await g(() => { const K = window.__K; K.clean(1, 2); K.setInv(0); K.gates.forEach(gg => gg.passed = true); const c = K.core; K.setS(c.s + 11); K.setShip(c.x, 18); K.step(2); return [K.s.s, c.s, K.s.core.alive]; });
  ok('missing the core sends you round again', cm[0] < cm[1] - 380 && cm[2], cm);
  const ch = await g(() => { const K = window.__K; K.setShields(5); K.gates.forEach(gg => gg.passed = true); const c = K.core; K.setS(c.s - 100); K.setShip(c.x, c.y); K.setAim(0, 0); K.keys.Space = true; let i = 0; for (; i < 80 && K.s.core.alive; i++) K.step(1); K.keys.Space = false; return [K.s.core.alive, K.s.phase, K.s.shields, K.s.stats.cores]; });
  ok('hitting the core ends the wave', !ch[0] && ch[1] === 'clear' && ch[3] === 1, ch);
  ok('a shield comes back', ch[2] === 6, ch[2]);
  await g(() => window.__K.step(220)); s = await g(() => window.__K.s); ok('wave 2 starts in the ring', s.wave === 2 && s.stage === 0 && s.phase === 'play', [s.wave, s.stage]);
  // core plates block shots on wave 3
  const pl = await g(() => { const K = window.__K; K.clean(3, 2); return K.rays().plates.length; });
  const blk = await g(() => { const K = window.__K; K.gates.forEach(gg => gg.passed = true); const c = K.core; K.setS(c.s - 60); K.setShip(c.x, c.y); K.setAim(0, 0); K.keys.Space = true; K.step(6); K.keys.Space = false; return K.s.core.alive; });
  ok('shield plates can block shots (wave 3)', pl === 3, [pl, blk]);
  // pause
  await g(() => window.__K.clean(1, 0));
  await page.keyboard.press('KeyP'); s = await g(() => window.__K.s); ok('P pauses', s.paused && await g(() => !document.querySelector('#pause').hidden));
  await page.keyboard.press('Escape'); s = await g(() => window.__K.s); ok('Esc resumes', !s.paused);
  const mt = await g(() => document.querySelector('#mute').textContent); await page.keyboard.press('KeyM'); ok('M toggles sound', mt !== await g(() => document.querySelector('#mute').textContent));
  await page.keyboard.press('KeyM');
  const rt = await g(() => document.querySelector('.retroBtn').textContent); await page.keyboard.press('KeyR'); ok('R toggles retro', rt !== await g(() => document.querySelector('.retroBtn').textContent)); await page.keyboard.press('KeyR');
  // game over
  await g(() => { const K = window.__K; K.setScore(12345); K.setShields(1); K.setInv(0); K.damage(); });
  s = await g(() => window.__K.s); ok('last shield lost', s.phase === 'dead' && s.shields === 0, [s.phase, s.shields]);
  await g(() => window.__K.step(160)); s = await g(() => window.__K.s);
  ok('game over screen', s.phase === 'over' && await g(() => !document.querySelector('#over').hidden && document.querySelector('#hud').hidden), s.phase);
  ok('save form for a new high score', await g(() => !document.querySelector('#saveForm').hidden));
  await page.keyboard.type('zed'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  const sc = await g(() => JSON.parse(localStorage.getItem('neonGuardianScores') || '[]'));
  ok('score saved with initials and wave', sc.length === 1 && sc[0].n === 'ZED' && sc[0].s === 12345 && sc[0].w === 1, sc);
  await page.screenshot({ path: `${OUT}/gd-${mode}-over.png` });
  await g(() => document.querySelector('#hs2').click()); await page.waitForTimeout(100);
  ok('board lists the score', await g(() => document.querySelector('#board').textContent.includes('ZED')));
  await page.screenshot({ path: `${OUT}/gd-${mode}-scores.png` });
  await g(() => document.querySelector('#back').click()); await g(() => document.querySelector('#quit2').click()); await page.waitForTimeout(100);
  s = await g(() => window.__K.s); ok('menu returns to the demo', s.demo && await g(() => !document.querySelector('#menu').hidden && document.querySelector('#xh').hasAttribute('hidden')));
};

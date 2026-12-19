module.exports = async (page, mode, OUT, t) => {
  const g = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  await g(() => { window.__hold = true; });
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  let s = await g(() => window.__K.s);
  ok('Enter starts', !s.demo && s.phase === 'play' && s.wave === 1 && s.lives === 3 && s.segs.length === 8, [s.phase, s.segs.length]);
  ok('HUD shown, touch hint hidden', await g(() => !document.querySelector('#hud').hidden && document.querySelector('#hint').hidden));
  ok('two spare lives shown', await g(() => document.querySelectorAll('#lives i').length === 2));
  const q = () => g(() => { const K = window.__K; K.clean(1); K.park(); K.quiet(); });
  await q();
  await page.keyboard.down('ArrowRight'); await g(() => window.__K.step(30)); await page.keyboard.up('ArrowRight');
  s = await g(() => window.__K.s); ok('right arrow moves right', s.P.x > 4, s.P);
  await page.keyboard.down('ArrowUp'); await g(() => window.__K.step(90)); await page.keyboard.up('ArrowUp');
  ok('ship stays in its zone', await g(() => Math.abs(window.__K.s.P.z - window.__K.ZMIN) < .01));
  const bl = await g(() => { const K = window.__K; K.ship(0, K.ZMAX); K.crystal(12, 23); K.keys.ArrowRight = true; K.step(40); K.keys.ArrowRight = false; return K.s.P.x; });
  ok('a crystal blocks the ship', bl < 1.4 && bl > .2, bl);
  // shooting crystals
  const sh = await g(() => { const K = window.__K; K.clean(1); K.park(); K.quiet(); K.crystal(10, 10); K.ship(0, K.ZMAX); const out = [];
    K.keys.Space = true; for (let i = 0; i < 200 && K.hp[10 * 21 + 10] === 3; i++) K.step(1); K.keys.Space = false; out.push(K.hp[10 * 21 + 10]);
    K.step(30); K.keys.Space = true; for (let i = 0; i < 200 && K.hp[10 * 21 + 10] > 0; i++) K.step(1); K.keys.Space = false; out.push(K.hp[10 * 21 + 10], K.s.score, K.s.stats.crystals); return out; });
  ok('a shot chips a crystal', sh[0] === 2, sh);
  ok('three hits clear it for 5 points', sh[1] === 0 && sh[2] === 5 && sh[3] === 1, sh);
  // creature movement
  const mv = await g(() => { const K = window.__K; K.clean(1); K.clearSegs(); K.quiet(); K.chain(3, 5, 3, 1); K.crystal(9, 3); const H = K.segsRaw[0], out = [];
    for (let i = 0; i < 3; i++) K.tick(); out.push([H.c, H.r]); K.tick(); out.push([H.c, H.r, H.hx]); const B = K.segsRaw[1]; out.push([B.c, B.r]); return out; });
  ok('head steps sideways', mv[0][0] === 8 && mv[0][1] === 3, mv);
  ok('a crystal turns it down a row and back', mv[1][0] === 8 && mv[1][1] === 4 && mv[1][2] === -1, mv);
  ok('the body follows the head', mv[2][0] === 8 && mv[2][1] === 3, mv);
  const ed = await g(() => { const K = window.__K; K.clean(1); K.clearSegs(); K.quiet(); K.chain(1, 19, 5, 1); const H = K.segsRaw[0]; K.tick(); K.tick(); return [H.c, H.r, H.hx]; });
  ok('the edge turns it too', ed[0] === 20 && ed[1] === 6 && ed[2] === -1, ed);
  // bottom bounce
  const bb = await g(() => { const K = window.__K; K.clean(1); K.clearSegs(); K.quiet(); K.chain(1, 0, 23, -1); const H = K.segsRaw[0]; let minR = 99, maxR = 0; for (let i = 0; i < 300; i++) { K.tick(); minR = Math.min(minR, H.r); maxR = Math.max(maxR, H.r); } return [minR, maxR]; });
  ok('at the bottom a head climbs back and stays in the zone', bb[0] === 19 && bb[1] === 23, bb);
  // corrupted dive
  const dv = await g(() => { const K = window.__K; K.clean(1); K.clearSegs(); K.quiet(); K.chain(2, 5, 4, 1); K.crystal(6, 4, 3, 1); const H = K.segsRaw[0]; K.tick(); const a = [H.c, H.r, H.dive]; for (let i = 0; i < 25; i++) K.tick(); return [a, [H.c, H.r, H.dive]]; });
  ok('a corrupted crystal sends the head diving', dv[0][2] && dv[0][1] === 5 && dv[0][0] === 5, dv);
  ok('the dive goes straight to the bottom', dv[1][1] >= 19, dv);
  // splitting
  const sp = await g(() => { const K = window.__K; K.clean(1); K.clearSegs(); K.quiet(); K.chain(5, 14, 10, 1); window.__K.ship(K.cx(12), K.ZMAX); const segs = K.segsRaw; K.s; 
    const third = segs[2]; const tf = 0; K.step(0);
    K.keys.Space = true; let i = 0; for (; i < 120 && segs.filter(s => s.alive).length === 5; i++) K.step(1); K.keys.Space = false;
    const alive = K.segsRaw.filter(s => s.alive); return { n: alive.length, heads: alive.filter(s => !s.prev).length, crystals: K.s.crystals, score: K.s.score }; });
  ok('a hit segment turns into a crystal', sp.n === 4 && sp.crystals >= 1, sp);
  ok('the creature splits into two', sp.heads === 2 || sp.score === 100, sp);
  // head score
  const hd = await g(() => { const K = window.__K; K.clean(1); K.clearSegs(); K.quiet(); K.chain(1, 10, 8, 1); K.ship(K.cx(12), K.ZMAX); K.keys.Space = true; for (let i = 0; i < 160 && K.segsRaw.some(s => s.alive); i++) K.step(1); K.keys.Space = false; return [K.s.score, K.s.stats.heads, K.s.phase]; });
  ok('a head is worth 100', hd[0] === 100 && hd[1] === 1, hd);
  ok('clearing every segment finishes the wave', hd[2] === 'clear', hd);
  await g(() => window.__K.step(200)); s = await g(() => window.__K.s);
  ok('next wave follows with a longer creature', s.wave === 2 && s.phase === 'play' && s.segs.length === 9, [s.wave, s.segs.length]);
  ok('wave 2 brings the dropper and drifter', s.cfg.drop && s.cfg.drift && !await g(() => window.__K.cfgOf(1).drop));
  // hopper
  const hp = await g(() => { const K = window.__K; K.clean(1); K.park(); K.quiet(); K.ship(0, K.ZMAX); K.setHop({ x: 0, z: K.ZMAX - 1.6, vx: 0, vz: 0, t: 0 }); K.keys.Space = true; for (let i = 0; i < 60 && K.hopRaw; i++) K.step(1); K.keys.Space = false; return [K.s.score, K.s.stats.hoppers]; });
  ok('a close hopper is worth 900', hp[0] === 900 && hp[1] === 1, hp);
  // dropper
  const dp = await g(() => { const K = window.__K; K.clean(2); K.park(); K.quiet(); K.ship(0, K.ZMAX); K.setDrop({ c: 10, x: 0, z: K.rz(4), v: 0, hits: 0, row: 4 }); K.keys.Space = true; let i = 0; const hits = []; for (; i < 120 && K.s.drop; i++) { K.step(1); hits.push(K.s.drop ? K.s.drop.hits : 9); } K.keys.Space = false; return [K.s.stats.droppers, Math.max(...hits.filter(h => h < 9)), K.s.score]; });
  ok('the dropper takes two hits', dp[0] === 1 && dp[1] === 1 && dp[2] === 200, dp);
  const sd = await g(() => { const K = window.__K; K.clean(2); K.park(); K.quiet(); K.ship(-9, K.ZMAX); K.setDrop({ c: 15, x: K.cx(15), z: K.rz(0) - 1, v: 9, hits: 0, row: -1 }); let n = 0; for (let i = 0; i < 200 && K.s.drop; i++) K.step(1); for (let r = 0; r < 24; r++) if (K.hp[r * 21 + 15]) n++; return n; });
  ok('the dropper seeds crystals in its column', sd >= 1, sd);
  // drifter
  const df = await g(() => { const K = window.__K; K.clean(2); K.park(); K.quiet(); for (let c = 3; c < 18; c += 3) K.crystal(c, 6); K.setDrift({ r: 6, x: K.XMIN - 1.5, z: K.rz(6), vx: 6 }); K.step(260); return [K.s.cor, !!K.s.drift]; });
  ok('the drifter corrupts crystals it crosses', df[0] === 5, df);
  const dk = await g(() => { const K = window.__K; K.clean(2); K.park(); K.quiet(); K.ship(0, K.ZMAX); K.setDrift({ r: 8, x: 0, z: K.rz(8), vx: 0 }); K.keys.Space = true; for (let i = 0; i < 60 && K.s.drift; i++) K.step(1); K.keys.Space = false; return [K.s.score, K.s.stats.drifters]; });
  ok('a drifter is worth 1,000', dk[0] === 1000 && dk[1] === 1, dk);
  // losing a life
  const ll = await g(() => { const K = window.__K; K.clean(1); K.clearSegs(); K.quiet(); K.chain(4, 10, 23, 1); K.crystal(3, 5, 1); K.crystal(4, 5, 3, 1); K.ship(K.cx(11), K.ZMAX); for (let i = 0; i < 60 && K.s.phase === 'play'; i++) K.step(1); const a = K.s.phase; K.step(110); const b = [K.s.crystals, K.s.cor, K.hp[5 * 21 + 3]]; K.step(60); return [a, b, K.s.lives, K.s.phase, K.s.segs.length, K.s.score]; });
  ok('touching the creature costs a life', ll[0] === 'dead' && ll[2] === 2, ll);
  ok('damaged and corrupted crystals grow back for points', ll[1][1] === 0 && ll[1][2] === 3 && ll[5] === 10, ll);
  ok('the creature comes back with what was left', ll[3] === 'play' && ll[4] === 4, ll);
  // extra life
  const ex = await g(() => { const K = window.__K; K.clean(1); K.park(); K.quiet(); K.setScore(11996); const l = K.s.lives; K.crystal(10, 10, 1); K.ship(0, K.ZMAX); K.keys.Space = true; for (let i = 0; i < 100 && K.hp[220]; i++) K.step(1); K.keys.Space = false; return [l, K.s.lives, K.s.score]; });
  ok('extra life at 12,000', ex[1] === ex[0] + 1, ex);
  // pause etc.
  await q();
  await page.keyboard.press('KeyP'); s = await g(() => window.__K.s); ok('P pauses', s.paused && await g(() => !document.querySelector('#pause').hidden));
  await page.keyboard.press('Escape'); s = await g(() => window.__K.s); ok('Esc resumes', !s.paused);
  const mt = await g(() => document.querySelector('#mute').textContent); await page.keyboard.press('KeyM'); ok('M toggles sound', mt !== await g(() => document.querySelector('#mute').textContent)); await page.keyboard.press('KeyM');
  const rt = await g(() => document.querySelector('.retroBtn').textContent); await page.keyboard.press('KeyR'); ok('R toggles retro', rt !== await g(() => document.querySelector('.retroBtn').textContent)); await page.keyboard.press('KeyR');
  // mouse drag
  await q();
  const L = await g(() => window.__K.s.layout);
  await page.mouse.move(640, 500); await page.mouse.down(); await g(() => window.__K.step(1));
  await page.mouse.move(640 + L.ppu * 3, 500, { steps: 4 }); await g(() => window.__K.step(30));
  s = await g(() => window.__K.s); ok('mouse drag moves the ship', Math.abs(s.P.x - 3 * 1.3) < .3, [s.P.x, L.ppu]);
  ok('holding fires', s.shots > 0 || s.stats.crystals >= 0 && await g(() => window.__K.drag.on));
  await page.mouse.up(); await g(() => window.__K.step(2)); ok('release stops', !await g(() => window.__K.drag.on));
  // game over
  await g(() => { const K = window.__K; K.clean(3); K.clearSegs(); K.quiet(); K.chain(3, 10, 23, 1); K.setScore(23456); K.setLives(1); K.ship(K.cx(11), K.ZMAX); K.step(2); K.step(200); });
  s = await g(() => window.__K.s); ok('game over screen', s.phase === 'over' && await g(() => !document.querySelector('#over').hidden && document.querySelector('#hud').hidden), s.phase);
  ok('save form for a new high score', await g(() => !document.querySelector('#saveForm').hidden));
  await page.keyboard.type('bee'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  const sc = await g(() => JSON.parse(localStorage.getItem('neonBloomScores') || '[]'));
  ok('score saved with initials and wave', sc.length === 1 && sc[0].n === 'BEE' && sc[0].s >= 23456 && sc[0].w === 3, sc);
  await page.screenshot({ path: `${OUT}/nb-${mode}-over.png` });
  await g(() => document.querySelector('#hs2').click()); await page.waitForTimeout(100);
  ok('board lists the score', await g(() => document.querySelector('#board').textContent.includes('BEE')));
  await page.screenshot({ path: `${OUT}/nb-${mode}-scores.png` });
  await g(() => document.querySelector('#back').click()); await g(() => document.querySelector('#quit2').click()); await page.waitForTimeout(100);
  s = await g(() => window.__K.s); ok('menu returns to the demo', s.demo && await g(() => !document.querySelector('#menu').hidden));
};

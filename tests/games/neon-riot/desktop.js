module.exports = async (page, mode, OUT, t) => {
  const g = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const run = n => g(n => window.__K.run(n, 1 / 60, 30), n);
  const S = () => g(() => window.__K.s);
  const fresh = (x = 0, z = 0, keep = true) => g(([x, z, keep]) => { const K = window.__K; K.clear(); K.setPhase('play'); K.setLives(3); if (keep) { const h = K.addFoe('hive', 16.1, 11.1); h.spawn = 1e9; h.hp = 1e9; h.vx = h.vz = 0; h.ct = 1e9; h.hd = 0; window.__keepH = h; } K.place(x, z); Object.assign(K.P(), { bombs: 1, pw: '', pwT: 0, shield: 0, cd: 0 }); for (const k in K.keys) K.keys[k] = false; }, [x, z, keep]);
  const hold = async (key, n) => { await page.keyboard.down(key); await run(n); await page.keyboard.up(key); };
  await page.click('#start'); await page.waitForTimeout(300);
  await run(60);
  // movement
  await fresh(); await hold('KeyD', 30); let s = await S(); ok('moveRight', s.P.x > 2.5, s.P);
  await fresh(); await hold('KeyW', 30); s = await S(); ok('moveUp', s.P.z < -2.5, s.P);
  // shooting in 8 directions
  await fresh(); await page.keyboard.down('ArrowUp'); await run(6); let sh = await g(() => window.__K.s.shots); let dir = await g(() => ({ ax: window.__K.P().ax, az: window.__K.P().az })); await page.keyboard.up('ArrowUp');
  ok('shootUp', sh > 0 && dir.az < -.9, { sh, dir });
  await fresh(); await page.keyboard.down('ArrowRight'); await page.keyboard.down('ArrowDown'); await run(6); dir = await g(() => ({ ax: window.__K.P().ax, az: window.__K.P().az })); await page.keyboard.up('ArrowRight'); await page.keyboard.up('ArrowDown');
  ok('shootDiagonal', dir.ax > .6 && dir.az > .6, dir);
  // swarmer dies, scores
  await fresh(); let sc0 = (await S()).score; await g(() => window.__K.addFoe('swarm', 0, -6)); await hold('ArrowUp', 30); s = await S();
  ok('swarmKill', !s.kinds.swarm && s.score - sc0 >= 100, s);
  // brute is pushed, not hurt
  await fresh(); await g(() => window.__K.addFoe('brute', 0, -5)); await hold('ArrowUp', 40); s = await S(); let bz = await g(() => window.__K.foes().find(f => f.type === 'brute')?.z);
  ok('brutePushed', s.kinds.brute === 1 && bz < -5.5, { s, bz });
  // hive takes four hits, then 500
  await fresh(); sc0 = (await S()).score; await g(() => { const f = window.__K.addFoe('hive', 6, 0); f.spawn = 99; }); await page.keyboard.down('ArrowRight'); await run(3); let mid = await S(); await run(40); await page.keyboard.up('ArrowRight'); s = await S();
  ok('hiveHp', mid.kinds.hive === 2 && s.kinds.hive === 1 && s.score - sc0 >= 500, { mid, s });
  // contact, arc posts and orbs kill
  await fresh(); await g(() => window.__K.addFoe('swarm', .7, 0)); await run(2); s = await S(); ok('swarmContact', s.P.st === 'dead', s.P);
  await run(120); s = await S(); ok('respawn', s.P.st === 'live' && s.P.inv > 0, s.P);
  await fresh(); await g(() => window.__K.addSpark(1.5, 0)); await hold('KeyD', 20); s = await S(); ok('sparkDeath', s.P.st === 'dead', s.P); await run(120);
  await fresh(); await g(() => window.__K.addOrb(-4, 0, 9, 0)); await run(40); s = await S(); ok('orbDeath', s.P.st === 'dead', s.P); await run(120);
  // respawn pushes nearby robots away from the centre
  await fresh(); await g(() => { window.__K.addFoe('brute', 1.2, 1.2); window.__K.addFoe('swarm', -.7, 0); }); await run(2); await run(115);
  let fd = await g(() => window.__K.foes().map(f => Math.hypot(f.x, f.z))); s = await S(); ok('respawnClears', s.P.st === 'live' && fd.every(d => d > 4), { fd, P: s.P });
  // lancer fires orbs
  await fresh(-12, 0); await g(() => { const f = window.__K.addFoe('lancer', 6, 0); f.fire = .1; }); await run(20); s = await S(); ok('lancerFires', s.orbs > 0, s);
  // crew rescues climb 1000, 2000
  await fresh(); await g(() => window.__K.setLives(3)); sc0 = (await S()).score; await g(() => { window.__K.addCrew(.4, 0); }); await run(2); let sc1 = (await S()).score;
  await g(() => { window.__K.addCrew(.4, 0); }); await run(2); let sc2 = (await S()).score;
  ok('rescueClimbs', sc1 - sc0 >= 1000 && sc2 - sc1 >= 2000, { sc0, sc1, sc2 });
  // snatcher turns crew into a husk; brutes crush crew
  await fresh(-12, -8); await g(() => { const c = window.__K.addCrew(6, 6); c.ct = 99; c.hd = 0; window.__K.addFoe('snatch', 7, 6); }); await run(90); s = await S();
  ok('snatchTurns', s.crew === 0 && s.kinds.husk === 1, s);
  await fresh(-12, -8); let lost0 = (await S()).stats.lost; await g(() => { const c = window.__K.addCrew(6, 6); c.ct = 99; const b = window.__K.addFoe('brute', 6.4, 6); b.ct = 99; b.hd = Math.PI; }); await run(40); s = await S();
  ok('bruteCrushes', s.crew === 0 && s.stats.lost === lost0 + 1, s);
  // swarmers burn out on arc posts
  await fresh(-12, -8); await g(() => { window.__K.addSpark(3, 3); window.__K.addFoe('swarm', 3.4, 3); window.__K.addFoe('hive', 12, 8).spawn = 99; }); await run(10); s = await S(); ok('sparkBurnsSwarm', !s.kinds.swarm && s.sparks === 1, s);
  // pickups
  await fresh(); await g(() => window.__K.addPick('spread', .6, 0)); await run(3); await page.keyboard.down('ArrowUp'); await run(2); sh = await g(() => window.__K.s.shots); await page.keyboard.up('ArrowUp'); s = await S();
  ok('spread', s.P.pw === 'spread' && sh === 3, { sh, P: s.P });
  await fresh(); await page.keyboard.down('ArrowUp'); await run(30); const base = await g(() => window.__K.s.shots); await page.keyboard.up('ArrowUp'); await run(40);
  await fresh(); await g(() => window.__K.addPick('rapid', .6, 0)); await run(3); await page.keyboard.down('ArrowUp'); await run(30); sh = await g(() => window.__K.s.shots); await page.keyboard.up('ArrowUp'); s = await S();
  ok('rapid', s.P.pw === 'rapid' && sh >= base + 2, { sh, base, P: s.P });
  await fresh(); await g(() => window.__K.addPick('shield', .6, 0)); await run(3); await g(() => { window.__K.addFoe('swarm', .8, 0); window.__K.addOrb(-3, 0, 9, 0); window.__K.addFoe('hive', 12, 8).spawn = 99; }); await run(30); s = await S();
  ok('shield', s.P.st === 'live' && s.P.shield > 0 && !s.kinds.swarm && s.orbs === 0, s);
  await fresh(); await g(() => window.__K.addPick('bomb', .6, 0)); await run(3); s = await S(); ok('bombPickup', s.P.bombs === 2, s.P);
  // the pulse bomb: Space and right-click
  await fresh(); await g(() => { for (let i = 0; i < 6; i++) window.__K.addFoe('swarm', Math.cos(i) * 4, Math.sin(i) * 4); window.__K.addFoe('brute', 0, 5); window.__K.addFoe('hive', 15, 10).spawn = 99; }); await page.keyboard.press('Space'); await run(40); s = await S();
  ok('bombSpace', !s.kinds.swarm && s.kinds.brute === 1 && s.P.bombs === 0 && s.P.st === 'live', s);
  await fresh(); await g(() => { for (let i = 0; i < 4; i++) window.__K.addFoe('swarm', Math.cos(i) * 4, Math.sin(i) * 4); window.__K.addFoe('hive', 15, 10).spawn = 99; });
  await page.mouse.click(640, 400, { button: 'right' }); await run(40); s = await S(); ok('bombRightClick', !s.kinds.swarm && s.P.bombs === 0, s);
  // mouse: hold to fire toward the pointer
  await fresh(); const pt = await g(() => { const v = new THREE.Vector3(8, .5, 0).project(window.__cam()); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  await page.mouse.move(pt[0], pt[1]); await page.mouse.down(); await run(8); dir = await g(() => ({ ax: window.__K.P().ax, az: window.__K.P().az, sh: window.__K.s.shots })); await page.mouse.up();
  ok('mouseAim', dir.ax > .95 && dir.sh > 0, dir);
  // wave clear moves on, and every fifth wave changes the arena colour
  await g(() => { const K = window.__K; K.setWave(5); K.clear(); K.setPhase('play'); K.place(0, 0); K.addFoe('brute', 8, 8); K.addFoe('swarm', 0, -9); }); await hold('ArrowUp', 40); await run(120); s = await S();
  let fc = await g(() => window.__fence());
  ok('waveClear', s.wave === 6 && s.phase === 'play' && s.kinds.swarm > 0, s);
  ok('themeChange', fc === '3dffa0', fc);
  // extra life
  await fresh(); await g(() => { window.__K.setLives(2); window.__K.setScore(49500); window.__K.addCrew(.4, 0); }); await run(3); s = await S(); ok('extraLife', s.lives === 3, s);
  // keys: pause, retro, mute
  await page.keyboard.press('KeyP'); let pz = await g(() => ({ p: window.__K.s.paused, ov: !document.querySelector('#pause').hidden })); await page.keyboard.press('KeyP');
  ok('pauseKey', pz.p && pz.ov && !(await g(() => window.__K.s.paused)), pz);
  let r0 = await g(() => window.__K.retro); await page.keyboard.press('KeyR'); let r1 = await g(() => window.__K.retro); await page.keyboard.press('KeyR'); ok('retroToggle', r0 !== r1, { r0, r1 });
  await page.keyboard.press('KeyM'); let mt = await g(() => document.querySelector('#mute').textContent); await page.keyboard.press('KeyM'); ok('mute', mt === 'Sound off', mt);
  // controller: left stick moves, right stick fires, A bombs, Start pauses
  await g(() => { window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.__pad] }); });
  const pad = (axes, btn) => g(([axes, btn]) => { const p = window.__pad; p.axes = axes; p.buttons.forEach((b, i) => { b.pressed = btn.includes(i); b.value = b.pressed ? 1 : 0; }); window.__poll(); }, [axes, btn]);
  await fresh(); await pad([1, 0, 0, 0], []); await run(30); s = await S(); ok('padMove', s.P.x > 2.5, s.P);
  await fresh(); await pad([0, 0, 0, -1], []); await run(6); dir = await g(() => ({ az: window.__K.P().az, sh: window.__K.s.shots })); ok('padAimFire', dir.az < -.9 && dir.sh > 0, dir);
  await fresh(); await pad([0, 0, 0, 0], []); await g(() => { window.__K.addFoe('swarm', 3, 3); window.__K.addFoe('hive', 15, 10).spawn = 99; }); await pad([0, 0, 0, 0], [0]); await run(40); s = await S(); ok('padBomb', s.P.bombs === 0 && !s.kinds.swarm, s);
  await pad([0, 0, 0, 0], []); await pad([0, 0, 0, 0], [9]); let pp = await g(() => window.__K.s.paused); await pad([0, 0, 0, 0], []); await pad([0, 0, 0, 0], [9]); let pp2 = await g(() => window.__K.s.paused); await pad([0, 0, 0, 0], []);
  ok('padPause', pp && !pp2, { pp, pp2 });
  ok('padHint', await g(() => !document.querySelector('#gkeys').hidden));
  await page.screenshot({ path: `${OUT}/nr-${mode}-input.png` });
  // game over and the board
  await fresh(); await g(() => { window.__K.setLives(1); window.__K.setScore(12345); window.__K.addFoe('swarm', .7, 0); }); await run(130);
  s = await S(); const ov = await g(() => !document.querySelector('#over').hidden && !document.querySelector('#saveForm').hidden);
  ok('gameOver', s.phase === 'over' && ov, s);
  await page.fill('#nameIn', 'nrt'); await page.click('#saveForm button');
  const board = await g(() => document.querySelector('#board').textContent); ok('boardSaved', /NRT/.test(board) && /12,345/.test(board), board.slice(0, 120));
  // Start on the controller begins a game from the menu
  await page.click('#back'); await page.click('#quit2'); await pad([0, 0, 0, 0], []); await pad([0, 0, 0, 0], [9]); await pad([0, 0, 0, 0], []);
  s = await S(); ok('padStart', !s.demo && s.phase === 'play' && s.wave === 1, s);
};

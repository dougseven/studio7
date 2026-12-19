module.exports = async (page, mode, OUT, t) => {
  const g = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const run = n => g(n => window.__K.run(n, 1 / 60, 30), n);
  const S = () => g(() => window.__K.s);
  await page.screenshot({ path: `${OUT}/nh-${mode}-menu.png` });
  const rot = await g(() => !document.querySelector('#rot').hidden);
  ok('rotateHint', mode === 'iphone' ? rot : !rot, { rot });
  await page.tap('#start'); await page.waitForTimeout(300); await run(60);
  await page.screenshot({ path: `${OUT}/nh-${mode}-play.png` });
  const lay = await g(() => {
    const cam = window.__cam(), K = window.__K, s = K.s, sp = (x, y) => { const v = new THREE.Vector3(...window.__vis(x, y)).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
    const r = id => { const e = document.querySelector(id).getBoundingClientRect(); return { x0: e.left, x1: e.right, y0: e.top, y1: e.bottom }; };
    const cols = []; for (let i = -20; i <= 20; i++) { const x = s.camX + i / 20 * s.viewHalf; const [gx, gy] = sp(x, 0), [cx, cy] = sp(x, 12); cols.push({ x: gx, ground: gy, ceil: cy }); }
    const ship = [1, -1].map(f => sp(s.camX - f * s.viewHalf * .36, 6)[0]);
    return { cols, ship, center: cols[20], stick: r('#stick'), fire: r('#fB'), nova: r('#bB'), scan: r('#scan'), hud: r('#hud'), top: r('.top'), W: innerWidth, H: innerHeight, layout: s.layout };
  });
  const C = lay.center;
  ok('bandOnScreen', C.ceil >= lay.scan.y1 - 2 && C.ground <= lay.H - 2 && C.ceil > 0, { C, scan: lay.scan, H: lay.H });
  const roomy = lay.layout.bottom > 20;
  const hitsBand = rc => lay.cols.some(c => c.x > rc.x0 && c.x < rc.x1 && c.ceil < rc.y1 && c.ground > rc.y0 + 4);
  if (roomy) ok('controlsClear', !hitsBand(lay.stick) && !hitsBand(lay.fire) && !hitsBand(lay.nova), lay);
  else ok('shipZoneClear', lay.ship.every(x => [lay.stick, lay.fire, lay.nova].every(rc => x + 30 < rc.x0 || x - 30 > rc.x1)), { ship: lay.ship, stick: lay.stick, fire: lay.fire, nova: lay.nova });
  ok('hudClear', lay.hud.y1 <= C.ceil + 2 || lay.hud.x1 < lay.cols.find(c => c.ceil < lay.hud.y1)?.x, { hud: lay.hud, C });
  console.log('LAYOUT', JSON.stringify({ W: lay.W, H: lay.H, viewHalf: lay.layout.viewHalf, bottom: Math.round(lay.layout.bottom), groundY: Math.round(C.ground), ceilY: Math.round(C.ceil), scanBottom: Math.round(lay.scan.y1), ship: lay.ship.map(Math.round) }));
  const cdp = await page.context().newCDPSession(page);
  const c = r => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], [lx, ly] = c(lay.stick), [fx, fy] = c(lay.fire), rad = (lay.stick.x1 - lay.stick.x0) * .4;
  await g(() => { const K = window.__K; K.clear(); K.setQueue(['harv']); K.setSpawnT(1e9); K.setPhase('play'); K.setLives(3); K.setWaveT(-999); K.place(75, 6, -1); });
  // stick right and up while holding fire
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx, y: ly, id: 1 }, { x: fx, y: fy, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad * .8, y: ly - rad * .6, id: 1 }, { x: fx, y: fy, id: 2 }] });
  await page.waitForFunction(() => window.__K.tb.mx > .5 && window.__K.tb.my > .3 && window.__K.tb.fire, null, { timeout: 10000 }); await run(25); let s = await S();
  ok('stickAndFire', s.P.face === 1 && s.P.vx > 5 && s.P.y > 7 && s.beams > 0, { P: s.P, beams: s.beams });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx - rad, y: ly + rad * .5, id: 1 }, { x: fx, y: fy, id: 2 }] });
  await page.waitForFunction(() => window.__K.tb.mx < -.5 && window.__K.tb.my < -.3, null, { timeout: 10000 }); await run(25); s = await S();
  ok('stickFollows', s.P.face === -1 && s.P.vy < 0, s.P);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => !window.__K.tb.fire && window.__K.tb.mx === 0, null, { timeout: 10000 }); await run(30); s = await S();
  ok('release', s.beams === 0, s);
  await g(() => { const K = window.__K, X = K.P().x; K.P().bombs = 1; K.addFoe('raider', X + 5, 9); K.addFoe('raider', X - 5, 3); });
  const [bx, by] = c(lay.nova); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bx, y: by, id: 3 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.__K.s.P.bombs === 0, null, { timeout: 10000 }); await run(5); s = await S(); const dis = await g(() => document.querySelector('#bB').disabled);
  ok('novaButton', s.P.bombs === 0 && !s.kinds.raider && dis, { s, dis });
  await g(() => { const K = window.__K; K.startWave(4); window.__bot = true; K.run(60 * 8, 1 / 60, 30); window.__bot = false; });
  await page.screenshot({ path: `${OUT}/nh-${mode}-action.png` });
};

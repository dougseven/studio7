module.exports = async (page, mode, OUT, t) => {
  const E = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const S = () => E(() => window.__K.s);
  const step = n => E(n => window.__K.step(n), n);
  ok('touchHints', await E(() => !document.querySelector('#tkeys').hidden && document.querySelector('#kkeys').hidden));
  await page.tap('#start'); await page.waitForTimeout(300); await step(100);
  const lay = await E(() => {
    const cam = window.__camera, sp = (x, y) => { const v = new THREE.Vector3(x, y, .6).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
    const r = id => { const e = document.querySelector(id).getBoundingClientRect(); return { x0: e.left, x1: e.right, y0: e.top, y1: e.bottom }; };
    const s = window.__K.s, L = s.layout;
    const tl = sp(-6.5, .5 + 2), br = sp(6.5, -14.5), surfL = sp(-6.5, -.5);
    return { tl, br, surfL, stick: r('#stick'), fire: r('#fB'), hud: r('#hud'), top: r('.top'), W: innerWidth, H: innerHeight, L, vis: !document.querySelector('#pad').hidden };
  });
  console.log('LAYOUT', JSON.stringify({ W: lay.W, H: lay.H, k: lay.L.k, follow: lay.L.follow, field: [lay.tl, lay.br].map(p => p.map(Math.round)), stick: lay.stick, fire: lay.fire }));
  ok('controlsVisible', lay.vis && lay.stick.x1 > lay.stick.x0 && lay.fire.x1 > lay.fire.x0);
  ok('controlsApart', lay.stick.x1 + 20 < lay.fire.x0, lay);
  const fx0 = lay.tl[0], fx1 = lay.br[0], fy1 = lay.L.follow ? lay.H : lay.br[1];
  const over = rc => rc.x1 > fx0 + 2 && rc.x0 < fx1 - 2 && rc.y0 < fy1 - 2;
  ok('controlsClearOfField', !over(lay.stick) && !over(lay.fire), { fx0, fx1, fy1, stick: lay.stick, fire: lay.fire });
  ok('fieldOnScreen', fx0 >= -1 && fx1 <= lay.W + 1 && (lay.L.follow || (lay.br[1] <= lay.H && lay.surfL[1] > 0)), { tl: lay.tl, br: lay.br });
  ok('cellsBigEnough', lay.L.k >= 23, lay.L.k);
  ok('hudClearOfGround', lay.hud.y1 <= lay.surfL[1] + 2 || lay.hud.x1 <= fx0 + 2 || lay.L.follow, { hud: lay.hud, surf: lay.surfL, fx0 });
  // pad steering and the fire button
  await E(() => { const K = window.__K; K.clean(1); K.keepFoes(1); K.rocksAt([]); K.digLine(2, 6, 8, 6); K.place(2, 6, 1); K.placeFoe(0, 5, 6); K.foes[0].wait = 1e9; });
  const cdp = await page.context().newCDPSession(page);
  const c = r => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], [lx, ly] = c(lay.stick), [fx, fy] = c(lay.fire), rad = (lay.stick.x1 - lay.stick.x0) * .4;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx, y: ly, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad, y: ly + rad * .2, id: 1 }] });
  await page.waitForFunction(() => window.__K.tb.dir === 0, null, { timeout: 10000 }); await step(10);
  let s = await S(); ok('padRight', s.P.face === 0 && s.P.x > 2, s.P);
  ok('knobFollows', await E(() => document.querySelector('#stick .knob').style.transform.includes('translate(')));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx, y: ly + rad, id: 1 }] });
  await page.waitForFunction(() => window.__K.tb.dir === 1, null, { timeout: 10000 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.__K.tb.dir === -1, null, { timeout: 10000 });
  ok('release', await E(() => document.querySelector('#stick .knob').style.transform === ''));
  await E(() => { const K = window.__K; K.place(2, 6, 0); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fx, y: fy, id: 2 }] });
  await page.waitForFunction(() => window.__K.tb.fire, null, { timeout: 10000 }); await step(40);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => !window.__K.tb.fire, null, { timeout: 10000 });
  s = await S(); ok('fireHoldShatters', !s.foes[0].alive && s.stats.beaten === 1, s.foes[0]);
  // a stretch of the demo driver, for a screenshot
  await E(() => { const K = window.__K; K.setupLevel(2); K.bot(true); K.run(60 * 14); K.bot(false); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/dg-${mode}-touch.png` });
};

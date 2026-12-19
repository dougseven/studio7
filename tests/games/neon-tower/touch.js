module.exports = async (page, mode, OUT, t) => {
  const E = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const S = () => E(() => window.__K.s);
  const step = n => E(n => window.__K.step(n), n);
  ok('touchHints', await E(() => !document.querySelector('#tkeys').hidden && document.querySelector('#kkeys').hidden));
  await page.tap('#start'); await page.waitForTimeout(300);
  await E(() => { window.__hold = true; const K = window.__K; K.go(1); K.quiet(); K.step(2); });
  const lay = await E(() => {
    const cam = window.__camera, sp = (x, y) => { const v = new THREE.Vector3(x, y, .4).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
    const r = id => { const e = document.querySelector(id).getBoundingClientRect(); return { x0: e.left, x1: e.right, y0: e.top, y1: e.bottom }; };
    const L = window.__K.s.layout;
    return { tl: sp(-8.7, 19.4), br: sp(8.7, -.4), hudCorner: sp(-8, 16.9), topCorner: sp(8, 16.8), stick: r('#stick'), jump: r('#jB'), pulse: r('#pB'), hud: r('#hud'), top: r('.top'), W: innerWidth, H: innerHeight, L, vis: !document.querySelector('#pad').hidden };
  });
  console.log('LAYOUT', JSON.stringify({ W: lay.W, H: lay.H, k: lay.L.k, follow: lay.L.follow, tower: [lay.tl, lay.br].map(p => p.map(Math.round)), stick: lay.stick, jump: lay.jump, pulse: lay.pulse }));
  ok('controlsVisible', lay.vis && lay.stick.x1 > lay.stick.x0 && lay.jump.x1 > lay.jump.x0 && lay.pulse.x1 > lay.pulse.x0);
  const apart = (a, b) => a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
  ok('buttonsApart', apart(lay.stick, lay.jump) && apart(lay.stick, lay.pulse) && apart(lay.jump, lay.pulse), lay);
  ok('buttonsOnScreen', [lay.stick, lay.jump, lay.pulse].every(r => r.x0 >= 0 && r.y0 >= 0 && r.x1 <= lay.W && r.y1 <= lay.H), lay);
  const fx0 = lay.tl[0], fx1 = lay.br[0], fy1 = lay.L.follow ? lay.H : lay.br[1];
  const over = rc => rc.x1 > fx0 + 2 && rc.x0 < fx1 - 2 && rc.y0 < fy1 - 2;
  ok('controlsClearOfTower', !over(lay.stick) && !over(lay.jump) && !over(lay.pulse), { fx0, fx1, fy1 });
  ok('towerOnScreen', fx0 >= -1 && fx1 <= lay.W + 1 && (lay.L.follow || (lay.tl[1] >= 0 && lay.br[1] <= lay.H)), { tl: lay.tl, br: lay.br });
  ok('bigEnough', lay.L.k >= 19, lay.L.k);
  ok('hudClear', lay.L.follow || lay.hud.y1 <= lay.hudCorner[1] + 2 || lay.hud.x1 <= fx0, { hud: lay.hud, c: lay.hudCorner });
  ok('topButtonsClear', lay.L.follow || lay.top.y1 <= lay.topCorner[1] + 2 || lay.top.x0 >= fx1, { top: lay.top, c: lay.topCorner });
  const cdp = await page.context().newCDPSession(page);
  const c = r => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], [lx, ly] = c(lay.stick), [jx, jy] = c(lay.jump), [px, py] = c(lay.pulse), rad = (lay.stick.x1 - lay.stick.x0) * .4;
  /* walk right with the stick */
  await E(() => { const K = window.__K; K.put(0, -3); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx, y: ly, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad, y: ly + rad * .1, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad + 1, y: ly + rad * .1, id: 1 }] });
  await page.waitForFunction(() => window.__K.tb.x === 1, null, { timeout: 10000 }); await step(30);
  let s = await S(); ok('stickWalks', s.P.face === 1 && s.P.x > -1.6, s.P);
  ok('knobFollows', await E(() => document.querySelector('#stick .knob').style.transform.includes('translate(')));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.__K.tb.x === 0, null, { timeout: 10000 });
  /* climb with the stick */
  await E(() => { const K = window.__K; K.put(0, -1.5); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx, y: ly, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx, y: ly - rad, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + 1, y: ly - rad - 1, id: 1 }] });
  await page.waitForFunction(() => window.__K.tb.y === 1, null, { timeout: 10000 }); await step(80);
  s = await S(); ok('stickClimbs', s.P.b === 1 && s.P.st === 'ground', s.P);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.__K.tb.y === 0, null, { timeout: 10000 });
  /* jump */
  await E(() => { const K = window.__K; K.put(0, -3); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jx, y: jy, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await step(8); s = await S(); ok('jumpButton', s.P.st === 'air', s.P);
  await step(60);
  /* pulse */
  await E(() => { const K = window.__K; K.put(0, -3); K.Pr.face = 1; K.Pr.pulseCD = 0; K.drum(0, -1.8, -1); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: px, y: py, id: 3 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await step(2); s = await S(); ok('pulseButton', s.drums.length === 0 && s.P.pulseCD > 2.5, { d: s.drums, cd: s.P.pulseCD });
  ok('pulseButtonShowsCharge', +(await E(() => document.querySelector('#pB').style.getPropertyValue('--ch'))) < .2);
  /* jump and pulse while walking (two fingers) */
  await E(() => { const K = window.__K; K.put(0, -3); K.Pr.pulseCD = 0; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx, y: ly, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad, y: ly, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad + 1, y: ly, id: 1 }] });
  await page.waitForFunction(() => window.__K.tb.x === 1, null, { timeout: 10000 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx + rad + 1, y: ly, id: 1 }, { x: jx, y: jy, id: 2 }] });
  await step(10); s = await S(); ok('jumpWhileWalking', s.P.st === 'air' && s.P.x > -2.6, s.P);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  /* the camera keeps you in view high up the tower */
  await E(() => { const K = window.__K; K.put(6, 1); K.run(90, 1 / 60, 1); });
  const hv = await E(() => { const cam = window.__camera, P = window.__K.Pr, v = new THREE.Vector3(P.x, P.y + .5, 0).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  ok('heroInViewAtTop', hv[1] > 0 && hv[1] < lay.H && hv[0] > 0 && hv[0] < lay.W, hv);
  await E(() => { const K = window.__K; K.put(0, -5); K.run(90, 1 / 60, 1); });
  const hv2 = await E(() => { const cam = window.__camera, P = window.__K.Pr, v = new THREE.Vector3(P.x, P.y, 0).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  ok('heroInViewAtBottom', hv2[1] > 0 && hv2[1] < lay.H, hv2);
  /* the pilot plays a stretch for a screenshot */
  const st = { iphone: 1, iphoneL: 2, ipad: 3 }[mode] || 1;
  await E(st => { const K = window.__K; K.go(st); K.BOT.skill = .8; K.bot(true); K.run(60 * 7); K.bot(false); K.noMsg(); }, st);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/nt-${mode}-touch.png` });
};

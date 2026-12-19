module.exports = async (page, mode, OUT, t) => {
  const E = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const S = () => E(() => window.__K.s);
  ok('touchHints', await E(() => !document.querySelector('#tkeys').hidden && document.querySelector('#kkeys').hidden));
  await E(() => { window.__hold = true; });
  await page.tap('#start'); await page.waitForTimeout(300);
  await E(() => window.__K.step(5));
  const lay = await E(() => {
    const r = id => { const e = document.querySelector(id).getBoundingClientRect(); return { x0: e.left, x1: e.right, y0: e.top, y1: e.bottom }; };
    const L = window.__K.s.layout;
    return { stick: r('#stick'), fire: r('#fB'), hud: r('#hud'), top: r('.top'), W: innerWidth, H: innerHeight, L, vis: !document.querySelector('#pad').hidden };
  });
  const L = lay.L, area = { x0: L.cx - L.hw - 22, x1: L.cx + L.hw + 22, y0: L.cy - L.hh - 22, y1: L.cy + L.hh + 22 };
  console.log('LAYOUT', JSON.stringify({ W: lay.W, H: lay.H, area: Object.values(area).map(Math.round), stick: lay.stick, fire: lay.fire, hud: lay.hud }));
  ok('controlsVisible', lay.vis && lay.stick.x1 > lay.stick.x0 && lay.fire.x1 > lay.fire.x0);
  ok('controlsApart', lay.stick.x1 + 20 < lay.fire.x0, lay);
  const over = (a, b) => a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;
  ok('crosshairNeverUnderControls', !over(area, lay.stick) && !over(area, lay.fire), { area, stick: lay.stick, fire: lay.fire });
  ok('crosshairNeverUnderHud', !over(area, lay.hud) && !over(area, lay.top), { area, hud: lay.hud, top: lay.top });
  ok('areaBigEnough', L.hw > 100 && L.hh > 70, L);
  const cdp = await page.context().newCDPSession(page);
  const c = r => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], [lx, ly] = c(lay.stick), [fx, fy] = c(lay.fire), rad = (lay.stick.x1 - lay.stick.x0) * .4;
  await E(() => window.__K.clean(1, 0));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx, y: ly, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad, y: ly - rad * .3, id: 1 }] });
  await page.waitForFunction(() => window.__K.tb.on && window.__K.tb.x > .5, null, { timeout: 10000 }); await E(() => window.__K.step(2));
  let s = await S(); ok('stickAimsRightAndUp', s.aim.x > .7 && s.aim.y > .15, s.aim);
  ok('knobFollows', await E(() => document.querySelector('#stick .knob').style.transform.includes('translate(')));
  // fire while steering (two fingers)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx + rad, y: ly - rad * .3, id: 1 }, { x: fx, y: fy, id: 2 }] });
  await page.waitForFunction(() => window.__K.tb.fire, null, { timeout: 10000 }); await E(() => window.__K.step(20));
  s = await S(); ok('fireButtonFires', s.shots > 0, s.shots);
  ok('fireButtonLights', await E(() => document.querySelector('#fB').classList.contains('on')));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => !window.__K.tb.on && !window.__K.tb.fire, null, { timeout: 10000 });
  await E(() => window.__K.step(30));
  s = await S(); ok('releaseRecentres', Math.abs(s.aim.x) < .02 && Math.abs(s.aim.y) < .02, s.aim);
  ok('knobResets', await E(() => document.querySelector('#stick .knob').style.transform === ''));
  // the crosshair tracks a target in each phase on this screen
  for (const st of [0, 1, 2]) {
    await E(st => { const K = window.__K; K.clean(1, st); K.noMsg(); if (st === 0) { K.run(60 * 5); } else K.run(60 * 3); }, st);
    await page.screenshot({ path: `${OUT}/gd-${mode}-touch${st}.png` });
  }
  await page.tap('#pauseBtn'); s = await S(); ok('pauseButton', s.paused);
  await page.tap('#resume'); s = await S(); ok('resume', !s.paused);
};

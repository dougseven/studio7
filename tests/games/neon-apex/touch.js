module.exports = async (page, mode, OUT, t) => {
  const E = (f, a) => page.evaluate(f, a);
  const R = {};
  const ok = t.ok;
  ok('touchHints', await E(() => !document.querySelector('#tkeys').hidden && document.querySelector('#kkeys').hidden));
  await page.tap('#start'); await page.waitForTimeout(300);
  await E(() => window.__K.step(200));
  await page.screenshot({ path: `${OUT}/na-${mode}-play.png` });
  const box = sel => E(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, sel);
  const L = await E(() => window.__K.s.layout);
  const wheel = await box('#wheel'), gas = await box('#gB'), brk = await box('#kB'), hud = await box('#hud'), clk = await box('#clock'), mini = await box('#mini'), top = await box('.top');
  console.log('layout', JSON.stringify(L), 'wheel', JSON.stringify(wheel), 'gas', JSON.stringify(gas), 'clock', JSON.stringify(clk), 'mini', JSON.stringify(mini));
  ok('controlsVisible', wheel.w > 100 && gas.w > 60 && brk.w > 40 && wheel.b <= L.h && gas.r <= L.w);
  const over = (a, b) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  ok('controlsApart', !over(wheel, gas) && !over(wheel, brk) && !over(gas, brk));
  ok('hudClear', !over(hud, clk) && !over(clk, top) && !over(mini, top) && !over(clk, mini) && !over(hud, top), { hud, clk, top, mini });
  /* the car sits above the controls */
  const cy = await E(() => { const K = window.__K, g = K.P().car.g, v = g.position.clone(); v.y += .6; v.project(window.__camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  console.log('car on screen', cy.map(Math.round));
  ok('carAboveControls', cy[1] < Math.min(wheel.y, gas.y) - 10 && cy[1] > 0, { cy, wheel, gas });
  // gas and steer
  await E(() => { const K = window.__K; K.place(60, 0, 0); });
  const tap = async (sel, dx = 0, ms = 600) => {
    const b = await box(sel);
    const cdp = await page.context().newCDPSession(page);
    const x = b.x + b.w / 2 + dx, y = b.y + b.h / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await page.waitForTimeout(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // hold gas and steer at the same time with two fingers
  const cdp = await page.context().newCDPSession(page);
  const gx = gas.x + gas.w / 2, gy = gas.y + gas.h / 2, wx = wheel.x + wheel.w / 2, wy = wheel.y + wheel.h / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: gx, y: gy, id: 1 }] });
  await page.waitForTimeout(150); await E(() => window.__K.step(60));
  let s = await E(() => window.__K.s);
  ok('gasButton', s.P.v > 15, s.P);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: gx, y: gy, id: 1 }, { x: wx, y: wy, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: gx, y: gy, id: 1 }, { x: wx + wheel.w * .35, y: wy, id: 2 }] });
  await page.waitForTimeout(150); await E(() => window.__K.step(40));
  s = await E(() => window.__K.s);
  ok('steerAndGas', s.P.d > 1 && s.P.v > 25, s.P);
  ok('knobFollows', await E(() => document.querySelector('.knob').style.transform.includes('translateX')));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(100);
  ok('release', await E(() => window.__K.tb.steer === 0 && !window.__K.tb.gas));
  const v0 = (await E(() => window.__K.s)).P.v;
  { const b = await box('#kB'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.w / 2, y: b.y + b.h / 2, id: 3 }] }); await page.waitForTimeout(150); await E(() => window.__K.step(20)); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  s = await E(() => window.__K.s);
  ok('brakeButton', s.P.v < v0 - 3, [v0, s.P.v]);
  ok('gearHiddenAuto', await E(() => document.querySelector('#sB').hidden));
  await page.screenshot({ path: `${OUT}/na-${mode}-touch.png` });
};

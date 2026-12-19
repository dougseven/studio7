module.exports = async (page, mode, OUT, t) => {
  const g = (f, a) => page.evaluate(f, a);
  const R = {}, ok = t.ok;
  const run = n => g(n => window.__K.run(n, 1 / 60, 30), n);
  const S = () => g(() => window.__K.s);
  await page.screenshot({ path: `${OUT}/nr-${mode}-menu.png` });
  await page.tap('#start'); await page.waitForTimeout(300); await run(90);
  await page.screenshot({ path: `${OUT}/nr-${mode}-play.png` });
  const lay = await g(() => {
    const cam = window.__cam(), K = window.__K, b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
    for (const x of [-K.s.AW, K.s.AW]) for (const z of [-K.s.AH, K.s.AH]) for (const y of [0, .9]) { const v = new THREE.Vector3(x, y, z).project(cam); const px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight; b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.y0 = Math.min(b.y0, py); b.y1 = Math.max(b.y1, py); }
    const r = id => { const e = document.querySelector(id).getBoundingClientRect(); return { x0: e.left, x1: e.right, y0: e.top, y1: e.bottom }; };
    return { arena: b, L: r('#stickL'), Rr: r('#stickR'), B: r('#bB'), hud: r('#hud'), wv: r('#wv'), top: r('.top'), W: innerWidth, H: innerHeight, AW: K.s.AW, AH: K.s.AH };
  });
  const over = (a, b, m = 0) => a.x0 < b.x1 - m && a.x1 > b.x0 + m && a.y0 < b.y1 - m && a.y1 > b.y0 + m;
  const A = lay.arena, inner = { x0: A.x0 + 6, x1: A.x1 - 6, y0: A.y0 + 6, y1: A.y1 - 6 };
  ok('arenaOnScreen', A.x0 >= 0 && A.x1 <= lay.W && A.y0 >= 0 && A.y1 <= lay.H, lay);
  ok('padsClear', !over(inner, lay.L) && !over(inner, lay.Rr) && !over(inner, lay.B), lay);
  const hudBottom = Math.max(lay.hud.y1 - 24, lay.top.y1);
  ok('hudClear', A.y0 >= Math.min(hudBottom, lay.wv.y1) - 4 && !over(inner, lay.top), lay);
  console.log('LAYOUT', JSON.stringify({ W: lay.W, H: lay.H, AW: lay.AW, AH: lay.AH, arena: Object.fromEntries(Object.entries(A).map(([k, v]) => [k, Math.round(v)])) }));
  // both sticks at once: move right with the left, aim up with the right
  const cdp = await page.context().newCDPSession(page);
  const c = r => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], [lx, ly] = c(lay.L), [rx, ry] = c(lay.Rr), rad = (lay.L.x1 - lay.L.x0) * .4;
  await g(() => { const K = window.__K; K.clear(); K.setPhase('play'); K.setLives(3); K.place(0, 0); const h = K.addFoe('hive', K.s.AW - .9, K.s.AH - .9); h.spawn = h.hp = h.ct = 1e9; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lx, y: ly, id: 1 }, { x: rx, y: ry, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx + rad, y: ly, id: 1 }, { x: rx, y: ry - rad, id: 2 }] });
  await page.waitForFunction(() => window.__K.tb.mx > .5 && window.__K.tb.aim, null, { timeout: 10000 }); await run(25); let s = await S(); const tbv = await g(() => ({ ...window.__K.tb }));
  ok('twoSticks', s.P.x > 2 && s.P.az < -.9 && s.shots > 0, { P: s.P, shots: s.shots, tbv });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lx - rad, y: ly + rad * .2, id: 1 }, { x: rx + rad, y: ry + rad, id: 2 }] });
  await page.waitForFunction(() => window.__K.tb.mx < -.5 && window.__K.tb.az > .5, null, { timeout: 10000 }); await run(20); let s2 = await S(); const vx = await g(() => window.__K.P().vx); console.log('DBG', JSON.stringify(await g(() => ({ tb: window.__K.tb, P: window.__K.s.P, st: window.__K.s.phase, paused: window.__K.s.paused }))), JSON.stringify({ lx, ly, rad, rx, ry })); ok('sticksFollow', vx < -6 && s2.P.ax > .5 && s2.P.az > .5, { vx, P: s2.P });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await run(30); const t2 = await g(() => ({ ...window.__K.tb })); s = await S();
  ok('release', t2.mx === 0 && t2.mz === 0 && !t2.aim && s.shots === 0, { t2, shots: s.shots });
  // the bomb button
  await g(() => { const K = window.__K; K.P().bombs = 1; for (let i = 0; i < 4; i++) K.addFoe('swarm', Math.cos(i) * 3 + .5, Math.sin(i) * 3); });
  const [bx, by] = c(lay.B); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bx, y: by, id: 3 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await run(40); s = await S(); const dis = await g(() => document.querySelector('#bB').disabled);
  ok('bombButton', s.P.bombs === 0 && !s.kinds.swarm && dis, { s, dis });
  await g(() => { window.__bot = true; window.__K.run(60 * 6, 1 / 60, 30); window.__bot = false; });
  await page.screenshot({ path: `${OUT}/nr-${mode}-action.png` });
};

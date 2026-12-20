/* Stormydoku's size ladder: you start on 6×6 and every board solved without
   hints moves you up one size, to 12×12; a board solved with hints gives you
   another try at the same size; finishing 12×12 shows the champion screen and
   starts the climb again at 6×6. Also: the ladder survives a reload, "Start
   over" goes back to 6×6, big boards are made ahead of time, a puzzle in
   progress from before the ladder is kept, and 12×12 uses 12 colors.
   Boards are finished with real taps: the test places all but the last
   Stormy, then taps the last square twice. */
const { at1x } = require('../lib/devices');

exports.weight = 6;

exports.run = async ({ browser, device, deviceName, t, out, url }) => {
  const touch = !!device.hasTouch;
  const ctx = await browser.newContext({ ...at1x(device), serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const game = `${url}/games/stormydoku.html`;
  const S = () => page.evaluate(() => {
    const s = window.__stormy, vis = q => !document.querySelector(q).hidden;
    return { n: s.P && s.P.n, solved: s.solved, climb: s.climb, champs: s.champs, prepared: s.prepared, hints: s.hints,
      label: document.querySelector('#rungLabel').textContent,
      rungs: [...document.querySelectorAll('#rungs li')].map(l => l.className === 'now' ? 'N' : l.className === 'done' ? 'd' : '-').join(''),
      newBtn: document.querySelector('#newBtn').textContent, restart: vis('#restart'), win: vis('#win'), champ: vis('#champ'),
      winNew: document.querySelector('#winNew').textContent, winMsg: document.querySelector('#winMsg').textContent };
  });
  const press = async sel => { const l = page.locator(sel); await l.scrollIntoViewIfNeeded(); await (touch ? l.tap() : l.click()); };
  /* place every Stormy but one, then tap the last square twice (✕, then Stormy) */
  const finish = async () => {
    const i = await page.evaluate(() => window.__stormy.nearlySolve());
    const c = page.locator('#board .cell').nth(i);
    await c.scrollIntoViewIfNeeded();
    for (let k = 0; k < 2; k++) { await (touch ? c.tap() : c.click()); await page.waitForTimeout(150); }
  };
  const boardOf = (n, ms = 15000) => page.waitForFunction(n => { const s = window.__stormy; return s && s.P && s.P.n === n && !s.solved; }, n, { timeout: ms }).then(() => true, () => false);
  const cardShown = sel => page.waitForSelector(sel, { state: 'visible', timeout: 8000 }).then(() => true, () => false);

  await page.goto(game);
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__stormy.setView('2d'));   /* the 2D/3D test covers taps on the 3D board */
  let s = await S();
  t.ok('a new player starts on 6×6, at the bottom of the ladder', s.n === 6 && s.climb.n === 6 && s.rungs === 'N------' && /Board 1 of 7.*6×6/.test(s.label) && !s.restart, s);

  /* a board solved without hints moves you up */
  await finish();
  t.ok('solving 6×6 without hints shows the win card', await cardShown('#win'));
  s = await S();
  t.ok('…which offers the next size, 7×7', s.climb.n === 7 && s.winNew === 'Next: 7×7' && /7×7/.test(s.winMsg) && s.rungs[0] === 'd', s);
  await page.screenshot({ path: `${out}/stormydoku-ladder-${deviceName}-win.png` });
  await press('#winNew');
  t.ok('Next starts a 7×7 board', await boardOf(7));
  s = await S();
  t.ok('the ladder marks 6×6 climbed and 7×7 as this board, and offers Start over', s.rungs === 'dN-----' && /Board 2 of 7.*7×7/.test(s.label) && s.restart, s);

  /* the ladder survives a reload */
  await page.reload(); await page.waitForTimeout(1500);
  s = await S();
  t.ok('after a reload you are still on 7×7', s.n === 7 && s.climb.n === 7 && s.rungs === 'dN-----', s);
  await page.evaluate(() => window.__stormy.setView('2d'));

  /* a board solved with hints keeps you at the same size */
  await press('#hint'); await page.waitForTimeout(300);
  await finish();
  t.ok('solving with a hint shows the win card', await cardShown('#win'));
  s = await S();
  t.ok('…but you stay at 7×7, with another 7×7 to try', s.climb.n === 7 && s.winNew === 'Try another 7×7' && /without hints/.test(s.winMsg), s);
  await press('#winNew');
  t.ok('Try another starts a fresh 7×7', await boardOf(7));

  /* Start over */
  await press('#restart');
  await page.waitForTimeout(200);
  const asked = await page.locator('#confirm').isVisible();
  await press('#confirmYes');
  t.ok('Start over asks first, then goes back to 6×6', asked && await boardOf(6) && (await S()).climb.n === 6 && (await S()).rungs === 'N------', await S());

  /* big boards are made ahead of time */
  await page.evaluate(() => window.__stormy.startAt(11));
  t.ok('an 11×11 board appears', await boardOf(11, 20000));
  const readyIn = await page.waitForFunction(() => window.__stormy.prepared.includes(12), null, { timeout: 20000 }).then(() => true, () => false);
  t.ok('while you play 11×11, the 12×12 board is made in the background', readyIn, await S());
  await finish();
  await cardShown('#win');
  const t0 = Date.now();
  await press('#winNew');
  const got12 = await boardOf(12, 20000);
  t.ok('Next: 12×12 appears straight away', got12 && Date.now() - t0 < 3000, { ms: Date.now() - t0 });
  const colors = await page.evaluate(() => { const P = window.__stormy.P; return { pal: P.pal.length, distinct: new Set(P.pal).size, cells: new Set([...document.querySelectorAll('#board .cell')].map(c => c.style.getPropertyValue('--c'))).size }; });
  t.ok('12×12 has 12 patches in 12 different colors', colors.pal === 12 && colors.distinct === 12 && colors.cells === 12, colors);
  const cell = await page.evaluate(() => Math.round(document.querySelector('#board .cell').getBoundingClientRect().width));
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  t.ok('the 12×12 board fits the screen width', fits, { cell });
  await page.screenshot({ path: `${out}/stormydoku-ladder-${deviceName}-12.png` });

  /* the top of the ladder */
  await finish();
  t.ok('finishing 12×12 without hints shows the champion screen', await cardShown('#champ'));
  s = await S();
  t.ok('…instead of the ordinary win card, with the whole ladder climbed', !s.win && s.rungs === 'ddddddd' && s.champs === 1 && s.newBtn === 'Climb again', s);
  const stats = await page.locator('#champStats').textContent();
  t.ok('the champion screen shows the climb: boards, time, hints', /Boards solved\d+/.test(stats) && /Total time\d+:\d\d/.test(stats) && /Hints used\d+/.test(stats), stats);
  const again = page.locator('#champAgain');
  await again.scrollIntoViewIfNeeded();
  const box = await again.boundingBox(), vp = page.viewportSize();
  t.ok('the Climb again button can be reached on this screen', box && box.y >= 0 && box.y + box.height <= vp.height, { box, vp });
  await page.screenshot({ path: `${out}/stormydoku-ladder-${deviceName}-champion.png` });
  t.ok('the climb starts again at 6×6, even before you tap', s.climb.n === 6, s.climb);
  await press('#champAgain');
  t.ok('Climb again from 6×6 starts a 6×6 board', await boardOf(6) && (await S()).rungs === 'N------', await S());
  t.ok('no errors in the page', !errs.length, errs.slice(0, 3));
  await ctx.close();

  /* a player with a puzzle in progress from before the ladder keeps it, and climbs from there */
  if (deviceName === 'desktop') {
    const c1 = await browser.newContext({ serviceWorkers: 'block' });
    const p1 = await c1.newPage();
    await p1.goto(game); await p1.waitForTimeout(1200);
    await p1.evaluate(() => window.__stormy.startAt(8)); await p1.waitForTimeout(500);
    const g = JSON.parse(await p1.evaluate(() => localStorage.stormydokuGame));
    await c1.close();
    g.cells[0] = 1; g.cells[1] = 1;   /* two ✕s, like a game in progress */
    const c2 = await browser.newContext({ serviceWorkers: 'block' });
    await c2.addInitScript(([g]) => {
      if (sessionStorage.seeded) return; sessionStorage.seeded = 1;
      localStorage.stormydoku = JSON.stringify({ n: 8, auto: false, muted: false, best: { 8: 200 }, view: '2d' });   /* the settings as saved before the ladder */
      localStorage.stormydokuGame = JSON.stringify(g);
    }, [g]);
    const p2 = await c2.newPage();
    const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
    await p2.goto(game); await p2.waitForTimeout(1500);
    const m = await p2.evaluate(() => ({ n: window.__stormy.P.n, cells: window.__stormy.cells.slice(0, 2).join(''), climb: window.__stormy.climb, best: document.querySelector('#best').textContent }));
    t.ok('a puzzle in progress from before the ladder is kept, and the climb carries on from its size', m.n === 8 && m.cells === '11' && m.climb.n === 8 && m.best === '3:20', m);
    t.ok('no errors in the page (old save)', !errs2.length, errs2.slice(0, 3));
    await c2.close();
  }
};

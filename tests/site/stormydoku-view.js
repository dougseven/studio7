/* Stormydoku's 2D / 3D switch: switching keeps the board, timer, hints and
   Undo; taps work in both views; the choice is remembered, and starting in 2D
   doesn't build the 3D board at all. */
exports.weight = 4;

exports.run = async ({ browser, device, deviceName, t, out, url }) => {
  const touch = !!device.hasTouch;
  const ctx = await browser.newContext({ ...device, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const S = () => page.evaluate(() => {
    const s = window.__stormy, gl = document.querySelector('#gl');
    return { view: s.view, cells: s.cells.join(''), elapsed: s.elapsed, hints: s.hints, gl: !!gl, glShown: !!gl && getComputedStyle(gl).display !== 'none',
      board: +getComputedStyle(document.querySelector('#board')).opacity, switchShown: !document.querySelector('#view').hidden,
      pressed: document.querySelector('#view [aria-pressed=true]')?.dataset.v,
      portrait: [...document.querySelectorAll('.title > svg, .title > img')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.tagName.toLowerCase()).join() };
  });
  const tapAt = async (x, y) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  /* the middle of the board, and which square that is */
  const middle = () => page.evaluate(() => { document.querySelector('#stage').scrollIntoView({ block: 'center', behavior: 'instant' }); const r = document.querySelector('#stage').getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, i: window.__stormy.pick(x, y) }; });

  await page.goto(`${url}/games/stormydoku.html`);
  await page.waitForTimeout(2000);
  let s = await S();
  t.ok('starts in 3D, with the 2D | 3D switch showing', s.view === '3d' && s.glShown && s.board === 0 && s.switchShown && s.pressed === '3d', s);

  /* a move in 3D */
  let m = await middle();
  await tapAt(m.x, m.y); await page.waitForTimeout(250);
  const after3d = await S();
  t.ok('tapping a square in 3D marks it', m.i >= 0 && after3d.cells[m.i] !== '0', { m, cells: after3d.cells });

  /* switch to 2D */
  await page.locator('#view button[data-v="2d"]')[touch ? 'tap' : 'click']();
  await page.waitForTimeout(600);
  s = await S();
  t.ok('2D shows the flat board and hides the 3D one', s.view === '2d' && !s.glShown && s.board === 1 && s.pressed === '2d', s);
  t.ok('switching keeps the board, the hints and the running timer', s.cells === after3d.cells && s.hints === after3d.hints && s.elapsed > after3d.elapsed, { before: after3d, after: s });
  t.ok('the title shows the drawn Stormy in 2D', s.portrait === 'svg', s.portrait);
  await page.screenshot({ path: `${out}/stormydoku-${deviceName}-2d.png` });

  /* Undo reaches back to the move made in 3D */
  await page.locator('#undo')[touch ? 'tap' : 'click']();
  await page.waitForTimeout(200);
  s = await S();
  t.ok('Undo in 2D takes back the move made in 3D', s.cells[m.i] === '0', s.cells);

  /* a move in 2D */
  const cell = page.locator('#board .cell').nth(5);
  await cell[touch ? 'tap' : 'click'](); await page.waitForTimeout(200);
  const after2d = await S();
  t.ok('tapping a square in 2D marks it', after2d.cells[5] !== '0', after2d.cells);

  /* back to 3D */
  await page.locator('#view button[data-v="3d"]')[touch ? 'tap' : 'click']();
  await page.waitForTimeout(800);
  s = await S();
  t.ok('back in 3D: the same board, the 3D view showing', s.view === '3d' && s.glShown && s.board === 0 && s.cells === after2d.cells, s);
  t.ok('the title shows the rendered Stormy in 3D', s.portrait === 'img', s.portrait);
  m = await middle();
  const before = s.cells[m.i];
  await tapAt(m.x, m.y); await page.waitForTimeout(250);
  s = await S();
  t.ok('tapping still works in 3D after switching back', m.i >= 0 && s.cells[m.i] !== before, { m, before, now: s.cells[m.i] });
  await page.screenshot({ path: `${out}/stormydoku-${deviceName}-3d.png` });

  if (deviceName === 'desktop') {
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('v'); await page.waitForTimeout(400);
    const a = (await S()).view;
    await page.keyboard.press('v'); await page.waitForTimeout(600);
    const b = (await S()).view;
    t.ok('the V key switches 3D to 2D and back', a === '2d' && b === '3d', { a, b });
  }

  /* the choice is remembered, and starting in 2D builds no 3D board */
  await page.locator('#view button[data-v="2d"]')[touch ? 'tap' : 'click']();
  await page.waitForTimeout(300);
  const kept = (await S()).cells;
  await page.reload(); await page.waitForTimeout(1800);
  s = await S();
  t.ok('after a reload it opens in 2D, as chosen', s.view === '2d' && s.board === 1 && s.pressed === '2d', s);
  t.ok('starting in 2D builds no 3D board', !s.gl, s);
  t.ok('the game in progress is kept across the reload', s.cells === kept, { kept, now: s.cells });
  await page.locator('#view button[data-v="3d"]')[touch ? 'tap' : 'click']();
  await page.waitForTimeout(1000);
  s = await S();
  t.ok('switching to 3D from a 2D start builds the 3D board', s.view === '3d' && s.glShown && s.cells === kept, s);

  t.ok('no errors in the page', !errs.length, errs.slice(0, 3));
  await ctx.close();
};

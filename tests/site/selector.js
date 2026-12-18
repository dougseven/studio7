/* The SELECT GAME panel at the top of the arcade page: one tile per game,
   grouped by category, every tile in a group the same colour as its heading,
   readable text, tiles big enough to tap, and keyboard / tap navigation. */
exports.run = async ({ browser, device, deviceName, t, out, url }) => {
  const ctx = await browser.newContext({ ...device, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`${url}/games/`);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);

  const r = await page.evaluate(() => {
    const ps = [...document.querySelectorAll('.pick')];
    const cards = [...document.querySelectorAll('a.play')].map(a => a.getAttribute('href'));
    const over = ps.filter(x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1).map(x => x.textContent);
    const small = ps.filter(x => x.getBoundingClientRect().height < 44).map(x => x.textContent);
    const lum = c => { const v = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const groups = [...document.querySelectorAll('.cat')].map(c => {
      const tiles = [...c.querySelectorAll('.pick')], col = tiles.map(x => getComputedStyle(x).color);
      return { name: c.querySelector('.cat-h').textContent, n: tiles.length, head: getComputedStyle(c.querySelector('.cat-h')).color,
        colours: [...new Set(col)], borders: [...new Set(tiles.map(x => getComputedStyle(x).borderTopColor))], contrast: +((lum(col[0]) + .05) / (lum('rgb(5,10,20)') + .05)).toFixed(1) };
    });
    return { n: ps.length, hrefs: ps.map(x => x.getAttribute('href')), cards, over, small, groups, font: getComputedStyle(ps[0]).fontFamily, pixel: document.fonts.check('8px "Press Start 2P"') };
  });
  t.ok('one tile per game, matching the cards on the page', r.n === r.cards.length && new Set(r.hrefs).size === r.n && r.hrefs.every(h => r.cards.includes(h)), { tiles: r.n, cards: r.cards.length });
  t.ok('every tile is in a category group', r.groups.length >= 2 && r.groups.reduce((s, g) => s + g.n, 0) === r.n, r.groups.map(g => [g.name, g.n]));
  t.ok('game names fit inside their tiles', !r.over.length, r.over);
  t.ok('tiles are at least 44 px tall', !r.small.length, r.small);
  t.ok('the pixel font is loaded', /Press Start 2P/.test(r.font) && r.pixel, r.font);
  t.ok('each group: one colour for all its tiles, borders and heading', r.groups.every(g => g.colours.length === 1 && g.borders.length === 1 && g.borders[0] === g.colours[0] && g.head === g.colours[0]), r.groups);
  t.ok('each group has its own colour', new Set(r.groups.map(g => g.colours[0])).size === r.groups.length, r.groups.map(g => [g.name, g.colours[0]]));
  t.ok('every colour reads clearly on the panel (contrast at least 7:1)', r.groups.every(g => g.contrast >= 7), r.groups.map(g => [g.name, g.contrast]));
  await page.screenshot({ path: `${out}/selector-${deviceName}.png` });

  if (deviceName === 'desktop') {
    /* the arcade-cabinet keyboard cursor: rows and groups by position on screen */
    const at = () => page.evaluate(() => {
      const e = document.activeElement; if (!e || !e.classList.contains('pick')) return null;
      const ps = [...document.querySelectorAll('.pick')], top = x => Math.round(x.getBoundingClientRect().top), tops = [...new Set(ps.map(top))].sort((a, b) => a - b);
      const row = ps.filter(x => top(x) === top(e));
      return { i: ps.indexOf(e), href: e.getAttribute('href'), row: tops.indexOf(top(e)), rows: tops.length, col: row.indexOf(e), rowLen: row.length };
    });
    const key = async (k, n = 1) => { for (let i = 0; i < n; i++) await page.keyboard.press(k); return at(); };
    let a = await key('ArrowRight'); t.ok('the first arrow key puts the cursor on the first game', a && a.i === 0, a);
    a = await key('ArrowRight', 12); t.ok('right moves along the row and stops at its end', a && a.row === 0 && a.col === a.rowLen - 1, a);
    a = await key('ArrowDown'); t.ok('down moves to the next row, into the next group', a && a.row === 1, a);
    a = await key('ArrowLeft', 12); t.ok('left stops at the start of the row', a && a.col === 0 && a.row === 1, a);
    a = await key('ArrowUp', 5); t.ok('up stops at the top row', a && a.row === 0, a);
    a = await key('ArrowDown', 40); t.ok('down reaches the last row', a && a.row === a.rows - 1, a);
    a = await key('ArrowUp', 40); a = await key('ArrowDown');
    await Promise.all([page.waitForURL(u => !u.toString().endsWith('/games/'), { timeout: 8000 }).catch(() => {}), page.keyboard.press('Enter')]);
    t.ok('Enter opens the game under the cursor', a && page.url().endsWith('/games/' + a.href), { want: a && a.href, url: page.url() });
  } else if (deviceName === 'iphone') {
    const href = r.hrefs[Math.floor(r.n / 2)];
    await Promise.all([page.waitForURL(u => !u.toString().endsWith('/games/'), { timeout: 8000 }).catch(() => {}), page.tap(`a.pick[href="${href}"]`)]);
    t.ok('tapping a tile opens that game', page.url().endsWith('/games/' + href), { want: href, url: page.url() });
  }
  t.ok('no errors in the page', !errs.length, errs.slice(0, 3));
  await ctx.close();
};

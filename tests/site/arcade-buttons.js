/* Every arcade game's Pause and Game Over screens have an Arcade button that
   is on screen, not covered, big enough to tap, and goes back to the arcade. */
const fs = require('fs');
const { at1x } = require('../lib/devices');
const path = require('path');

exports.weight = 9;

exports.run = async ({ browser, device, deviceName, t, out, url, games }) => {
  const list = fs.readdirSync(games).filter(f => f.endsWith('.html') && fs.readFileSync(path.join(games, f), 'utf8').includes('id="quit1"')).sort();
  t.ok('found the arcade games', list.length > 20, list.length);
  const ctx = await browser.newContext({ ...at1x(device), serviceWorkers: 'block' });
  const check = (p, sel) => p.evaluate(sel => {
    const ov = document.querySelector(sel); if (!ov || ov.hidden) return { open: false };
    const a = ov.querySelector('a.arcadeLink'); if (!a) return { open: true, link: false };
    a.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const r = a.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { open: true, link: true, href: a.getAttribute('href'), inView: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1, clear: !!top && (top === a || a.contains(top)), h: Math.round(r.height) };
  }, sel);
  const good = x => x.open && x.link && x.href === 'index.html' && x.inView && x.clear && x.h >= 44;
  let n = 0;
  for (const f of list) {
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`${url}/games/${f}`); await p.waitForTimeout(1200);
    /* a real pause: start a game, then press Pause */
    await p.evaluate(() => document.getElementById('start').click());
    let shown = false;
    for (let i = 0; i < 20 && !shown; i++) { await p.waitForTimeout(300); shown = await p.evaluate(() => { const b = document.getElementById('pauseBtn'); return !!b && !b.hidden && b.offsetParent !== null; }); }
    if (shown) await p.evaluate(() => document.getElementById('pauseBtn').click());
    await p.waitForTimeout(300);
    const pz = await check(p, '#pause');
    t.ok(`${f}: Pause screen has an Arcade button on screen`, shown && good(pz), { shown, pz });
    /* Game Over: show the screen as gameOver() leaves it */
    await p.evaluate(() => { for (const s of document.querySelectorAll('section.ov')) s.hidden = s.id !== 'over'; });
    await p.waitForTimeout(150);
    const ov = await check(p, '#over');
    t.ok(`${f}: Game Over screen has an Arcade button on screen`, good(ov), ov);
    if (n++ % 5 === 0) {
      await Promise.all([p.waitForURL(u => u.toString().endsWith('/games/index.html'), { timeout: 30000 }).catch(() => {}), p.locator('#over a.arcadeLink')[device.hasTouch ? 'tap' : 'click']({ force: true, timeout: 30000 })]);
      t.ok(`${f}: the Game Over Arcade button goes back to the arcade`, p.url().endsWith('/games/index.html'), p.url());
    }
    t.ok(`${f}: no errors`, !errs.length, errs.slice(0, 3));
    await p.close();
  }
  await ctx.close();
};

/* The standard check, for every page in games/ on every screen:
   - the page loads with no errors and fetches nothing from outside the site
   - its Arcade link is on screen, not covered, and goes back to the arcade
   - in a game: the menu shows, Start starts it, the Pause button appears
   - on touch screens: the on-screen controls are inside the screen, not
     covered by anything, big enough to tap and not on top of each other */
const fs = require('fs');
const { at1x } = require('../lib/devices');

exports.weight = 25;

exports.run = async ({ browser, device, deviceName, t, out, url, games }) => {
  const touch = !!device.hasTouch;
  const ctx = await browser.newContext({ ...at1x(device), serviceWorkers: 'block' });
  const outside = new Set();
  ctx.on('request', r => { const u = r.url(); if (!u.startsWith(url) && !/^(data|blob):/.test(u)) outside.add(u); });
  const pages = fs.readdirSync(games).filter(f => f.endsWith('.html')).sort();
  t.ok('found the pages', pages.length > 20, pages.length);
  for (const f of pages) {
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const res = await page.goto(`${url}/games/${f}`);
    await page.waitForTimeout(1500);
    t.ok(`${f}: loads`, res.status() === 200, res.status());

    if (f !== 'index.html') {
      /* the Arcade link: the first one that is showing and can be tapped
         (Mexican Train's setup sheet covers the header link but has its own) */
      const findLink = () => page.evaluate(() => {
        let first = null;
        for (const l of document.querySelectorAll('a.arcadeLink, a.back')) {
          if (!l.getClientRects().length || getComputedStyle(l).visibility === 'hidden') continue;
          l.scrollIntoView({ block: 'nearest', behavior: 'instant' });
          const r = l.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          const info = { to: new URL(l.href).pathname, inView: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1, clear: !!top && (top === l || l.contains(top)) };
          if (info.inView && info.clear) { l.setAttribute('data-test-arcade', ''); return info; }
          first = first || info;
        }
        return first;
      });
      let a = await findLink();
      /* a sheet or menu may still be sliding in on a busy machine: look again */
      if (!a || !a.inView || !a.clear) { await page.waitForTimeout(1500); a = await findLink(); }
      t.ok(`${f}: Arcade link is on screen and not covered`, a && a.inView && a.clear && /\/games\/(index\.html)?$/.test(a.to), a);
      if (a && a.inView && a.clear) {
        /* force: tap at once. The check above already showed the link is on
           screen and on top; Playwright's own "is it still moving?" wait needs
           many animation frames, which a busy 3D game on a slow machine can't give */
        let why = '';
        await Promise.all([page.waitForURL(u => /\/games\/(index\.html)?$/.test(new URL(u).pathname), { timeout: 30000 }).catch(e => { why += 'never arrived: ' + e.message.split('\n')[0]; }),
          page.locator('[data-test-arcade]')[touch ? 'tap' : 'click']({ force: true, timeout: 30000 }).catch(e => { why += ' tap failed: ' + e.message.split('\n')[0]; })]);
        await page.waitForLoadState('load').catch(() => {});
        t.ok(`${f}: Arcade link goes back to the arcade`, /\/games\/(index\.html)?$/.test(new URL(page.url()).pathname) && (await page.title()).includes('Arcade'), { url: page.url(), why });
        await page.goto(`${url}/games/${f}`); await page.waitForTimeout(1500);
      }
    }

    if (await page.locator('#start').count()) {
      const menu = await page.evaluate(() => ({ menu: !document.querySelector('#menu').hidden, kk: document.querySelector('#kkeys') && !document.querySelector('#kkeys').hidden, tk: document.querySelector('#tkeys') && !document.querySelector('#tkeys').hidden, hasHints: !!document.querySelector('#kkeys, #tkeys') }));
      t.ok(`${f}: menu is showing`, menu.menu, menu);
      if (menu.hasHints) t.ok(`${f}: menu shows ${touch ? 'touch' : 'keyboard'} controls`, touch ? menu.tk && !menu.kk : menu.kk && !menu.tk, menu);
      await page.locator('#start')[touch ? 'tap' : 'click']({ force: true, timeout: 30000 });
      await page.waitForTimeout(1800);
      const st = await page.evaluate(() => { const p = document.querySelector('#pauseBtn'); const r = p && p.getBoundingClientRect(); return { menu: !document.querySelector('#menu').hidden, pause: !!p && !p.hidden && r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth }; });
      t.ok(`${f}: Start starts the game and shows Pause`, !st.menu && st.pause, st);
      if (touch) {
        const c = await page.evaluate(() => {
          const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]');
          const els = [...document.querySelectorAll('#pad button, #pad [role=img], #tc button, #pauseBtn')].filter(vis);
          const boxes = els.map(e => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return { id: e.id || e.textContent.trim().slice(0, 10), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, w: Math.round(r.width), h: Math.round(r.height), clear: !!top && (top === e || e.contains(top) || top.contains(e)) }; });
          const bad = boxes.filter(b => b.x0 < 0 || b.y0 < 0 || b.x1 > innerWidth + .5 || b.y1 > innerHeight + .5 || !b.clear || Math.min(b.w, b.h) < 36);
          const overlap = [];
          for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.y0 < b.y1 - 1 && b.y0 < a.y1 - 1) overlap.push(a.id + '+' + b.id); }
          return { n: boxes.length, bad, overlap };
        });
        t.ok(`${f}: touch controls are on screen, uncovered, at least 36 px and not overlapping`, !c.bad.length && !c.overlap.length, c);
      }
      await page.screenshot({ path: `${out}/pages-${deviceName}-${f.replace('.html', '')}.png` });
    }
    t.ok(`${f}: no errors`, !errs.length, errs.slice(0, 3));
    await page.close();
  }
  t.ok('nothing was fetched from outside the site', !outside.size, [...outside].slice(0, 5));
  await ctx.close();
};

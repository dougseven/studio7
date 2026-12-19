/* The installed Home Screen app (Neon Arcade): the offline cache installs with
   every file, the manifest and icons are right, and with the network cut every
   page still opens, with its fonts and 3D library, and nothing is fetched from
   outside the site. On desktop it also checks games/sw.js is up to date. */
const fs = require('fs');
const { at1x } = require('../lib/devices');
const path = require('path');
const { execFileSync } = require('child_process');

exports.weight = 12;

exports.run = async ({ browser, device, deviceName, t, url, server, games }) => {
  if (deviceName === 'desktop') {
    let msg = '', current = true;
    try { msg = execFileSync('python3', [path.join(games, '..', 'tools', 'update-offline-cache.py'), '--check'], { encoding: 'utf8' }); }
    catch (e) { current = false; msg = String(e.stdout || e.message); }
    t.ok('games/sw.js lists the current files (python3 tools/update-offline-cache.py)', current, msg.trim());
  }
  const listed = JSON.parse(fs.readFileSync(path.join(games, 'sw.js'), 'utf8').match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  const ctx = await browser.newContext(at1x(device));
  const outside = new Set();
  ctx.on('request', r => { const u = r.url(); if (!u.startsWith(url) && !/^(data|blob):/.test(u)) outside.add(u); });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  await page.goto(`${url}/games/`);
  const sw = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    await new Promise(res => navigator.serviceWorker.controller ? res() : navigator.serviceWorker.addEventListener('controllerchange', res));
    const ks = await caches.keys(); const c = await caches.open(ks[0]);
    return { scope: new URL(r.scope).pathname, keys: ks, n: (await c.keys()).length };
  });
  t.ok('offline cache installed with every listed file', sw.n === listed.length && sw.scope === '/games/', { ...sw, listed: listed.length });

  const man = await page.evaluate(async () => {
    const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
    const size = src => new Promise(r => { const im = new Image(); im.onload = () => r(im.naturalWidth + 'x' + im.naturalHeight); im.onerror = () => r(''); im.src = src; });
    const icons = await Promise.all(m.icons.map(async i => (await size(i.src)) === i.sizes));
    return { name: m.name, short: m.short_name, display: m.display, icons, touch: await size(document.querySelector('link[rel=apple-touch-icon]').href), title: document.querySelector('meta[name=apple-mobile-web-app-title]').content };
  });
  t.ok('manifest: Neon Arcade, full screen, icons the right sizes', man.name === 'Neon Arcade' && man.short === 'Neon Arcade' && man.display === 'standalone' && man.icons.length && man.icons.every(Boolean) && man.touch === '180x180' && man.title === 'Neon Arcade', man);

  await ctx.setOffline(true);
  const hitsBefore = server.log.length;
  const pages = fs.readdirSync(games).filter(f => f.endsWith('.html')).sort();
  const cards = await page.evaluate(() => [...document.querySelectorAll('a.play')].map(a => a.getAttribute('href')));
  t.ok('every page has a card on the arcade page, and every card a page', cards.length === pages.length - 1 && cards.every(c => pages.includes(c)), { cards: cards.length, pages: pages.length });
  t.ok('every page is in the offline cache', pages.every(p => listed.includes(p)), pages.filter(p => !listed.includes(p)));

  for (const f of pages) {
    errs.length = 0;
    const r = await page.goto(`${url}/games/${f}`).catch(e => null);
    await page.waitForTimeout(f === 'index.html' ? 800 : 2000);
    const info = r && await page.evaluate(async () => {
      await document.fonts.ready;
      const fams = [...new Set([...document.fonts].map(x => x.family.replace(/"/g, '')))];
      const bad = [];
      for (const fam of fams) { const got = await document.fonts.load(`16px "${fam}"`); if (!got.length || got.some(x => x.status !== 'loaded')) bad.push(fam); }
      return { fonts: fams.length, badFonts: bad, needs3d: !!document.querySelector('script[src*="vendor/three"]'), three: typeof THREE !== 'undefined', fromCache: !!navigator.serviceWorker.controller };
    });
    t.ok(`${f} opens offline with its fonts${info && info.needs3d ? ' and 3D library' : ''}`, r && r.status() === 200 && info.fromCache && !info.badFonts.length && (!info.needs3d || info.three) && !errs.length, { status: r && r.status(), info, errs: errs.slice(0, 2) });
  }
  await page.goto(`${url}/games/neon-tower.html`); await page.waitForTimeout(1500);
  await Promise.all([page.waitForURL(u => u.toString().endsWith('/games/index.html'), { timeout: 30000 }).catch(() => {}), page.locator('a.arcadeLink').first().click({ force: true, timeout: 30000 })]);
  t.ok('the Arcade button returns to the arcade, offline', page.url().endsWith('/games/index.html') && (await page.title()).includes('Arcade'), page.url());
  /* Chromium's offline mode doesn't cover the browser's own "is there a newer
     sw.js?" update checks; on a real phone offline those just fail quietly.
     Anything else reaching the server means a page wasn't served from the cache. */
  const leaked = server.log.slice(hitsBefore).filter(u => u !== '/games/sw.js');
  t.ok('offline really is offline (the server saw no page requests)', !leaked.length, leaked);
  t.ok('nothing was fetched from outside the site', !outside.size, [...outside].slice(0, 5));
  await ctx.close();
};

/* Runs one test on one screen, in its own process, and writes the results as
   JSON to the file named by the last argument. Started by run.js. */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const devices = require('./devices');
const server = require('./server');
const { openGame } = require('./game-page');

const [job, resultFile] = [JSON.parse(process.argv[2]), process.argv[3]];
const OUT = path.join(__dirname, '..', 'out', 'shots');
fs.mkdirSync(OUT, { recursive: true });

const checks = [];
const t = {
  /* record one check: a short description, whether it passed, and (if it
     failed) anything that helps explain why */
  ok(name, pass, info) {
    checks.push({ name: String(name), pass: !!pass, info: pass ? undefined : info });
    if (!pass) console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info));
    else if (process.env.VERBOSE) console.log('ok  ', name);
  },
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  /* CPU_SLOWDOWN=4 makes every page run 4 times slower, to find tests that only
     pass on a fast machine */
  const slow = +process.env.CPU_SLOWDOWN;
  if (slow > 1) {
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async o => {
      const ctx = await newContext(o);
      ctx.on('page', async pg => { try { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); } catch (e) {} });
      return ctx;
    };
  }
  const opts = devices[job.device];
  try {
    if (job.kind === 'game') {
      /* 1x pixel density: see devices.at1x. The checks work in CSS pixels */
      const ctx = await browser.newContext({ ...devices.at1x(opts), serviceWorkers: 'block' });
      const page = await ctx.newPage();
      /* screenshots are for looking at afterwards, not checks: if one times out
         on a slow machine, note it in the log and carry on */
      const shot = page.screenshot.bind(page);
      page.screenshot = o => shot({ timeout: 60000, ...o }).catch(e => console.log('screenshot skipped:', e.message.split('\n')[0]));
      const errs = [];
      page.on('pageerror', e => errs.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await openGame(page, job.game, job.hook);
      await require(job.file)(page, job.device, OUT, t);
      t.ok('no errors in the page', !errs.length, errs.slice(0, 5));
      await ctx.close();
    } else {
      const srv = await server.start();
      try {
        await require(job.file).run({ browser, device: opts, deviceName: job.device, t, out: OUT, url: srv.url, server: srv, games: server.GAMES });
      } finally { await srv.close(); }
    }
  } catch (e) {
    t.ok('the test ran to the end without crashing', false, String(e && e.stack || e).slice(0, 1500));
  }
  if (!checks.length) t.ok('the test made at least one check', false);
  fs.writeFileSync(resultFile, JSON.stringify({ checks }));
  await browser.close();
})();

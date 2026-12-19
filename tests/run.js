#!/usr/bin/env node
/* Neon Arcade tests. Run from this folder:

     npm test                          everything, on every screen
     npm test -- neon-tower            only tests whose name contains "neon-tower"
     npm test -- pages selector        several names
     npm test -- --device=iphone       only one screen (desktop, iphone, iphoneL, ipad)
     npm test -- --list                list the tests without running them
     npm test -- --jobs=2              how many tests run at once (default: CPUs - 1)
     npm test -- --shard=1/4           run one quarter (used by GitHub Actions)

   Each test prints PASS or FAIL with its failed checks. Logs, screenshots and
   a summary (report.md) go to tests/out/. Exit code 1 if anything failed. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { list, HERE } = require('./lib/suites');

const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const names = args.filter(a => !a.startsWith('--'));
const device = opt('device');
const JOBS = Math.max(1, +opt('jobs') || os.cpus().length - 1);
const TIMEOUT = 20 * 60 * 1000;

let jobs = list().filter(j => (!names.length || names.some(n => j.id.includes(n))) && (!device || j.device === device));
const shard = opt('shard');
if (shard) {
  /* share the tests out by expected run time: longest first, each to the
     emptiest shard */
  const [i, n] = shard.split('/').map(Number);
  const load = Array(n).fill(0), pick = [];
  for (const j of [...jobs].sort((a, b) => b.weight - a.weight || a.id.localeCompare(b.id))) {
    const k = load.indexOf(Math.min(...load)); load[k] += j.weight; if (k === i - 1) pick.push(j);
  }
  jobs = jobs.filter(j => pick.includes(j));
}
if (args.includes('--list')) { for (const j of jobs) console.log(j.id); process.exit(0); }
if (!jobs.length) { console.log('No tests match.'); process.exit(1); }

const OUT = path.join(HERE, 'out');
fs.mkdirSync(path.join(OUT, 'logs'), { recursive: true });
const safe = id => id.replace(/[^a-z0-9.-]+/gi, '_');

function runOne(job) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const resFile = path.join(OUT, 'logs', safe(job.id) + '.json');
    const logFile = path.join(OUT, 'logs', safe(job.id) + '.log');
    fs.rmSync(resFile, { force: true });
    const log = fs.createWriteStream(logFile);
    const child = spawn(process.execPath, [path.join(HERE, 'lib', 'job.js'), JSON.stringify(job), resFile], { cwd: HERE });
    child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
    const timer = setTimeout(() => child.kill('SIGKILL'), TIMEOUT);
    child.on('close', code => {
      clearTimeout(timer); log.end();
      let checks = [];
      try { checks = JSON.parse(fs.readFileSync(resFile, 'utf8')).checks; } catch {
        checks = [{ name: 'the test finished', pass: false, info: code === null ? `stopped after ${TIMEOUT / 60000} minutes` : `exit code ${code}; see out/logs/${path.basename(logFile)}` }];
      }
      resolve({ job, checks, secs: Math.round((Date.now() - t0) / 1000), log: logFile });
    });
  });
}

(async () => {
  console.log(`Running ${jobs.length} tests, ${JOBS} at a time.\n`);
  const queue = [...jobs].sort((a, b) => b.weight - a.weight), results = [];
  const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
    while (queue.length) {
      const r = await runOne(queue.shift()); results.push(r);
      const bad = r.checks.filter(c => !c.pass);
      console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${r.job.id.padEnd(34)} ${String(r.checks.length - bad.length).padStart(3)}/${r.checks.length} checks  ${r.secs}s`);
      for (const c of bad) console.log(`        ✗ ${c.name}${c.info === undefined ? '' : '  ' + JSON.stringify(c.info).slice(0, 400)}`);
    }
  }));
  results.sort((a, b) => a.job.id.localeCompare(b.job.id));
  const failed = results.filter(r => r.checks.some(c => !c.pass));
  const nChecks = results.reduce((s, r) => s + r.checks.length, 0);
  const mins = ((Date.now() - t0) / 60000).toFixed(1);
  const line = failed.length ? `${failed.length} of ${results.length} tests FAILED` : `All ${results.length} tests passed`;
  console.log(`\n${line} (${nChecks} checks, ${mins} min).`);
  if (failed.length) console.log('Logs and screenshots: tests/out/');

  const md = [`### Neon Arcade tests${shard ? ` (part ${shard})` : ''}`, '', `**${line}** · ${nChecks} checks · ${mins} min`, '',
    '| Test | Screen | Checks | Time |', '|---|---|---|---|',
    ...results.map(r => { const bad = r.checks.filter(c => !c.pass).length; const [s, d] = r.job.id.split('@'); return `| ${bad ? '❌' : '✅'} ${s} | ${d} | ${r.checks.length - bad}/${r.checks.length} | ${r.secs}s |`; })];
  for (const r of failed) {
    md.push('', `#### ❌ ${r.job.id}`);
    for (const c of r.checks.filter(c => !c.pass)) md.push(`- ${c.name}${c.info === undefined ? '' : ': `' + JSON.stringify(c.info).slice(0, 300).replace(/`/g, "'") + '`'}`);
  }
  fs.writeFileSync(path.join(OUT, 'report.md'), md.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results.map(r => ({ id: r.job.id, secs: r.secs, checks: r.checks })), null, 1));
  process.exit(failed.length ? 1 : 0);
})();

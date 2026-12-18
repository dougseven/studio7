/* Finds every test and the screens it runs on.

   site/<name>.js      a site-wide test; runs on the screens in its `devices`
                       (all four if it doesn't say)
   games/<game>/       tests for one game, using games/<game>/hook.js:
     desktop.js        runs on desktop (keyboard, gamepad, rules)
     touch.js          runs on iPhone upright, iPhone sideways and iPad */
const fs = require('fs');
const path = require('path');
const { ALL, TOUCH } = require('./devices');

const HERE = path.resolve(__dirname, '..');

function list() {
  const jobs = [];
  for (const f of fs.readdirSync(path.join(HERE, 'site')).filter(f => f.endsWith('.js')).sort()) {
    const name = f.replace(/\.js$/, '');
    const mod = require(path.join(HERE, 'site', f));
    for (const d of mod.devices || ALL) jobs.push({ id: `${name}@${d}`, suite: name, kind: 'site', file: path.join(HERE, 'site', f), device: d, weight: mod.weight || 3 });
  }
  for (const game of fs.readdirSync(path.join(HERE, 'games')).sort()) {
    const dir = path.join(HERE, 'games', game);
    if (!fs.statSync(dir).isDirectory()) continue;
    /* weight: rough run time in tens of seconds, used to split the tests into
       even parts. weights.json can override the defaults for a slow game. */
    const meta = { desktop: 6, touch: 3, ...(fs.existsSync(path.join(dir, 'weights.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'weights.json'), 'utf8')) : {}) };
    for (const [part, devs] of [['desktop', ['desktop']], ['touch', TOUCH]]) {
      if (!fs.existsSync(path.join(dir, part + '.js'))) continue;
      for (const d of devs) jobs.push({ id: `${game}@${d}`, suite: game, kind: 'game', game, file: path.join(dir, part + '.js'), hook: path.join(dir, 'hook.js'), device: d, weight: meta[part] });
    }
  }
  return jobs;
}

module.exports = { list, HERE };

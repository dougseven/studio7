/* Opens one game with its test hook added.

   A game test needs to read and drive the game's internal state (score, lives,
   the player's position...). hook.js is a snippet of code that sets window.__K
   to do that. It is inserted into the game, just before the marker comment
   below, and the page is served from http://game.local/ so nothing else
   (like the offline cache) gets involved. The game file itself is not changed. */
const fs = require('fs');
const path = require('path');
const { GAMES, TYPES } = require('./server');

const MARK = '/* ---------- loop ---------- */';

async function openGame(page, game, hookFile) {
  let html = fs.readFileSync(path.join(GAMES, game + '.html'), 'utf8');
  if (html.split(MARK).length !== 2) throw new Error(`${game}.html must contain the marker comment ${MARK} exactly once`);
  html = html.replace(MARK, fs.readFileSync(hookFile, 'utf8') + '\n' + MARK);
  await page.route('http://game.local/**', r => {
    const f = path.join(GAMES, new URL(r.request().url()).pathname);
    if (!f.startsWith(GAMES) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f).slice(1)] || 'application/octet-stream' });
  });
  await page.route('http://game.local/', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await page.goto('http://game.local/');
  await page.waitForTimeout(2500);
}

module.exports = { openGame, MARK };

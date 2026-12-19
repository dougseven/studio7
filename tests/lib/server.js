/* A small static web server for the repository, like GitHub Pages serves it:
   http://localhost:PORT/games/ is the arcade. Listens on a free port. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = {
  html: 'text/html; charset=utf-8', js: 'application/javascript', css: 'text/css', json: 'application/json',
  webmanifest: 'application/manifest+json', png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg',
  woff2: 'font/woff2', txt: 'text/plain; charset=utf-8',
};

function start() {
  const log = [];   /* every path requested, in order */
  const server = http.createServer((req, res) => {
    log.push(new URL(req.url, 'http://x').pathname);
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end('not found');
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
    const url = `http://localhost:${server.address().port}`;
    resolve({ url, log, close: () => new Promise(r => server.close(r)) });
  }));
}

module.exports = { start, ROOT, GAMES: path.join(ROOT, 'games'), TYPES };

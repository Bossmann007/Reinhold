const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('console', m => errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
  for (const url of [`http://127.0.0.1:${srv.address().port}/index.html`, 'file://' + root + '/index.html']) {
    await p.goto(url); await p.waitForFunction(() => document.getElementById('r').textContent !== '...', null, { timeout: 30000 }).catch(() => {});
    console.log(url.split(':')[0], await p.textContent('#r'), errs.splice(0).slice(0, 2).join(' | ').slice(0, 200));
  }
  await b.close(); srv.close(); });

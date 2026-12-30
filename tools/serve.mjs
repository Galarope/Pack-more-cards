// Tiny static server for development: node tools/serve.mjs  ->  http://127.0.0.1:5188
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', ogg: 'audio/ogg', woff2: 'font/woff2' };
http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(5188, '127.0.0.1', () => console.log('http://127.0.0.1:5188'));

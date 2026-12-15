// Minimal static file server for local preview and tests: node scripts/serve.mjs [port]
import {createServer} from 'node:http';
import {stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {extname, join, normalize, resolve} from 'node:path';
const root = resolve(new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const port = +(process.argv[2] || 8765);
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm'};
createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([\\/])+/, '');
    let f = join(root, p);
    if (!f.startsWith(root)) {res.writeHead(403).end(); return;}
    if ((await stat(f).catch(() => null))?.isDirectory()) f = join(f, 'index.html');
    const st = await stat(f);                                   // stream, so large model files arrive whole
    res.writeHead(200, {'content-type': types[extname(f)] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store'});
    createReadStream(f).on('error', () => res.destroy()).pipe(res);
  } catch {res.writeHead(404).end('not found');}
}).listen(port, '127.0.0.1', () => console.log(`Athar at http://127.0.0.1:${port}/`));

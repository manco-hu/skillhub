import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { handleRequest } from '../server/interview.js';

const files = [
  ['/', 'text/html; charset=utf-8', 'index.html'],
  ['/style.css', 'text/css; charset=utf-8', 'style.css'],
  ['/app.js', 'text/javascript; charset=utf-8', 'app.js'],
  ['/zip.js', 'text/javascript; charset=utf-8', 'zip.js'],
];
const assets = Object.fromEntries(await Promise.all(files.map(async ([path, type, file]) => [
  path, [type, await readFile(new URL('../web/' + file, import.meta.url), 'utf8')],
])));
const port = Number(process.env.PORT || 4180);
const server = http.createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, 'http://' + incoming.headers.host);
    const init = { method: incoming.method, headers: incoming.headers };
    if (!['GET', 'HEAD'].includes(incoming.method)) {
      init.body = Readable.toWeb(incoming);
      init.duplex = 'half';
    }
    const response = await handleRequest(new Request(url, init), assets);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(500);
    outgoing.end('Local server error');
  }
});
server.listen(port, '127.0.0.1', () => console.log('Local: http://127.0.0.1:' + port));

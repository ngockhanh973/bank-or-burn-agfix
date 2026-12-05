// BANK OR BURN — dev server. Serves game/ on localhost, nothing else.
// Node standard library only. Run: node serve.ts  (or: npx tsx serve.ts)
// Then open http://localhost:8080/ — add ?shot=thesis&seed=1 for a shot.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const PORT = Number(process.env.PORT || 8080);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    rel = normalize(rel).replace(/^(\.\.[/\\])+/, '');
    const file = join(root, rel);
    if (!file.startsWith(root)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

server.listen(PORT, () => {
  console.log('BANK OR BURN dev server: http://localhost:' + PORT + '/');
  console.log('Shots: ?shot=thesis&seed=1  ?shot=decision&seed=1  ?shot=stranded&seed=1  ?shot=debrief&seed=1');
});

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream';
import { build } from '../build/build.mjs';
import { projectRoot, manifest, listFiles } from '../build/paths.mjs';

const development = process.argv.includes('--development');
if (development) await build({ development: true });
const root = path.join(projectRoot, 'dist');
if (!fs.existsSync(path.join(root, '.masterkit-build'))) throw new Error('Run npm run build first.');
const port = Number(process.env.PORT ?? 4173);
let routingManifest = manifest;
let pending = Promise.resolve();
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};
const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400); response.end(); return; }
  if (development) await pending;
  const redirect = routingManifest.redirects?.[pathname.slice(1)];
  if (redirect) {
    response.writeHead(308, { Location: '/' + redirect + new URL(request.url, 'http://localhost').search });
    response.end(); return;
  }
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep) || path.relative(root, file).split(path.sep).some(segment => segment.startsWith('.'))) {
    response.writeHead(404); response.end(); return;
  }
  let handle;
  try {
    handle = await fs.promises.open(file, 'r');
  } catch {
    // A rebuild can begin between checking the queue and opening the file.
    if (development) {
      await pending;
      handle = await fs.promises.open(file, 'r').catch(() => undefined);
    }
  }
  try {
    const stat = await handle?.stat();
    if (!stat?.isFile()) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, {
      'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream',
      'Content-Length': stat.size,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': development ? 'no-store' : 'no-cache',
    });
    if (request.method === 'HEAD') { response.end(); return; }
    const stream = handle.createReadStream();
    handle = undefined;
    pipeline(stream, response, () => {});
  } catch {
    if (!response.headersSent) { response.writeHead(500); response.end(); }
    else response.destroy();
  } finally {
    await handle?.close().catch(() => {});
  }
});
server.listen(port, '127.0.0.1', () => console.log(`Masterkit: http://127.0.0.1:${server.address().port}`));

if (development) {
  const directories = ['src', 'public', 'config', 'examples', 'tools/browser']
    .map(directory => path.join(projectRoot, directory));
  const homepageFiles = manifest.protectedHomepage.map(file => path.join(projectRoot, file));
  const snapshot = () => {
    const files = [...directories.flatMap(listFiles), ...homepageFiles].sort();
    return JSON.stringify(files.map(file => {
      const stat = fs.statSync(file, { throwIfNoEntry: false });
      return [file, stat?.mtimeMs, stat?.size];
    }));
  };
  let lastInputs = snapshot();
  let timer;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending = pending.then(() => {
        const inputs = snapshot();
        if (inputs === lastInputs) return;
        lastInputs = inputs;
        const nextManifest = JSON.parse(fs.readFileSync(path.join(projectRoot, 'config/site-manifest.json'), 'utf8'));
        return build({ development: true }).then(() => { routingManifest = nextManifest; });
      }).catch(error => console.error(error));
    }, 150);
  };
  for (const directory of directories) fs.watch(directory, { recursive: true }, schedule);
  for (const file of homepageFiles) fs.watch(file, schedule);
}

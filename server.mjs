import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = import.meta.dirname;
const port = Number(process.env.PORT || 3234);
const dataDir = path.join(root, 'data');
const saveFile = path.join(dataDir, 'progress.json');
const backupFile = path.join(dataDir, 'progress.backup.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.json': 'application/json; charset=utf-8'
};

async function readProgress() {
  for (const file of [saveFile, backupFile]) {
    try {
      const raw = await fs.readFile(file, 'utf8');
      return JSON.parse(raw);
    } catch (e) { /* intentar respaldo o vacío */ }
  }
  return null;
}

async function writeProgress(obj) {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.copyFile(saveFile, backupFile);
  } catch (e) { /* primera vez sin archivo previo */ }
  const tmp = saveFile + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(obj, null, 2), 'utf8');
  await fs.rename(tmp, saveFile);
  return obj;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  const reply = (status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };

  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname === '/api/progress') {
      if (req.method === 'GET') return reply(200, { progress: await readProgress() });
      if (req.method === 'POST') {
        if (req.headers.origin &&
            req.headers.origin !== `http://127.0.0.1:${port}` &&
            req.headers.origin !== `http://localhost:${port}`) {
          return reply(403, { error: 'Origen no permitido' });
        }
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 300000) return reply(413, { error: 'Partida demasiado grande' });
        }
        const parsed = JSON.parse(body);
        if (!parsed || typeof parsed !== 'object') return reply(400, { error: 'Formato inválido' });
        return reply(200, { progress: await writeProgress(parsed) });
      }
      return reply(405, { error: 'Método no permitido' });
    }

    if (url.pathname === '/api/health') return reply(200, { game: 'reported', version: 1 });
    if (!['GET', 'HEAD'].includes(req.method)) return reply(405, { error: 'Método no permitido' });

    const rel = decodeURIComponent(url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
    if (!/^(index\.html|css\/[\w.-]+\.css|js\/[\w.-]+\.js|assets\/(?:bg|chars|audio)\/[\w.-]+)$/.test(rel)) {
      return reply(404, { error: 'No encontrado' });
    }
    const data = await fs.readFile(path.join(root, rel));
    const mime = MIME[path.extname(rel).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range && data.length > 0) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (m) {
        const start = m[1] === '' ? Math.max(0, data.length - Number(m[2])) : Number(m[1]);
        const end = m[2] === '' || m[1] === '' ? data.length - 1 : Math.min(data.length - 1, Number(m[2]));
        if (start >= 0 && start <= end && end < data.length) {
          const slice = data.subarray(start, end + 1);
          res.writeHead(206, {
            'Content-Type': mime,
            'Content-Length': slice.length,
            'Content-Range': `bytes ${start}-${end}/${data.length}`,
            'Accept-Ranges': 'bytes'
          });
          return res.end(req.method === 'HEAD' ? undefined : slice);
        }
        res.writeHead(416, { 'Content-Range': `bytes */${data.length}` });
        return res.end();
      }
    }
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': data.length,
      'Accept-Ranges': 'bytes'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (e) {
    reply(e.code === 'ENOENT' ? 404 : 500, { error: e.message });
  }
});

server.on('error', e => {
  console.error(e.code === 'EADDRINUSE'
    ? `El puerto ${port} ya está en uso.`
    : e.message);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Reported · http://127.0.0.1:${port} · Ctrl+C para cerrar`);
});

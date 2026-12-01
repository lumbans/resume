// Server CMS: file statis hasil build + API ber-login. Tanpa dependensi npm.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { ConflictError, UPLOAD_PATH } from './github.mjs';
import { validateContent } from '../src/shared/validate.js';

export const BASE = '/resume/';
const COOKIE = 'cms_session';
const MAX_FILE = 5 * 1024 * 1024;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.woff': 'font/woff', '.woff2': 'font/woff2' };
const SECURITY = {
  'Content-Security-Policy': "frame-ancestors 'self'",
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const MAGIC = {
  jpg: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  webp: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  pdf: (b) => b.toString('latin1', 0, 5) === '%PDF-',
};

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function checkPublish({ content, files = [], baseSha, message }) {
  const bad = (text) => { throw new HttpError(400, text); };
  const problems = validateContent(content);
  if (problems.length) bad(`Konten tidak valid — ${problems[0].path}: ${problems[0].message}`);
  if (typeof baseSha !== 'string' || !baseSha) bad('Versi dasar konten tidak ada.');
  if (typeof message !== 'string' || !message.trim() || message.length > 500) bad('Pesan commit wajib diisi (maksimal 500 karakter).');
  if (!Array.isArray(files) || files.length > 3) bad('Maksimal 3 file per publikasi.');
  for (const f of files) {
    if (typeof f?.path !== 'string' || !UPLOAD_PATH.test(f.path)) bad('Path unggahan ditolak.');
    if (typeof f.base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(f.base64)) bad('Isi file tidak valid.');
    const data = Buffer.from(f.base64, 'base64');
    if (data.length > MAX_FILE) bad('Ukuran file maksimal 5 MB.');
    if (!MAGIC[f.path.split('.').pop()](data)) bad(`Isi ${f.path} tidak cocok dengan jenis filenya.`);
  }
  return { content, files: files.map(({ path, base64 }) => ({ path, base64 })), baseSha, message: message.trim() };
}

async function readJson(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'Permintaan terlalu besar.');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (value && typeof value === 'object') return value;
  } catch { /* ditolak di bawah */ }
  throw new HttpError(400, 'JSON tidak valid.');
}

export function createApp({ auth, getClient, root, repoLabel, allowedHosts = [], secureCookie = false, log = console.log }) {
  const hosts = new Set(['localhost', '127.0.0.1', '[::1]', ...allowedHosts.map((h) => h.toLowerCase())]);
  const dist = resolve(root);
  let publishing = false;

  const send = (res, status, body, headers = {}) => { res.writeHead(status, { ...SECURITY, ...headers }); res.end(body); };
  const json = (res, status, body, headers = {}) => send(res, status, JSON.stringify(body), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  const cookie = (value, extra = '') => `${COOKIE}=${value}; Path=${BASE}; HttpOnly; SameSite=Strict${secureCookie ? '; Secure' : ''}${extra}`;
  const tokenOf = (req) => (req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).find(([k]) => k === COOKIE)?.[1];

  // Kesalahan GitHub menjadi 502 agar tidak disangka sesi login berakhir.
  async function github(fn) {
    try { return await fn(await getClient()); } catch (e) {
      if (e instanceof ConflictError) throw new HttpError(409, e.message);
      if (e instanceof HttpError) throw e;
      log(`github: ${e.message}${e.cause ? ` (${e.cause.code || e.cause.message})` : ''}`);
      throw new HttpError(502, e.status ? e.message : 'Server tidak dapat menghubungi GitHub. Periksa proxy, CA, dan log container.');
    }
  }

  async function api(req, res, route) {
    const token = tokenOf(req);
    if (req.method === 'POST') {
      // Anti-CSRF: hanya JSON dari origin yang sama.
      let origin = '';
      try { origin = new URL(req.headers.origin).host; } catch { /* kosong atau "null" */ }
      if (origin !== req.headers.host || !String(req.headers['content-type']).startsWith('application/json')) throw new HttpError(403, 'Permintaan lintas-origin ditolak.');
    }
    if (route === 'POST login') {
      const result = await auth.login(await readJson(req, 4096));
      log(`login ${result.status === 200 ? 'berhasil' : `ditolak (${result.status})`}`);
      if (result.status !== 200) return json(res, result.status, { error: result.error });
      auth.logout(token);
      return json(res, 200, { user: result.user, repo: repoLabel }, { 'Set-Cookie': cookie(result.token) });
    }
    const session = await auth.session(token, { touch: route !== 'GET session' });
    if (!session) throw new HttpError(401, 'Belum login atau sesi berakhir.');
    switch (route) {
      case 'GET session': return json(res, 200, { user: session.user, repo: repoLabel });
      case 'POST touch': return json(res, 200, {});
      case 'POST logout': auth.logout(token); return json(res, 200, {}, { 'Set-Cookie': cookie('', '; Max-Age=0') });
      case 'GET content': return json(res, 200, await github((c) => c.load()));
      case 'POST publish': {
        const input = checkPublish(await readJson(req, 22 * 1024 * 1024));
        if (publishing) throw new HttpError(409, 'Publikasi lain sedang berjalan.');
        publishing = true;
        try {
          const result = await github((c) => c.publish(input));
          log(`publish ${result.commitSha} oleh ${session.user}`);
          return json(res, 200, result);
        } finally { publishing = false; }
      }
      default: throw new HttpError(404, 'Tidak ditemukan.');
    }
  }

  async function serveFile(req, res, path) {
    let relative;
    try { relative = decodeURIComponent(path.slice(BASE.length)); } catch { throw new HttpError(400, 'URL tidak valid.'); }
    let file = resolve(dist, relative);
    if (relative.includes('\0') || (file !== dist && !file.startsWith(dist + sep))) throw new HttpError(404, 'Tidak ditemukan.');
    let info = await stat(file).catch(() => null);
    if (info?.isDirectory()) {
      if (!path.endsWith('/')) return send(res, 302, '', { Location: `${path}/` });
      file = join(file, 'index.html');
      info = await stat(file).catch(() => null);
    }
    let body;
    if (info?.isFile()) body = await readFile(file);
    else if (UPLOAD_PATH.test(`public/${relative}`) && (await auth.session(tokenOf(req)))) {
      body = Buffer.from(await github((c) => c.asset(`public/${relative}`)), 'base64');
    } else throw new HttpError(404, 'Tidak ditemukan.');
    send(res, 200, req.method === 'HEAD' ? '' : body, {
      'Content-Type': TYPES[extname(file)] || 'application/octet-stream',
      'Content-Length': body.length,
      'Cache-Control': relative.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
  }

  const server = createServer(async (req, res) => {
    try {
      // Tolak nama host asing (DNS rebinding).
      const host = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
      if (!hosts.has(host)) throw new HttpError(421, 'Host tidak diizinkan. Tambahkan ke ALLOWED_HOSTS bila memang milik Anda.');
      const path = req.url.split('?')[0];
      if (path.startsWith(`${BASE}api/`)) return await api(req, res, `${req.method} ${path.slice(BASE.length + 4)}`);
      if (!['GET', 'HEAD'].includes(req.method)) throw new HttpError(405, 'Metode tidak diizinkan.');
      if (path === '/' || path === BASE.slice(0, -1)) return send(res, 302, '', { Location: BASE });
      if (!path.startsWith(BASE)) throw new HttpError(404, 'Tidak ditemukan.');
      return await serveFile(req, res, path);
    } catch (e) {
      if (!(e instanceof HttpError)) log(`error: ${e.stack || e}`);
      if (res.headersSent) return res.end();
      return json(res, e.status || 500, { error: e instanceof HttpError ? e.message : 'Kesalahan server.' }, { Connection: 'close' });
    }
  });
  server.requestTimeout = 60_000;
  return server;
}

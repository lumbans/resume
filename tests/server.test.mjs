import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { base32Encode, createAuth, hashPassword, matchTotp, totpCode } from '../server/auth.mjs';
import { createApp } from '../server/app.mjs';
import { ConflictError } from '../server/github.mjs';

const content = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'));
const secret = base32Encode(Buffer.from('12345678901234567890'));
const password = 'kata-sandi-panjang';
const account = { version: 'v1', username: 'admin', password: await hashPassword(password), totpSecret: secret, githubToken: 'rahasia' };

test('TOTP sesuai vektor uji RFC 6238', () => {
  for (const [seconds, code] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [2000000000, '279037']]) assert.equal(totpCode(secret, Math.floor(seconds / 30)), code);
  assert.equal(matchTotp(secret, '287082', 59_000 + 90_000), null);
});

function clock() {
  let t = 1_700_000_000_000;
  let acc = account;
  const auth = createAuth({ loadAccount: async () => acc, now: () => t });
  const good = () => ({ username: 'admin', password, code: totpCode(secret, Math.floor(t / 30000)) });
  return { auth, good, tick: (ms) => { t += ms; }, setAccount: (a) => { acc = a; } };
}

test('setiap faktor wajib benar dan kode tidak bisa dipakai ulang', async () => {
  const { auth, good } = clock();
  for (const wrong of [{ username: 'x' }, { password: 'salah' }, { code: '000000' }]) assert.equal((await auth.login({ ...good(), ...wrong })).status, 401);
  const input = good();
  assert.equal((await auth.login(input)).status, 200);
  assert.equal((await auth.login(input)).status, 401);
});

test('terkunci setelah 5 kegagalan, termasuk percobaan paralel, lalu terbuka lagi', async () => {
  const { auth, good, tick } = clock();
  const results = await Promise.all(Array.from({ length: 5 }, () => auth.login({ ...good(), password: 'salah' })));
  assert.ok(results.every((r) => r.status === 401));
  assert.equal((await auth.login(good())).status, 429);
  tick(15 * 60_000 + 1);
  assert.equal((await auth.login(good())).status, 200);
});

test('sesi berakhir karena diam, usia maksimum, atau akun diganti', async () => {
  const { auth, good, tick, setAccount } = clock();
  const idle = (await auth.login(good())).token;
  tick(29 * 60_000); assert.ok(await auth.session(idle));
  tick(2 * 60_000); assert.equal(await auth.session(idle), null);
  const old = (await auth.login(good())).token;
  for (let i = 0; i < 23; i += 1) { tick(20 * 60_000); assert.ok(await auth.session(old, { touch: true })); }
  tick(21 * 60_000); assert.equal(await auth.session(old, { touch: true }), null);
  const replaced = (await auth.login(good())).token;
  setAccount({ ...account, version: 'v2' });
  assert.equal(await auth.session(replaced), null);
});

async function start(t) {
  const root = mkdtempSync(join(tmpdir(), 'dist-'));
  mkdirSync(join(root, 'admin'));
  writeFileSync(join(root, 'index.html'), 'situs');
  writeFileSync(join(root, 'admin', 'index.html'), 'admin');
  writeFileSync(join(root, '..', 'bocor.txt'), 'rahasia');
  const published = [];
  const client = {
    load: async () => ({ content, sha: 's1' }),
    publish: async (input) => { if (input.baseSha !== 's1') throw new ConflictError('konflik'); published.push(input); return { commitSha: 'c', contentSha: 's2', url: 'u' }; },
    asset: async () => Buffer.from('gambar').toString('base64'),
  };
  const { auth, good } = clock();
  const server = createApp({ auth, getClient: async () => client, root, repoLabel: 'o/r@b', log: () => {} });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const port = server.address().port;
  const call = (path, { body, headers = {}, method = body === undefined ? 'GET' : 'POST' } = {}) => new Promise((resolve, reject) => {
    const post = method === 'POST' ? { origin: `http://localhost:${port}`, 'content-type': 'application/json' } : {};
    const req = request({ host: '127.0.0.1', port, path, method, headers: { host: `localhost:${port}`, ...post, ...headers } }, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end(body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body));
  });
  return { call, good, published };
}

test('API tertutup tanpa login; login memberi cookie aman; publish dan logout bekerja', async (t) => {
  const { call, good, published } = await start(t);
  const publish = { content, baseSha: 's1', message: 'm', files: [] };
  assert.equal((await call('/resume/api/content')).status, 401);
  assert.equal((await call('/resume/api/publish', { body: publish })).status, 401);
  assert.equal((await call('/resume/images/baru.jpg')).status, 404);
  const login = await call('/resume/api/login', { body: good() });
  assert.equal(login.status, 200);
  const set = login.headers['set-cookie'][0];
  assert.match(set, /HttpOnly; SameSite=Strict/);
  const headers = { cookie: set.split(';')[0] };
  const loaded = await call('/resume/api/content', { headers });
  assert.equal(loaded.status, 200);
  assert.ok(!loaded.text.includes('rahasia') && !login.text.includes('rahasia'));
  assert.equal((await call('/resume/images/baru.jpg', { headers })).text, 'gambar');
  assert.equal((await call('/resume/api/publish', { body: publish, headers })).status, 200);
  assert.equal((await call('/resume/api/publish', { body: { ...publish, baseSha: 'lama' }, headers })).status, 409);
  for (const bad of [
    { content: { ...content, profile: {} } },
    { files: [{ path: '.github/workflows/x.yml', base64: 'AA==' }] },
    { files: [{ path: 'public/images/x.png', base64: Buffer.from('<svg>').toString('base64') }] },
    { message: ' ' },
  ]) assert.equal((await call('/resume/api/publish', { body: { ...publish, ...bad }, headers })).status, 400);
  assert.equal(published.length, 1);
  assert.equal((await call('/resume/api/logout', { body: {}, headers })).status, 200);
  assert.equal((await call('/resume/api/content', { headers })).status, 401);
});

test('permintaan lintas-origin, host asing, dan path traversal ditolak', async (t) => {
  const { call, good } = await start(t);
  for (const headers of [{ origin: 'http://jahat.example' }, { origin: 'null' }, { 'content-type': 'text/plain' }]) assert.equal((await call('/resume/api/login', { body: good(), headers })).status, 403);
  assert.equal((await call('/resume/', { headers: { host: 'jahat.example' } })).status, 421);
  for (const path of ['/resume/../bocor.txt', '/resume/%2e%2e%2fbocor.txt', '/resume/..%2fbocor.txt', '/resume/%00', '/etc/passwd']) {
    const res = await call(path);
    assert.ok(res.status >= 400 && !res.text.includes('rahasia'), path);
  }
  assert.equal((await call('/resume/api/login', { body: 'x'.repeat(10000) })).status, 413);
  assert.equal((await call('/')).headers.location, '/resume/');
  assert.equal((await call('/resume/admin')).headers.location, '/resume/admin/');
  assert.equal((await call('/resume/admin/')).text, 'admin');
});

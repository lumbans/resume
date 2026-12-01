import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateContent } from '../src/shared/validate.js';
import { isSafeAsset, isSafeLink } from '../src/shared/urls.js';
import { ConflictError, createClient, decodeBase64Utf8, encodeBase64Utf8 } from '../server/github.mjs';

const content = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'));

test('konten bawaan valid', () => assert.deepEqual(validateContent(content), []));

test('validasi menolak data berbahaya atau rusak', () => {
  const bad = structuredClone(content);
  bad.profile.github = 'javascript:alert(1)';
  bad.profile.photo = '../secret';
  bad.metrics.items[0].value = '';
  bad.skills.categories[0].skills[0].tier = 'Guru';
  bad.experience.items = 'x';
  const paths = validateContent(bad).map((e) => e.path);
  for (const p of ['profile.github', 'profile.photo', 'metrics.items.0.value', 'skills.categories.0.skills.0.tier', 'experience.items']) assert.ok(paths.includes(p), p);
});

test('aturan URL', () => {
  for (const u of ['javascript:alert(1)', 'JAVASCRIPT:x', 'data:text/html,x', 'http://a.com', '//evil.com']) assert.equal(isSafeLink(u), false, u);
  for (const a of ['//evil.com/x.png', '/etc', 'a/../b', 'javascript:x', 'http://a/b.png']) assert.equal(isSafeAsset(a), false, a);
  assert.ok(isSafeAsset('images/a.jpg'));
});

test('base64 aman untuk UTF-8', () => {
  const s = 'Sopian — “kutipan” é 🚀';
  assert.equal(decodeBase64Utf8(encodeBase64Utf8(s)), s);
});

function fakeGitHub({ remoteSha = 'content-1', refStatus = 200 } = {}) {
  const calls = [];
  let blobs = 0;
  const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
  const fetchImpl = async (url, { method, body, headers }) => {
    const path = url.replace('https://api.github.com/repos/o/r', '');
    calls.push({ method, path, body: body && JSON.parse(body), auth: headers.Authorization });
    if (path === '/git/ref/heads/main') return reply({ object: { sha: 'head-1' } });
    if (path.startsWith('/contents/')) return reply({ sha: remoteSha, content: encodeBase64Utf8(JSON.stringify(content)) });
    if (path === '/git/commits/head-1') return reply({ tree: { sha: 'tree-1' } });
    if (path === '/git/blobs') return reply({ sha: `blob-${++blobs}` });
    if (path === '/git/trees') return reply({ sha: 'tree-2' });
    if (path === '/git/commits') return reply({ sha: 'commit-2' });
    if (path === '/git/refs/heads/main') return reply({}, refStatus);
    if (path === '') return reply({ permissions: { push: true } });
    return reply({}, 404);
  };
  return { calls, client: createClient({ token: 't', owner: 'o', repo: 'r', branch: 'main', fetchImpl }) };
}
const args = { content, baseSha: 'content-1', message: 'm', files: [{ path: 'public/images/abc.jpg', base64: 'AA==' }] };

test('publish membuat satu commit atomik tanpa force', async () => {
  const { client, calls } = fakeGitHub();
  const result = await client.publish(args);
  assert.equal(result.contentSha, 'blob-1');
  const tree = calls.find((c) => c.path === '/git/trees').body;
  assert.equal(tree.base_tree, 'tree-1');
  assert.deepEqual(tree.tree.map((t) => t.path), ['content/site.json', 'public/images/abc.jpg']);
  assert.deepEqual(calls.find((c) => c.path === '/git/commits').body.parents, ['head-1']);
  assert.deepEqual(calls.at(-1).body, { sha: 'commit-2', force: false });
});

test('publish berhenti bila konten remote sudah berubah', async () => {
  const { client, calls } = fakeGitHub({ remoteSha: 'content-9' });
  await assert.rejects(client.publish(args), ConflictError);
  assert.ok(calls.every((c) => c.method === 'GET'));
});

test('publish melaporkan konflik bila branch bergerak', async () => {
  await assert.rejects(fakeGitHub({ refStatus: 422 }).client.publish(args), ConflictError);
});

test('path unggahan di luar folder yang diizinkan ditolak', async () => {
  for (const path of ['.github/workflows/x.yml', 'public/images/../../x.png', 'public/images/x.svg', 'src/a.js']) {
    const { client, calls } = fakeGitHub();
    await assert.rejects(client.publish({ ...args, files: [{ path, base64: 'AA==' }] }), /ditolak/);
    assert.equal(calls.length, 0);
  }
});

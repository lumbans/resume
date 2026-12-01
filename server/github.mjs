// Klien GitHub minimal untuk server CMS. Token tidak pernah dikirim ke browser.
import { serialize } from '../src/shared/serialize.js';

export const CONTENT_PATH = 'content/site.json';
export const UPLOAD_PATH = /^public\/(images|files)\/[a-z0-9][a-z0-9-]*\.(jpg|png|webp|pdf)$/;

export class ConflictError extends Error {}

export function decodeBase64Utf8(b64) {
  return new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
}
export function encodeBase64Utf8(text) {
  let bin = '';
  for (const byte of new TextEncoder().encode(text)) bin += String.fromCharCode(byte);
  return btoa(bin);
}

const HINTS = {
  401: 'Token tidak valid atau kedaluwarsa.',
  403: 'Akses ditolak. Pastikan token punya izin "Contents: Read and write" untuk repo ini (atau tunggu bila terkena rate limit).',
  404: 'Repo, branch, atau file tidak ditemukan — periksa nama dan akses token.',
};

export function createClient({ token, owner, repo, branch, fetchImpl = (...a) => fetch(...a) }) {
  const root = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const ref = branch.split('/').map(encodeURIComponent).join('/');

  async function api(path, { method = 'GET', body } = {}) {
    const res = await fetchImpl(root + path, {
      method,
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    if (res.ok) return res.json();
    const detail = await res.json().catch(() => ({}));
    const error = new Error(HINTS[res.status] || `GitHub ${res.status}: ${detail.message || 'permintaan gagal'}`);
    error.status = res.status;
    throw error;
  }
  const head = async () => (await api(`/git/ref/heads/${ref}`)).object.sha;
  const contentAt = (sha) => api(`/contents/${CONTENT_PATH}?ref=${sha}`);

  return {
    // File biner dari branch (untuk pratinjau unggahan yang belum ada di image Docker).
    async asset(path) {
      const meta = await api(`/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${await head()}`);
      return (await api(`/git/blobs/${meta.sha}`)).content;
    },

    async load() {
      const info = await api('');
      if (info.permissions && !info.permissions.push) throw new Error('Akun/token ini tidak punya izin tulis ke repo.');
      const file = await contentAt(await head());
      return { content: JSON.parse(decodeBase64Utf8(file.content)), sha: file.sha };
    },

    // Satu commit atomik: konten + file unggahan. Tidak pernah force-push.
    async publish({ content, files = [], baseSha, message }) {
      const bad = files.find((f) => !UPLOAD_PATH.test(f.path));
      if (bad) throw new Error(`Path unggahan ditolak: ${bad.path}`);
      const parent = await head();
      if ((await contentAt(parent)).sha !== baseSha) throw new ConflictError('Konten di repo sudah berubah sejak Anda memuatnya. Ekspor draf Anda, lalu muat ulang dari repo.');
      const parentCommit = await api(`/git/commits/${parent}`);
      const blob = async (path, base64) => ({ path, mode: '100644', type: 'blob', sha: (await api('/git/blobs', { method: 'POST', body: { content: base64, encoding: 'base64' } })).sha });
      const tree = [await blob(CONTENT_PATH, encodeBase64Utf8(serialize(content)))];
      for (const f of files) tree.push(await blob(f.path, f.base64));
      const newTree = await api('/git/trees', { method: 'POST', body: { base_tree: parentCommit.tree.sha, tree } });
      const commit = await api('/git/commits', { method: 'POST', body: { message, tree: newTree.sha, parents: [parent] } });
      try {
        await api(`/git/refs/heads/${ref}`, { method: 'PATCH', body: { sha: commit.sha, force: false } });
      } catch (e) {
        if (e.status === 422) throw new ConflictError('Branch berubah saat publikasi, atau branch dilindungi (branch protection). Tidak ada yang ditimpa.');
        throw e;
      }
      return { commitSha: commit.sha, contentSha: tree[0].sha, url: `https://github.com/${owner}/${repo}/commit/${commit.sha}` };
    },
  };
}

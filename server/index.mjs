import { fileURLToPath } from 'node:url';
import { createApp, BASE } from './app.mjs';
import { createAuth } from './auth.mjs';
import { createClient } from './github.mjs';
import { loadAccount, REPO } from './account.mjs';

const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '127.0.0.1';

const server = createApp({
  auth: createAuth({ loadAccount }),
  getClient: async () => createClient({ ...REPO, token: (await loadAccount()).githubToken, fetchImpl: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(30_000) }) }),
  root: process.env.STATIC_DIR || fileURLToPath(new URL('../dist', import.meta.url)),
  repoLabel: `${REPO.owner}/${REPO.repo}@${REPO.branch}`,
  allowedHosts: (process.env.ALLOWED_HOSTS || '').split(',').map((h) => h.trim()).filter(Boolean),
  secureCookie: process.env.COOKIE_SECURE === '1',
});
server.listen(port, host, async () => {
  console.log(`CMS: http://localhost:${port}${BASE}admin/  (repo ${REPO.owner}/${REPO.repo}@${REPO.branch})`);
  if (!(await loadAccount())) console.log('Akun belum dibuat. Jalankan: docker compose run --rm web node server/setup.mjs');
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));

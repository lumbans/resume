import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const DATA_DIR = process.env.DATA_DIR || '/data';
export const REPO = {
  owner: process.env.GITHUB_OWNER || 'lumbans',
  repo: process.env.GITHUB_REPO || 'resume',
  branch: process.env.GITHUB_BRANCH || 'cms-baru',
};
const FILE = join(DATA_DIR, 'auth.json');

export async function loadAccount() {
  try { return JSON.parse(await readFile(FILE, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}
export async function saveAccount(account) {
  await writeFile(`${FILE}.tmp`, JSON.stringify(account), { mode: 0o600 });
  await rename(`${FILE}.tmp`, FILE);
}

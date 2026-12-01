// Membuat atau mengganti akun CMS: password, TOTP, dan token GitHub.
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { hashPassword, matchTotp, MIN_PASSWORD, newTotpSecret } from './auth.mjs';
import { loadAccount, REPO, saveAccount } from './account.mjs';
import { createClient } from './github.mjs';

let muted = false;
const output = new Writable({ write(chunk, enc, done) { if (!muted) process.stdout.write(chunk, enc); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: !!process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
rl.on('SIGINT', () => { process.stdout.write('\nDibatalkan.\n'); process.exit(130); });

async function ask(question, { hidden = false } = {}) {
  process.stdout.write(question);
  muted = hidden;
  const { value, done } = await lines.next();
  muted = false;
  if (hidden) process.stdout.write('\n');
  if (done) { console.error('\nInput berakhir sebelum setup selesai.'); process.exit(1); }
  return value;
}

const old = await loadAccount();
if (old) console.log(`Akun "${old.username}" sudah ada dan akan diganti.`);

const username = (await ask('Username: ')).trim();
if (!username) { console.error('Username wajib diisi.'); process.exit(1); }
let password;
for (;;) {
  password = await ask(`Password (minimal ${MIN_PASSWORD} karakter): `, { hidden: true });
  if (password.length < MIN_PASSWORD) { console.log('Terlalu pendek.'); continue; }
  if ((await ask('Ulangi password: ', { hidden: true })) === password) break;
  console.log('Tidak sama.');
}
const keep = old?.githubToken ? ' (kosongkan untuk memakai yang lama)' : '';
const githubToken = (await ask(`Token GitHub fine-grained${keep}: `, { hidden: true })).trim() || old?.githubToken;
if (!githubToken) { console.error('Token GitHub wajib diisi.'); process.exit(1); }

const totpSecret = newTotpSecret();
const label = encodeURIComponent(`Resume CMS:${username}`);
console.log(`
Tambahkan akun di aplikasi authenticator (pilih "masukkan kunci setup", jenis berbasis waktu):
  Kunci : ${totpSecret.match(/.{1,4}/g).join(' ')}
  URI   : otpauth://totp/${label}?secret=${totpSecret}&issuer=Resume%20CMS
Jangan bagikan kunci ini.
`);
for (let i = 0; ; i += 1) {
  if (matchTotp(totpSecret, (await ask('Kode 6 digit dari aplikasi: ')).trim()) !== null) break;
  if (i >= 4) { console.error('Kode terus salah. Periksa jam server dan ponsel, lalu ulangi setup.'); process.exit(1); }
  console.log('Kode salah, coba lagi.');
}
await saveAccount({ version: randomUUID(), username, password: await hashPassword(password), totpSecret, githubToken });
console.log('Akun tersimpan.');
rl.close();

process.stdout.write(`Memeriksa akses ke ${REPO.owner}/${REPO.repo}@${REPO.branch} ... `);
try {
  await createClient({ ...REPO, token: githubToken }).load();
  console.log('berhasil.');
} catch (e) {
  console.log(`GAGAL: ${e.message}${e.cause ? ` (${e.cause.code || e.cause.message})` : ''}`);
  console.log('Login tetap bisa dipakai. Perbaiki token, branch, atau proxy sebelum mempublikasikan.');
}
process.exit(0);

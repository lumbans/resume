// Password (scrypt), TOTP (RFC 6238), sesi di memori, dan pembatasan percobaan login.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const SCRYPT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
export const MIN_PASSWORD = 12;

export async function hashPassword(password, salt = randomBytes(16)) {
  const hash = await scryptAsync(password.normalize('NFKC'), salt, 64, SCRYPT);
  return { salt: salt.toString('base64'), hash: hash.toString('base64') };
}
export async function verifyPassword(password, stored) {
  const { hash } = await hashPassword(password, Buffer.from(stored.salt, 'base64'));
  return safeEqual(hash, stored.hash);
}
function safeEqual(a, b) {
  const x = createHash('sha256').update(String(a)).digest();
  const y = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(x, y);
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(buffer) {
  let bits = '';
  for (const byte of buffer) bits += byte.toString(2).padStart(8, '0');
  return bits.match(/.{1,5}/g).map((c) => ALPHABET[parseInt(c.padEnd(5, '0'), 2)]).join('');
}
export function base32Decode(text) {
  let bits = '';
  for (const char of text.replace(/[\s=]/g, '').toUpperCase()) {
    const i = ALPHABET.indexOf(char);
    if (i < 0) throw new Error('Secret base32 tidak valid.');
    bits += i.toString(2).padStart(5, '0');
  }
  return Buffer.from((bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2)));
}
export const newTotpSecret = () => base32Encode(randomBytes(20));
export function totpCode(secret, counter) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const mac = createHmac('sha1', base32Decode(secret)).update(msg).digest();
  const offset = mac[mac.length - 1] & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
// Toleransi ±1 langkah (30 detik). Mengembalikan counter yang cocok, atau null.
export function matchTotp(secret, code, now = Date.now()) {
  const current = Math.floor(now / 30000);
  let match = null;
  for (const counter of [current - 1, current, current + 1]) if (safeEqual(totpCode(secret, counter), code)) match = counter;
  return match;
}

export function createAuth({ loadAccount, now = () => Date.now(), maxFailures = 5, lockMs = 15 * 60_000, idleMs = 30 * 60_000, maxAgeMs = 8 * 3600_000 }) {
  const sessions = new Map();
  let failures = 0;
  let lockedUntil = 0;
  let lastCounter = 0;
  let queue = Promise.resolve();
  let waiting = 0;
  const key = (token) => createHash('sha256').update(token).digest('hex');

  async function attempt({ username, password, code }) {
    const wait = lockedUntil - now();
    if (wait > 0) return { status: 429, error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.` };
    const account = await loadAccount();
    if (!account) return { status: 503, error: 'Akun belum dibuat. Jalankan setup di server.' };
    // Semua faktor selalu diperiksa agar waktu respons tidak membocorkan faktor mana yang salah.
    const passwordOk = await verifyPassword(String(password ?? ''), account.password);
    const userOk = safeEqual(String(username ?? ''), account.username);
    const counter = matchTotp(account.totpSecret, String(code ?? ''), now());
    if (!(passwordOk && userOk && counter !== null && counter > lastCounter)) {
      failures += 1;
      if (failures >= maxFailures) { lockedUntil = now() + lockMs; failures = 0; }
      return { status: 401, error: 'Username, password, atau kode salah (kode hanya berlaku sekali).' };
    }
    failures = 0;
    lastCounter = counter;
    for (const [k, s] of sessions) if (expired(s)) sessions.delete(k);
    const token = randomBytes(32).toString('base64url');
    sessions.set(key(token), { user: account.username, version: account.version, created: now(), seen: now() });
    return { status: 200, token, user: account.username };
  }
  const expired = (s) => now() - s.seen > idleMs || now() - s.created > maxAgeMs;

  return {
    // Diproses satu per satu: percobaan paralel tidak bisa melewati batas dan memori scrypt terkendali.
    login(input) {
      if (waiting >= 5) return Promise.resolve({ status: 429, error: 'Server sibuk. Coba lagi sebentar.' });
      waiting += 1;
      const result = queue.then(() => attempt(input)).finally(() => { waiting -= 1; });
      queue = result.catch(() => {});
      return result;
    },
    async session(token, { touch = false } = {}) {
      if (!token) return null;
      const s = sessions.get(key(token));
      if (!s) return null;
      // Menjalankan setup ulang (akun berubah) membatalkan semua sesi lama.
      if (expired(s) || (await loadAccount())?.version !== s.version) { sessions.delete(key(token)); return null; }
      if (touch) s.seen = now();
      return { user: s.user };
    },
    logout(token) { if (token) sessions.delete(key(token)); },
  };
}

// Panggilan ke server CMS. Sesi dibawa cookie HttpOnly; tidak ada rahasia di JavaScript.
const root = `${import.meta.env.BASE_URL}api/`;

export async function api(path, body) {
  let res;
  try {
    res = await fetch(root + path, { method: body ? 'POST' : 'GET', cache: 'no-store', headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  } catch { throw new Error('Server CMS tidak dapat dihubungi.'); }
  const data = await res.json().catch(() => null);
  if (res.ok && data) return data;
  const error = new Error(data?.error || `Server CMS tidak tersedia (HTTP ${res.status}).`);
  error.status = res.status;
  throw error;
}

import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import bundled from '../../content/site.json';
import { SCHEMA } from '../shared/schema.js';
import { validateContent } from '../shared/validate.js';
import { serialize } from '../shared/serialize.js';
import { api } from './api.js';
import { prepareUpload } from './uploads.js';
import { EditorContext, Fields } from './fields.jsx';
import './admin.css';

const DRAFT = 'resume-cms:draft';
const PING_MS = 60 * 1000;
// localStorage hanya untuk draf konten — tidak pernah untuk password, kode, atau token.
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* diblokir */ } },
};
const same = (a, b) => serialize(a) === serialize(b);
const assetPaths = (c) => [c.profile?.photo, c.profile?.cvFile, c.hero?.background].filter(Boolean);

function Login({ onLogin, notice }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setError('');
    try {
      const session = await api('login', Object.fromEntries(new FormData(form)));
      form.reset();
      onLogin(session);
    } catch (err) {
      form.elements.code.value = '';
      form.elements.password.value = '';
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Login CMS Resume</h1>
        {notice && <p role="status" className="rounded-md bg-blue-50 p-3 text-sm text-blue-900">{notice}</p>}
        <label className="label block">Username<input name="username" required autoFocus autoComplete="username" autoCapitalize="none" spellCheck="false" className="input mt-1" /></label>
        <label className="label block">Password<input name="password" type="password" required autoComplete="current-password" className="input mt-1" /></label>
        <label className="label block">Kode authenticator<input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" placeholder="6 digit" className="input mt-1" /></label>
        {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
        <button className="btn-main w-full" disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
      </form>
    </main>
  );
}

function PublishDialog({ changed, files, busy, onCancel, onPublish }) {
  const ref = useRef(null);
  const [message, setMessage] = useState(`content: perbarui ${changed.join(', ') || 'file'}`);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }} className="w-full max-w-lg rounded-xl p-6 backdrop:bg-slate-900/50">
      <h2 className="mb-3 text-lg font-bold">Publikasikan perubahan</h2>
      <p className="text-sm">Bagian berubah: <strong>{changed.join(', ') || '—'}</strong></p>
      <p className="mb-4 text-sm">File baru: {files.length ? files.map((f) => f.path).join(', ') : 'tidak ada'}</p>
      <p className="mb-4 rounded-md bg-amber-50 p-3 text-xs text-amber-900">Semua yang dipublikasikan bersifat publik dan tetap ada di riwayat Git walaupun kelak dihapus.</p>
      <label className="label">Pesan commit<input className="input mt-1" value={message} onChange={(e) => setMessage(e.target.value)} /></label>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn" disabled={busy} onClick={onCancel}>Batal</button>
        <button type="button" className="btn-main" disabled={busy || !message.trim()} onClick={() => onPublish(message.trim())}>{busy ? 'Mempublikasikan…' : 'Commit & publikasikan'}</button>
      </div>
    </dialog>
  );
}

function Preview({ content, uploads }) {
  const frame = useRef(null);
  const [ready, setReady] = useState(0);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const onMessage = (e) => { if (e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === 'cms:ready') setReady((n) => n + 1); };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  useEffect(() => {
    if (!ready) return undefined;
    const t = setTimeout(() => {
      const assets = Object.fromEntries(Object.entries(uploads).map(([k, v]) => [k, v.url]));
      frame.current?.contentWindow?.postMessage({ type: 'cms:content', content, assets }, location.origin);
    }, 250);
    return () => clearTimeout(t);
  }, [content, uploads, ready]);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2 text-sm font-semibold">Pratinjau draf<button type="button" className="btn" onClick={() => setMobile(!mobile)}>{mobile ? 'Lebar penuh' : 'Tampilan ponsel'}</button></div>
      <iframe ref={frame} title="Pratinjau situs" src={`${import.meta.env.BASE_URL}?preview=1`} className={`mx-auto min-h-0 flex-1 border-0 bg-white ${mobile ? 'w-[390px] max-w-full' : 'w-full'}`} />
    </div>
  );
}

function App() {
  const initial = useMemo(() => store.get(DRAFT), []);
  const usableDraft = initial?.content?.profile ? initial : null;
  const [content, setContent] = useState(usableDraft?.content || bundled);
  const [base, setBase] = useState({ content: bundled, sha: usableDraft?.sha || null });
  const [uploads, setUploads] = useState({});
  const [lost, setLost] = useState(usableDraft?.pending || []);
  const [session, setSession] = useState(undefined); // undefined = memeriksa, null = belum login
  const [loaded, setLoaded] = useState(false);
  const [loginNotice, setLoginNotice] = useState('');
  const [active, setActive] = useState('profile');
  const [preview, setPreview] = useState(() => window.innerWidth >= 1280);
  const [notice, setNotice] = useState(usableDraft ? { text: 'Draf lokal dipulihkan.' } : null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const used = assetPaths(content);
  const files = Object.values(uploads).filter((u) => !u.committed && used.includes(u.path)).map((u) => ({ path: `public/${u.path}`, base64: u.base64 }));
  const changed = SCHEMA.filter((g) => JSON.stringify(content[g.key]) !== JSON.stringify(base.content[g.key])).map((g) => g.key);
  const dirty = !same(content, base.content) || files.length > 0;
  const errors = useMemo(() => {
    const list = validateContent(content);
    for (const [path, value] of [['profile.photo', content.profile?.photo], ['profile.cvFile', content.profile?.cvFile], ['hero.background', content.hero?.background]]) {
      if (lost.includes(value) && !uploads[value]) list.push({ path, message: 'File unggahan hilang setelah halaman dimuat ulang — unggah lagi.' });
    }
    return list;
  }, [content, uploads, lost]);

  useEffect(() => {
    if (!dirty) { store.del(DRAFT); return undefined; }
    const t = setTimeout(() => {
      const pending = [...new Set([...lost, ...files.map((f) => f.path.replace('public/', ''))])].filter((p) => used.includes(p));
      if (!store.set(DRAFT, { content, sha: base.sha, pending })) setNotice({ error: true, text: 'Draf tidak dapat disimpan di browser. Gunakan Ekspor.' });
    }, 400);
    return () => clearTimeout(t);
  }, [content, uploads, dirty]); // eslint-disable-line

  useEffect(() => {
    const warn = (e) => { if (files.length) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [files.length]);

  function signedOut(text) {
    setSession(null); setLoaded(false); setConfirming(false); setBusy(false); setLoginNotice(text);
  }
  const expired = () => signedOut('Sesi berakhir. Masuk lagi; draf Anda masih ada.');
  const fail = (e) => { if (e.status === 401) expired(); else setNotice({ error: true, text: e.message }); };

  useEffect(() => {
    api('session').then(signedIn).catch((e) => { setSession(null); if (e.status !== 401) setLoginNotice(e.message); });
  }, []); // eslint-disable-line

  // Aktivitas memperpanjang sesi di server; bila sesi sudah berakhir, kembali ke halaman login.
  useEffect(() => {
    if (!session) return undefined;
    let active = false;
    const mark = () => { active = true; };
    const events = ['pointerdown', 'keydown'];
    events.forEach((e) => window.addEventListener(e, mark));
    const timer = setInterval(() => {
      const request = active ? api('touch', {}) : api('session');
      active = false;
      request.catch((e) => { if (e.status === 401) expired(); });
    }, PING_MS);
    return () => { clearInterval(timer); events.forEach((e) => window.removeEventListener(e, mark)); };
  }, [session]); // eslint-disable-line

  function signedIn(next) {
    setSession(next); setLoginNotice('');
    load(next);
  }

  // Selalu dipanggil dari state terbaru: lewat ref agar draf tidak tertimpa nilai lama.
  const latest = useRef({});
  latest.current = { content, base };

  async function load(current = session) {
    setBusy(true);
    try {
      const remote = await api('content');
      const now = latest.current;
      const hasDraft = !same(now.content, now.base.content) && !same(now.content, remote.content);
      const keep = hasDraft && (now.base.sha === remote.sha || window.confirm('Anda punya draf lokal yang berbeda dari isi repo.\n\nOK = pakai draf (publikasi akan menimpa isi repo dengan draf ini)\nBatal = buang draf dan muat isi repo'));
      if (!keep) { setContent(remote.content); setUploads({}); setLost([]); store.del(DRAFT); }
      setBase(remote); setLoaded(true);
      setNotice({ text: `Konten dimuat dari ${current.repo}.${keep ? ' Draf lokal dipertahankan.' : ''}` });
    } catch (e) { fail(e); }
    setBusy(false);
  }

  async function publish(message) {
    setBusy(true);
    try {
      const result = await api('publish', { content, files, baseSha: base.sha, message });
      setBase({ content, sha: result.contentSha });
      setUploads((u) => Object.fromEntries(Object.entries(u).map(([k, v]) => [k, used.includes(k) ? { ...v, committed: true } : v])));
      setLost([]); store.del(DRAFT);
      setNotice({ text: 'Commit berhasil.', links: [['Lihat commit', result.url], ['Status deploy', result.url.replace(/commit\/.*/, 'actions')]] });
    } catch (e) { fail(e); }
    setBusy(false); setConfirming(false);
  }

  async function logout() {
    try { await api('logout', {}); } catch (e) { if (e.status !== 401) { fail(e); return; } }
    signedOut('Anda sudah keluar.');
  }

  async function upload(file, kind) {
    const item = await prepareUpload(file, kind);
    setUploads((u) => ({ ...u, [item.path]: item }));
    return item.path;
  }

  function exportDraft() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([serialize(content)], { type: 'application/json' }));
    a.download = 'site.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importDraft(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const next = JSON.parse(await file.text());
      const problems = validateContent(next);
      if (problems.length) throw new Error(`${problems[0].path}: ${problems[0].message} (${problems.length} masalah)`);
      setContent(next); setNotice({ text: 'File diimpor sebagai draf.' });
    } catch (err) { setNotice({ error: true, text: `Impor ditolak — ${err.message}` }); }
  }

  function discard() {
    if (!window.confirm('Buang semua perubahan yang belum dipublikasikan?')) return;
    setContent(base.content); setUploads({}); setLost([]); store.del(DRAFT); setNotice(null);
  }

  const group = SCHEMA.find((g) => g.key === active);
  const publishHint = !loaded ? 'Konten repo belum dimuat' : errors.length ? 'Perbaiki kesalahan dulu' : !dirty ? 'Belum ada perubahan' : '';

  if (session === undefined) return <p className="p-6 text-sm text-slate-600">Memuat…</p>;
  if (!session) return <Login onLogin={signedIn} notice={loginNotice} />;

  return (
    <EditorContext.Provider value={{ errors, uploads, upload }}>
      <div className="flex h-screen flex-col">
        <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <h1 className="mr-auto text-lg font-bold">CMS Resume <span className={`ml-2 text-xs font-medium ${dirty ? 'text-amber-700' : 'text-slate-500'}`}>{dirty ? '● Ada perubahan belum dipublikasikan' : 'Tidak ada perubahan'}</span></h1>
          <button type="button" className="btn" onClick={() => setPreview(!preview)}>{preview ? 'Tutup pratinjau' : 'Pratinjau'}</button>
          <label className="btn cursor-pointer">Impor<input type="file" accept="application/json,.json" className="sr-only" onChange={importDraft} /></label>
          <button type="button" className="btn" onClick={exportDraft}>Ekspor</button>
          <button type="button" className="btn" disabled={!dirty} onClick={discard}>Buang draf</button>
          {!loaded && <button type="button" className="btn" disabled={busy} onClick={() => load()}>Muat dari repo</button>}
          <button type="button" className="btn" onClick={logout}>Keluar ({session.user})</button>
          <button type="button" className="btn-main" disabled={!!publishHint || busy} title={publishHint} onClick={() => setConfirming(true)}>Publikasikan</button>
        </header>
        {notice && (
          <div role="status" className={`flex flex-wrap items-center gap-3 px-4 py-2 text-sm ${notice.error ? 'bg-red-100 text-red-800' : 'bg-blue-50 text-blue-900'}`}>
            <span>{notice.text}</span>
            {notice.links?.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{label}</a>)}
            <button type="button" className="ml-auto font-semibold" onClick={() => setNotice(null)}>Tutup</button>
          </div>
        )}
        {errors.length > 0 && (
          <div role="alert" className="max-h-24 overflow-y-auto bg-red-50 px-4 py-2 text-xs text-red-800">
            <strong>{errors.length} masalah:</strong>{' '}
            {errors.map((e, i) => <button type="button" key={i} className="mr-3 underline" onClick={() => setActive(e.path.split('.')[0])}>{e.path}: {e.message}</button>)}
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <nav aria-label="Bagian konten" className="flex flex-shrink-0 gap-1 overflow-auto border-b border-slate-200 bg-white p-2 md:w-52 md:flex-col md:border-b-0 md:border-r">
            {SCHEMA.map((g) => {
              const count = errors.filter((e) => e.path.startsWith(`${g.key}.`)).length;
              return (
                <button type="button" key={g.key} aria-current={g.key === active} onClick={() => setActive(g.key)} className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm ${g.key === active ? 'bg-blue-700 text-white' : 'hover:bg-slate-100'}`}>
                  <span>{g.label}{changed.includes(g.key) ? ' •' : ''}</span>{count > 0 && <span className="rounded-full bg-red-600 px-2 text-xs text-white">{count}</span>}
                </button>
              );
            })}
          </nav>
          <main className={`min-h-0 flex-1 overflow-y-auto p-4 ${preview ? 'hidden lg:block lg:max-w-xl' : ''}`}>
            <div className="mx-auto max-w-3xl space-y-4" key={group.key}>
              <h2 className="text-xl font-bold">{group.label}</h2>
              <Fields fields={group.fields} value={content[group.key]} path={group.key} onChange={(v) => setContent((c) => ({ ...c, [group.key]: v }))} />
            </div>
          </main>
          {preview && <aside className="min-h-0 flex-1 border-l border-slate-200"><Preview content={content} uploads={uploads} /></aside>}
        </div>
      </div>
      {confirming && <PublishDialog changed={changed} files={files} busy={busy} onCancel={() => setConfirming(false)} onPublish={publish} />}
    </EditorContext.Provider>
  );
}

// Tolak dibingkai halaman lain (clickjacking); GitHub Pages tidak mendukung header frame-ancestors.
if (window.top === window) createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);

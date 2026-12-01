# Resume — frontend + CMS

Situs publik statis (React + Vite + Tailwind) di GitHub Pages. CMS adalah server Node kecil yang dijalankan sendiri di Docker, dengan login **password + TOTP**. Konten ada di `content/site.json`; CMS menyimpannya sebagai commit lewat GitHub API.

```
Browser ──login──▶ CMS (Docker, 127.0.0.1) ──commit──▶ GitHub ──Actions (branch main)──▶ GitHub Pages
```

Halaman admin **tidak** ikut dalam build GitHub Pages.

## Pasang CMS

1. Siapkan branch tujuan. Bawaan: `cms-baru`.

   > **Perhatian:** di repo `lumbans/resume`, branch `main` berisi source code situs yang lama dan `gh-pages` berisi hasil build. Jangan force-push ke `main`.

   ```
   git init && git checkout -b cms-baru
   git add . && git status          # pastikan tidak ada file rahasia
   git commit -m "Frontend dan CMS"
   git remote add origin https://github.com/lumbans/resume.git
   git push -u origin cms-baru
   ```
   Push yang memuat `.github/workflows` memerlukan kredensial dengan izin Workflows.

2. Buat token GitHub untuk CMS: **Fine-grained personal access token**, hanya repo `resume`, izin **Contents: Read and write**, masa berlaku pendek.

3. Buat akun (meminta username, password minimal 12 karakter, token, lalu menampilkan kunci TOTP):
   ```
   docker compose run --rm --build web node server/setup.mjs
   ```

4. Jalankan dan buka `http://localhost:8080/resume/admin/`:
   ```
   docker compose up --build -d
   ```

Di belakang proxy dan memakai `sudo`: `sudo --preserve-env=HTTP_PROXY,HTTPS_PROXY,NO_PROXY docker compose ...`

Akses dari komputer lain: `ssh -L 8080:127.0.0.1:8080 user@server`, lalu buka alamat `localhost` yang sama.

Ganti password, TOTP, atau token: ulangi langkah 3 (semua sesi lama batal). Percobaan login yang terkunci terbuka setelah 15 menit atau `docker compose restart web`.

## Memindahkan situs publik (belum dilakukan)

Workflow hanya men-deploy branch `main` dan memerlukan **Settings → Pages → Source: GitHub Actions**. Sebelum menggabungkan `cms-baru` ke `main`: cadangkan `main` ke branch lain, bandingkan source lama dengan proyek ini, gabungkan lewat pull request, lalu set `GITHUB_BRANCH=main`.

## Memakai CMS

- Pilih bagian di kiri, edit, lihat **Pratinjau**.
- Draf teks tersimpan otomatis di browser. File yang diunggah tetapi belum dipublikasikan hilang bila halaman dimuat ulang.
- **Publikasikan** membuat satu commit. Situs publik berubah hanya bila commit masuk ke `main` dan workflow selesai.
- Membatalkan publikasi: `git revert <commit>` lalu push.
- **Ekspor/Impor** untuk cadangan `site.json`.

## Docker Compose

| Perintah | Fungsi |
|---|---|
| `docker compose up --build -d` | Jalankan CMS (dan pratinjau situs di `/resume/`) |
| `docker compose logs -f web` | Log login, publikasi, dan kesalahan GitHub |
| `docker compose --profile dev up --build dev` | Hot reload di port 5173; service `web` harus jalan |
| `docker compose down` | Hentikan |
| `docker compose down -v` | Hentikan dan **hapus akun** beserta volume |

Linux saja (memakai `network_mode: host`). Pratinjau memakai kode saat image dibangun: setelah mengubah kode, jalankan ulang dengan `--build`.

## Model keamanan

| Risiko | Kontrol | Sisa risiko |
|---|---|---|
| Tebak password | Password + TOTP; scrypt; 5 kegagalan mengunci 15 menit; diproses satu per satu | Pihak yang bisa menjangkau port dapat sengaja mengunci akun |
| Pemutaran ulang kode | Kode TOTP sekali pakai | Catatan ini di memori; hilang saat server dimulai ulang (jendela ±90 detik) |
| Pembajakan sesi | Cookie HttpOnly, SameSite=Strict; diam 30 menit; maksimum 8 jam; sesi di memori | HTTP polos: aman hanya lewat localhost atau SSH tunnel |
| CSRF, DNS rebinding | Cek Origin dan Content-Type; daftar host yang diizinkan | — |
| Cookie lintas port | — | Cookie `localhost` tidak dipisah per port: aplikasi lain di localhost pada path `/resume/` dapat menerimanya |
| Pencurian token GitHub | Hanya di server, tidak dikirim ke browser | Tersimpan **tanpa enkripsi** di volume `cms_data`, begitu juga kunci TOTP. root atau anggota grup docker dapat membacanya |
| Publikasi berbahaya | Server memvalidasi konten, path, ukuran, dan isi file; tidak force-push | Token tetap berizin Contents; cabut bila bocor |
| Jaringan host | Server hanya mendengar di 127.0.0.1 | Container dapat mengakses layanan di host; pengguna lokal lain di server dapat menjangkau port |
| File unggahan | Gambar di-encode ulang di browser (EXIF/GPS terbuang); SVG ditolak | Metadata PDF tidak dibersihkan |

Jika CMS diakses selain lewat localhost: pasang HTTPS, set `COOKIE_SECURE=1` dan `ALLOWED_HOSTS` pada service `web`. Konfigurasi ini belum disediakan.

## Pengembangan

```
npm ci
npm run dev       # situs; login admin memerlukan server CMS di port 8080 (CMS_API_PORT)
npm test
npm run build     # situs publik; CMS_BUILD=1 npm run build menyertakan admin
```

Domain sendiri: build dengan `SITE_BASE=/` dan ubah "URL situs" di bagian SEO.

Menambah field: tambahkan di `src/shared/schema.js` (form CMS dan validasi mengikuti), isi di `content/site.json`, lalu tampilkan di komponen terkait.

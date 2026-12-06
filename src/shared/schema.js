// Skema konten: dipakai CMS untuk membuat form, dan CI untuk memvalidasi content/site.json.
export const ICONS = ['Activity', 'Award', 'Briefcase', 'Cloud', 'Code', 'DollarSign', 'FileText', 'GitBranch', 'Globe', 'GraduationCap', 'Lock', 'Monitor', 'Network', 'Rocket', 'Server', 'Settings', 'Shield', 'ShieldCheck', 'Timer', 'TrendingDown', 'TrendingUp', 'Trophy', 'Users', 'Wallet'];
export const TIERS = ['Expert', 'Advanced', 'Proficient'];
export const COLORS = ['blue', 'indigo', 'violet', 'cyan', 'teal', 'sky'];

const text = (key, label, o = {}) => ({ key, label, type: 'text', ...o });
const opt = (key, label, o = {}) => text(key, label, { optional: true, ...o });
const area = (key, label, o = {}) => ({ key, label, type: 'textarea', ...o });
const num = (key, label, o = {}) => ({ key, label, type: 'number', ...o });
const bool = (key, label) => ({ key, label, type: 'bool' });
const select = (key, label, options) => ({ key, label, type: 'select', options });
const icon = () => select('icon', 'Ikon', ICONS);
const link = (key, label, o = {}) => ({ key, label, type: 'link', ...o });
const asset = (key, label, kind, o = {}) => ({ key, label, type: 'asset', kind, ...o });
const tags = (key, label, o = {}) => ({ key, label, type: 'strings', ...o });
const group = (key, label, fields) => ({ key, label, type: 'object', fields });
const list = (key, label, itemTitle, fields, o = {}) => ({ key, label, type: 'list', itemTitle, fields, ...o });
const section = (...fields) => [
  bool('visible', 'Tampilkan bagian ini'), bool('showInNav', 'Tampilkan di menu atas'), text('navLabel', 'Label menu'),
  opt('title', 'Judul'), opt('highlight', 'Judul berwarna (gradasi)'), area('subtitle', 'Subjudul', { optional: true }), ...fields,
];
const stat = [text('value', 'Nilai'), text('label', 'Label')];

export const SCHEMA = [
  group('profile', 'Profil & Kontak', [
    text('firstName', 'Nama depan'), opt('lastName', 'Nama belakang'),
    asset('photo', 'Foto profil', 'image'), asset('cvFile', 'File CV (PDF)', 'pdf', { optional: true }),
    text('email', 'Email'), opt('phone', 'Telepon (kosongkan agar tidak dipublikasikan)'),
    link('linkedin', 'URL LinkedIn', { optional: true }), link('github', 'URL GitHub', { optional: true }),
    text('location', 'Lokasi'), text('locationLong', 'Lokasi (lengkap, di footer)'),
  ]),
  group('hero', 'Hero / About', [
    text('navLabel', 'Label menu'), area('headline', 'Headline'), asset('background', 'Gambar latar', 'image'),
    tags('paragraphs', 'Paragraf (gunakan **teks** untuk sorotan)', { long: true }),
    text('primaryButton', 'Tombol utama'), text('secondaryButton', 'Tombol kedua'), text('cvButton', 'Tombol CV'),
    list('badges', 'Lencana di sekitar foto', 'label', [icon(), ...stat], { max: 3 }),
  ]),
  group('metrics', 'Metrik', section(
    list('items', 'Kartu metrik', 'label', [icon(), num('value', 'Angka'), num('decimals', 'Jumlah desimal', { min: 0, max: 4 }), opt('prefix', 'Awalan'), opt('suffix', 'Akhiran'), text('label', 'Label'), opt('sublabel', 'Sublabel')]),
    group('outcomes', 'Grafik hasil (%)', [text('title', 'Judul'), opt('subtitle', 'Subjudul'), list('items', 'Batang', 'name', [text('name', 'Nama'), num('value', 'Persen', { min: 0 })])]),
    group('scale', 'Grafik skala platform', [text('title', 'Judul'), opt('subtitle', 'Subjudul'), list('items', 'Batang', 'name', [text('name', 'Nama'), num('value', 'Panjang batang', { min: 0 }), text('display', 'Teks nilai')])]),
    area('footnote', 'Catatan kaki', { optional: true }),
  )),
  group('experience', 'Pengalaman', section(
    list('items', 'Posisi', 'company', [text('title', 'Jabatan'), text('company', 'Perusahaan'), text('period', 'Periode'), icon(),
      list('metrics', 'Metrik', 'label', stat), tags('achievements', 'Pencapaian', { long: true }), tags('technologies', 'Teknologi')]),
    group('cta', 'Kotak ajakan', [text('title', 'Judul'), area('text', 'Teks'), text('button', 'Tombol')]),
  )),
  group('projects', 'Proyek', section(
    list('items', 'Studi kasus', 'title', [text('title', 'Judul'), text('context', 'Organisasi'), text('category', 'Kategori'), icon(),
      area('problem', 'Problem'), area('objective', 'Objective'), tags('solution', 'Arsitektur solusi', { long: true }), tags('technologies', 'Teknologi'),
      list('outcomes', 'Hasil', 'label', stat), area('lessons', 'Pelajaran')]),
    opt('footnote', 'Catatan kaki'),
  )),
  group('research', 'Riset & Publikasi', section(
    text('linkLabel', 'Teks tautan'),
    list('items', 'Karya', 'title', [text('title', 'Judul'), text('type', 'Jenis', ), text('venue', 'Penerbit / platform'), opt('year', 'Tahun'), opt('authors', 'Penulis'), icon(),
      area('abstract', 'Ringkasan'), tags('keywords', 'Kata kunci'), link('url', 'Tautan', { optional: true })]),
  )),
  group('skills', 'Keahlian', section(
    text('mapTitle', 'Judul peta kemampuan'), area('mapText', 'Teks peta kemampuan'),
    group('tiers', 'Definisi tingkat', [text('expert', 'Expert'), text('advanced', 'Advanced'), text('proficient', 'Proficient')]),
    list('categories', 'Kategori', 'title', [text('title', 'Nama kategori'), text('shortName', 'Nama pendek (grafik radar)'), icon(), select('color', 'Warna', COLORS), area('description', 'Deskripsi'),
      list('skills', 'Keahlian', 'name', [text('name', 'Nama'), select('tier', 'Tingkat', TIERS), opt('description', 'Deskripsi')], { min: 1 })], { min: 1 }),
  )),
  group('certifications', 'Sertifikasi & Pendidikan', section(
    text('certificatesTitle', 'Judul sertifikasi'),
    list('items', 'Sertifikasi', 'name', [text('name', 'Nama'), text('issuer', 'Penerbit'), text('year', 'Tahun'), text('status', 'Status'), icon(), area('description', 'Deskripsi'), tags('skills', 'Kompetensi')]),
    text('educationTitle', 'Judul pendidikan'),
    list('education', 'Pendidikan', 'degree', [text('degree', 'Gelar'), text('institution', 'Institusi'), text('period', 'Periode'), select('status', 'Status', ['Completed', 'Current Studies']), area('description', 'Deskripsi')]),
    text('developmentTitle', 'Judul pengembangan profesional'),
    list('development', 'Pengembangan profesional', 'title', [text('title', 'Judul'), icon(), area('description', 'Deskripsi')]),
    text('statsTitle', 'Judul ringkasan'),
    list('stats', 'Ringkasan angka', 'label', [icon(), ...stat], { max: 4 }),
  )),
  group('insights', 'Insights', section(
    text('linkLabel', 'Teks tautan'),
    list('items', 'Topik', 'title', [text('title', 'Judul'), text('category', 'Kategori'), select('format', 'Format', ['Perspective', 'Talk', 'Article']), icon(), area('abstract', 'Abstrak'), link('url', 'Tautan artikel (kosong = menuju kontak)', { optional: true })]),
  )),
  group('recommendations', 'Rekomendasi', section(
    list('items', 'Rekomendasi', 'name', [text('name', 'Nama'), text('title', 'Jabatan'), area('quote', 'Kutipan')]),
    area('emptyText', 'Teks bila belum ada rekomendasi'), text('emptyButton', 'Tombol bila kosong'),
  )),
  group('contact', 'Kontak', section(
    link('formEndpoint', 'Endpoint formulir (Formspree)', { optional: true }),
    text('formTitle', 'Judul formulir'), text('submitLabel', 'Tombol kirim'), text('successText', 'Pesan sukses'), text('errorText', 'Pesan gagal'),
    text('infoTitle', 'Judul informasi'), opt('responseTitle', 'Judul waktu respons'), opt('responseText', 'Teks waktu respons'),
  )),
  group('footer', 'Footer', [
    area('about', 'Tentang'), list('tags', 'Label bidang', 'label', [icon(), text('label', 'Label')]),
    text('highlightsTitle', 'Judul sorotan'), list('highlights', 'Sorotan', 'label', stat), area('quote', 'Kutipan penutup', { optional: true }),
  ]),
  group('meta', 'SEO', [
    text('title', 'Judul halaman'), area('description', 'Deskripsi'), area('socialDescription', 'Deskripsi saat dibagikan'),
    link('url', 'URL situs'), text('jobTitle', 'Jabatan (data terstruktur)'), text('employer', 'Perusahaan'), tags('knowsAbout', 'Bidang keahlian'),
  ]),
];

// Validasi dan penyiapan file sebelum diunggah. Gambar di-encode ulang sehingga metadata EXIF/GPS terbuang.
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1920;
export const ACCEPT = { image: 'image/jpeg,image/png,image/webp', pdf: 'application/pdf' };

export function slugify(name) {
  return name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
}

const toBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

export async function prepareUpload(file, kind) {
  if (file.size > MAX_BYTES) throw new Error('Ukuran file maksimal 5 MB.');
  if (!ACCEPT[kind].split(',').includes(file.type)) throw new Error(kind === 'pdf' ? 'Hanya file PDF.' : 'Hanya JPG, PNG, atau WebP.');
  let blob = file;
  let ext = 'pdf';
  if (kind === 'pdf') {
    if ((await file.slice(0, 5).text()) !== '%PDF-') throw new Error('Isi file bukan PDF yang valid.');
  } else {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Gambar tidak dapat dibaca.'); });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // JPEG tetap JPEG (pratinjau media sosial); PNG/WebP menjadi WebP agar transparansi terjaga.
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
    blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.86));
    ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type === 'image/webp' ? 'webp' : 'png';
  }
  const path = `${kind === 'pdf' ? 'files' : 'images'}/${Date.now().toString(36)}-${slugify(file.name)}.${ext}`;
  return { path, base64: await toBase64(blob), url: URL.createObjectURL(blob), size: blob.size };
}

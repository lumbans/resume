import { SCHEMA } from './schema.js';
import { isSafeAsset, isSafeLink } from './urls.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const blank = (v) => typeof v !== 'string' || !v.trim();

function check(field, v, path, errors) {
  const fail = (message) => errors.push({ path, message });
  switch (field.type) {
    case 'object':
      if (!isObject(v)) return fail('harus berupa objek');
      field.fields.forEach((f) => check(f, v[f.key], `${path}.${f.key}`, errors));
      return;
    case 'list':
      if (!Array.isArray(v)) return fail('harus berupa daftar');
      if (field.min && v.length < field.min) fail(`minimal ${field.min} item`);
      if (field.max && v.length > field.max) fail(`maksimal ${field.max} item`);
      v.forEach((item, i) => check({ type: 'object', fields: field.fields }, item, `${path}.${i}`, errors));
      return;
    case 'strings':
      if (!Array.isArray(v)) return fail('harus berupa daftar teks');
      v.forEach((s, i) => { if (blank(s)) errors.push({ path: `${path}.${i}`, message: 'tidak boleh kosong' }); });
      return;
    case 'bool':
      if (typeof v !== 'boolean') fail('harus ya/tidak');
      return;
    case 'number':
      if (typeof v !== 'number' || !Number.isFinite(v)) return fail('harus berupa angka');
      if (field.min !== undefined && v < field.min) fail(`minimal ${field.min}`);
      if (field.max !== undefined && v > field.max) fail(`maksimal ${field.max}`);
      return;
    case 'select':
      if (!field.options.includes(v)) fail('pilihan tidak valid');
      return;
    default:
      if (typeof v !== 'string') return fail('harus berupa teks');
      if (!v.trim()) { if (!field.optional) fail('wajib diisi'); return; }
      if (field.type === 'link' && !isSafeLink(v)) fail('tautan harus diawali https://, mailto:, atau tel:');
      if (field.type === 'asset' && !isSafeAsset(v)) fail('path file tidak valid');
  }
}

export function validateContent(content) {
  const errors = [];
  check({ type: 'object', fields: SCHEMA }, content, '$', errors);
  return errors.map((e) => ({ ...e, path: e.path.replace(/^\$\.?/, '') }));
}

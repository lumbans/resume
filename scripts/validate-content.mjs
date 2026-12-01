import { existsSync, readFileSync } from 'node:fs';
import { SCHEMA } from '../src/shared/schema.js';
import { validateContent } from '../src/shared/validate.js';

const content = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'));
const errors = validateContent(content);
// Pastikan setiap file lokal yang dirujuk benar-benar ada di public/.
for (const group of SCHEMA) {
  for (const f of group.fields.filter((x) => x.type === 'asset')) {
    const v = content[group.key]?.[f.key];
    if (v && !v.startsWith('https://') && !existsSync(new URL(`../public/${v}`, import.meta.url))) errors.push({ path: `${group.key}.${f.key}`, message: `file public/${v} tidak ditemukan` });
  }
}
if (errors.length) {
  console.error('content/site.json tidak valid:\n' + errors.map((e) => `- ${e.path}: ${e.message}`).join('\n'));
  process.exit(1);
}
console.log('content/site.json valid');

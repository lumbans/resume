// Satu-satunya aturan URL untuk situs, CMS, dan CI. Skema lain (javascript:, data:, dll.) ditolak.
export function isSafeLink(value) {
  return typeof value === 'string' && /^(https:\/\/|mailto:|tel:)[^\s]+$/i.test(value);
}
export function isSafeAsset(value) {
  if (typeof value !== 'string' || !value) return false;
  if (/^https:\/\/[^\s]+$/i.test(value)) return true;
  return !/^[/\\]|[:\\]|\.\./.test(value);
}

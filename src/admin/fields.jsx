import { createContext, useContext, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, Upload } from 'lucide-react';
import { ACCEPT } from './uploads.js';

export const EditorContext = createContext({ errors: [], uploads: {}, upload: () => {} });

export function blankValue(field) {
  switch (field.type) {
    case 'object': return Object.fromEntries(field.fields.map((f) => [f.key, blankValue(f)]));
    case 'list': return Array.from({ length: field.min || 0 }, () => blankValue({ type: 'object', fields: field.fields }));
    case 'strings': return [];
    case 'bool': return false;
    case 'number': return 0;
    case 'select': return field.options[0];
    default: return '';
  }
}

const move = (arr, from, to) => { const next = [...arr]; next.splice(to, 0, ...next.splice(from, 1)); return next; };

function Errors({ path }) {
  const { errors } = useContext(EditorContext);
  return errors.filter((e) => e.path === path).map((e, i) => <p key={i} className="mt-1 text-xs font-medium text-red-600">{e.message}</p>);
}

function IconButton({ label, children, ...props }) {
  return <button type="button" className="icon-btn" aria-label={label} title={label} {...props}>{children}</button>;
}

function RowActions({ index, length, onMove, onRemove, onCopy, canAdd, canRemove }) {
  return (
    <span className="flex flex-shrink-0 gap-1">
      <IconButton label="Naikkan" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp size={15} /></IconButton>
      <IconButton label="Turunkan" disabled={index === length - 1} onClick={() => onMove(index + 1)}><ArrowDown size={15} /></IconButton>
      {onCopy && <IconButton label="Duplikat" disabled={!canAdd} onClick={onCopy}><Copy size={15} /></IconButton>}
      <IconButton label="Hapus" disabled={!canRemove} onClick={onRemove}><Trash2 size={15} /></IconButton>
    </span>
  );
}

function StringList({ field, value, onChange, path }) {
  const items = Array.isArray(value) ? value : [];
  const Input = field.long ? 'textarea' : 'input';
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      <div className="space-y-2">
        {items.map((s, i) => (
          <div key={i}>
            <div className="flex items-start gap-2">
              <Input className="input" rows={field.long ? 3 : undefined} aria-label={`${field.label} ${i + 1}`} value={s} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
              <RowActions index={i} length={items.length} canRemove onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
            </div>
            <Errors path={`${path}.${i}`} />
          </div>
        ))}
        <button type="button" className="btn" onClick={() => onChange([...items, ''])}><Plus size={15} />Tambah</button>
      </div>
    </fieldset>
  );
}

function ObjectList({ field, value, onChange, path }) {
  const { errors } = useContext(EditorContext);
  const [open, setOpen] = useState(null);
  const items = Array.isArray(value) ? value : [];
  const shape = { type: 'object', fields: field.fields };
  const canAdd = !field.max || items.length < field.max;
  const canRemove = items.length > (field.min || 0);
  return (
    <fieldset>
      <legend className="label">{field.label} <span className="font-normal text-slate-500">({items.length})</span></legend>
      <Errors path={path} />
      <div className="space-y-2">
        {items.map((item, i) => {
          const bad = errors.some((e) => e.path.startsWith(`${path}.${i}.`));
          const title = item?.[field.itemTitle] || `Item ${i + 1}`;
          return (
            <div key={i} className={`rounded-lg border bg-white ${bad ? 'border-red-400' : 'border-slate-200'}`}>
              <div className="flex items-center gap-2 p-2">
                <button type="button" className="min-w-0 flex-1 truncate px-2 text-left text-sm font-medium" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{open === i ? '▾' : '▸'} {title}</button>
                <RowActions index={i} length={items.length} canAdd={canAdd} canRemove={canRemove}
                  onMove={(to) => { onChange(move(items, i, to)); setOpen(open === i ? to : null); }}
                  onCopy={() => { onChange([...items.slice(0, i + 1), structuredClone(item), ...items.slice(i + 1)]); setOpen(i + 1); }}
                  onRemove={() => { if (window.confirm(`Hapus "${title}"?`)) { onChange(items.filter((_, j) => j !== i)); setOpen(null); } }} />
              </div>
              {open === i && <div className="space-y-4 border-t border-slate-200 p-4"><Fields fields={field.fields} value={item} path={`${path}.${i}`} onChange={(v) => onChange(items.map((x, j) => (j === i ? v : x)))} /></div>}
            </div>
          );
        })}
        <button type="button" className="btn" disabled={!canAdd} onClick={() => { onChange([...items, blankValue(shape)]); setOpen(items.length); }}><Plus size={15} />Tambah {field.label.toLowerCase()}</button>
      </div>
    </fieldset>
  );
}

function AssetInput({ field, value, onChange, id }) {
  const { uploads, upload } = useContext(EditorContext);
  const [error, setError] = useState('');
  const pending = uploads[value];
  const src = field.kind === 'image' && value ? pending?.url || (value.startsWith('https://') ? value : import.meta.env.BASE_URL + value) : null;
  async function pick(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try { onChange(await upload(file, field.kind)); } catch (err) { setError(err.message); }
  }
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        <label className="btn cursor-pointer"><Upload size={15} />Unggah<input type="file" className="sr-only" accept={ACCEPT[field.kind]} onChange={pick} /></label>
      </div>
      {src && <img src={src} alt="" className="h-24 rounded-md border border-slate-200 object-cover" />}
      {pending && !pending.committed && <p className="text-xs text-amber-700">Belum dipublikasikan ({Math.ceil(pending.size / 1024)} KB)</p>}
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

export function Field({ field, value, onChange, path }) {
  if (field.type === 'object') {
    return <fieldset className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"><legend className="label px-1">{field.label}</legend><Fields fields={field.fields} value={value} path={path} onChange={onChange} /></fieldset>;
  }
  if (field.type === 'list') return <ObjectList field={field} value={value} onChange={onChange} path={path} />;
  if (field.type === 'strings') return <StringList field={field} value={value} onChange={onChange} path={path} />;
  const id = `f-${path}`;
  if (field.type === 'bool') {
    return <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{field.label}</label>;
  }
  let input;
  if (field.type === 'textarea') input = <textarea id={id} rows={3} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  else if (field.type === 'select') input = <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>{field.options.map((o) => <option key={o}>{o}</option>)}</select>;
  else if (field.type === 'number') input = <input id={id} type="number" step="any" min={field.min} max={field.max} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />;
  else if (field.type === 'asset') input = <AssetInput id={id} field={field} value={value} onChange={onChange} />;
  else input = <input id={id} type="text" inputMode={field.type === 'link' ? 'url' : undefined} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  return <div><label htmlFor={id} className="label">{field.label}</label>{input}<Errors path={path} /></div>;
}

export function Fields({ fields, value, onChange, path }) {
  return fields.map((f) => <Field key={f.key} field={f} value={value?.[f.key]} path={`${path}.${f.key}`} onChange={(v) => onChange({ ...value, [f.key]: v })} />);
}

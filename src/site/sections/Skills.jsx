import { useState } from 'react';
import Icon from '../../shared/Icon.jsx';
import { TIERS } from '../../shared/schema.js';
import { Reveal, Section } from '../ui.jsx';

const SCORE = { Expert: 3, Advanced: 2, Proficient: 1 };
const WIDTH = { Expert: 'w-full', Advanced: 'w-2/3', Proficient: 'w-1/3' };
const PALETTE = {
  blue: ['bg-gold/10 border-gold/30', 'text-gold-dark dark:text-gold-light', 'bg-gold'],
  indigo: ['bg-gold/10 border-gold/30', 'text-gold-dark dark:text-gold-light', 'bg-gold'],
  violet: ['bg-gold/10 border-gold/30', 'text-gold-dark dark:text-gold-light', 'bg-gold'],
  cyan: ['bg-gold/10 border-gold/30', 'text-gold-dark dark:text-gold-light', 'bg-gold'],
  teal: ['bg-teal-600/10 border-teal-500/30', 'text-teal-700', 'bg-teal-500'],
  sky: ['bg-gold/10 border-gold/30', 'text-gold-dark dark:text-gold-light', 'bg-gold'],
};

function Radar({ categories }) {
  const n = categories.length;
  if (n < 3) return null;
  const scores = categories.map((c) => Math.round((c.skills.reduce((s, k) => s + SCORE[k.tier], 0) / (c.skills.length || 1)) * 10) / 10);
  const point = (i, r) => { const a = (Math.PI * 2 * i) / n - Math.PI / 2; return [250 + Math.cos(a) * r, 170 + Math.sin(a) * r]; };
  const ring = (radius) => categories.map((_, i) => point(i, typeof radius === 'function' ? radius(i) : radius).join(',')).join(' ');
  const R = 120;
  return (
    <svg viewBox="0 0 500 340" role="img" aria-label={`Capability map: ${categories.map((c, i) => `${c.shortName} ${scores[i]} of 3`).join(', ')}`} className="mx-auto w-full max-w-xl">
      <defs><linearGradient id="radar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C5A66A" /><stop offset=".55" stopColor="#B08D57" /><stop offset="1" stopColor="#8A6A35" /></linearGradient></defs>
      <g fill="none" className="stroke-slate-300 dark:stroke-white/15">
        {[1, 2, 3].map((k) => <polygon key={k} points={ring((R * k) / 3)} />)}
        {categories.map((_, i) => { const [x, y] = point(i, R); return <line key={i} x1="250" y1="170" x2={x} y2={y} />; })}
      </g>
      <polygon points={ring((i) => (R * scores[i]) / 3)} fill="url(#radar)" fillOpacity=".45" stroke="#B08D57" strokeWidth="2" />
      {categories.map((c, i) => {
        const [x, y] = point(i, R + 18);
        return <text key={i} x={x} y={y + 4} fontSize="14" textAnchor={Math.abs(x - 250) < 5 ? 'middle' : x > 250 ? 'start' : 'end'} className="fill-slate-700 dark:fill-slate-300">{c.shortName}<title>{`${scores[i]} / 3`}</title></text>;
      })}
    </svg>
  );
}

export default function Skills({ data }) {
  const [active, setActive] = useState(0);
  const cat = data.categories[active] || data.categories[0];
  const [box, text, bar] = PALETTE[cat?.color] || PALETTE.blue;
  return (
    <Section id="skills" data={data} className="bg-white/50 dark:bg-navy-light/30">
      <Reveal className="card mb-12 grid items-center gap-8 p-6 lg:grid-cols-5 lg:p-8">
        <div className="lg:col-span-2">
          <h3 className="heading mb-3 text-2xl font-bold">{data.mapTitle}</h3>
          <p className="body-text mb-5 leading-relaxed">{data.mapText}</p>
          <ul className="space-y-2">
            {TIERS.map((t) => (
              <li key={t} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-gradient-to-r from-gold-light to-gold-dark" />
                <span><span className="heading font-semibold">{t}</span><span className="muted"> — {data.tiers[t.toLowerCase()]}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-3"><Radar categories={data.categories} /></div>
      </Reveal>
      {cat && (
        <div className="grid items-start gap-8 lg:grid-cols-4">
          <div className="space-y-3">
            {data.categories.map((c, i) => {
              const on = c === cat; const [cBox, cText] = PALETTE[c.color] || PALETTE.blue;
              return (
                <button type="button" key={i} aria-pressed={on} onClick={() => setActive(i)} className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition ${on ? `${cBox} shadow-lg` : 'soft !rounded-xl'}`}>
                  <Icon name={c.icon} className={on ? cText : 'muted'} />
                  <span><span className="heading block font-semibold">{c.title}</span><span className="muted block text-sm">{c.skills.length} skills</span></span>
                </button>
              );
            })}
          </div>
          <div className={`rounded-2xl border p-6 sm:p-8 lg:col-span-3 ${box}`}>
            <div className="mb-6 flex items-center gap-4"><Icon name={cat.icon} className={text} /><div><h3 className="heading text-2xl font-bold">{cat.title}</h3><p className="body-text">{cat.description}</p></div></div>
            <div className="space-y-4">
              {cat.skills.map((s, i) => (
                <div key={`${active}-${i}`} className="soft bg-white/70 p-5 dark:bg-navy-light/40">
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div><h4 className="heading text-lg font-semibold">{s.name}</h4><p className="muted text-sm">{s.description}</p></div>
                    <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${box} ${text}`}>{s.tier}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10"><div className={`h-1.5 rounded-full ${bar} ${WIDTH[s.tier]}`} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

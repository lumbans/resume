import { useState } from 'react';
import { AlertTriangle, Layers, Lightbulb, Target, TrendingUp } from 'lucide-react';
import Icon from '../../shared/Icon.jsx';
import { Bullets, Chevron, Collapse, Reveal, Section } from '../ui.jsx';

function Project({ p, index }) {
  const [open, setOpen] = useState(false);
  const id = `project-detail-${index}`;
  const label = 'heading mb-2 flex items-center gap-2 text-sm font-semibold';
  return (
    <Reveal delay={index * 80} className="card p-6 sm:p-8">
      <div className="mb-5 flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:gap-4">
        <div className="flex items-start gap-4">
          <div className="inline-flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gold/10 text-gold-dark dark:text-gold-light"><Icon name={p.icon} /></div>
          <div><h3 className="heading text-xl font-bold lg:text-2xl">{p.title}</h3><div className="mt-1 text-sm font-medium text-gold-dark dark:text-gold-light">{p.context}</div></div>
        </div>
        <span className="pill whitespace-nowrap">{p.category}</span>
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="soft p-4"><div className={label}><AlertTriangle size={16} className="text-gold-dark dark:text-gold-light" />Problem</div><p className="body-text text-sm leading-relaxed">{p.problem}</p></div>
        <div className="soft p-4"><div className={label}><Target size={16} className="text-gold-dark dark:text-gold-light" />Objective</div><p className="body-text text-sm leading-relaxed">{p.objective}</p></div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {p.outcomes.map((o, i) => (
          <div key={i} className="rounded-lg border border-gold/20 bg-gradient-to-br from-gold-light/10 to-gold-dark/10 p-3 text-center">
            <div className="gradient-text text-xl font-bold">{o.value}</div><div className="muted mt-1 text-xs">{o.label}</div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="inline-flex items-center gap-2 text-left font-semibold text-gold-dark dark:text-gold-light">
        {open ? 'Hide solution & lessons' : 'View solution architecture & lessons'}<Chevron open={open} />
      </button>
      <Collapse open={open} id={id}>
        <div className="mt-6 space-y-6 border-t border-slate-200/50 pt-6 dark:border-white/10">
          <div><div className={label}><Layers size={16} className="text-gold-dark dark:text-gold-light" />Solution Architecture</div><Bullets items={p.solution} /></div>
          <div><div className={label}>Technologies</div><div className="flex flex-wrap gap-2">{p.technologies.map((t, i) => <span key={i} className="soft body-text !rounded px-3 py-1 text-xs">{t}</span>)}</div></div>
          <div className="flex items-start gap-3 rounded-lg border border-gold/20 bg-gradient-to-r from-gold-light/10 to-gold-dark/10 p-4">
            <Lightbulb size={16} className="mt-0.5 flex-shrink-0 text-gold-dark dark:text-gold-light" />
            <div><div className="mb-1 text-sm font-semibold text-gold-dark dark:text-gold-light">Lessons Learned</div><p className="body-text text-sm leading-relaxed">{p.lessons}</p></div>
          </div>
        </div>
      </Collapse>
    </Reveal>
  );
}

export default function Projects({ data }) {
  return (
    <Section id="projects" data={data} className="bg-white/50 dark:bg-navy-light/30">
      <div className="grid items-start gap-8 lg:grid-cols-2">{data.items.map((p, i) => <Project key={`${p.title}-${i}`} p={p} index={i} />)}</div>
      {data.footnote && <p className="muted mt-14 flex items-center justify-center gap-2 text-center text-sm"><TrendingUp size={18} className="flex-shrink-0 text-gold-dark dark:text-gold-light" />{data.footnote}</p>}
    </Section>
  );
}

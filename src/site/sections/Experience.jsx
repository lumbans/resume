import { useState } from 'react';
import { Calendar } from 'lucide-react';
import Icon from '../../shared/Icon.jsx';
import { Bullets, Chevron, Collapse, Reveal, Section, scrollToId } from '../ui.jsx';

function Role({ role, index }) {
  const [open, setOpen] = useState(false);
  const id = `experience-detail-${index}`;
  return (
    <Reveal className="relative pb-12 pl-14 last:pb-0 sm:pl-20">
      <div className="absolute left-5 top-0 z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border-2 border-gold bg-white text-gold-dark dark:text-gold-light shadow-md dark:bg-navy-light sm:left-7"><Icon name={role.icon} size={20} /></div>
      <div className="pill mb-3 inline-flex items-center gap-1.5 font-semibold"><Calendar size={13} />{role.period}</div>
      <div className="card p-6 lg:p-8">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="group w-full text-left">
          <h3 className="heading text-xl font-bold">{role.title}</h3>
          <span className="mt-1 flex items-center justify-between gap-3">
            <span className="font-semibold text-gold-dark dark:text-gold-light group-hover:underline">{role.company}</span>
            <span className="muted flex flex-shrink-0 items-center gap-1.5 text-xs font-medium"><span className="hidden sm:inline">{open ? 'Hide details' : 'View details'}</span><Chevron open={open} /></span>
          </span>
        </button>
        <Collapse open={open} id={id}>
          <div className="mt-5 border-t border-slate-200/50 pt-6 dark:border-white/10">
            <div className="mb-6 grid grid-cols-3 gap-3">
              {role.metrics.map((m, i) => <div key={i} className="soft p-3"><div className="heading font-bold">{m.value}</div><div className="muted text-xs leading-tight">{m.label}</div></div>)}
            </div>
            <Bullets items={role.achievements} />
            <div className="mt-6 flex flex-wrap gap-2">{role.technologies.map((t, i) => <span key={i} className="pill">{t}</span>)}</div>
          </div>
        </Collapse>
      </div>
    </Reveal>
  );
}

export default function Experience({ data, showContact }) {
  return (
    <Section id="experience" data={data} className="bg-slate-100/50 dark:bg-navy-light/20">
      <div className="relative mx-auto max-w-5xl">
        <div aria-hidden="true" className="absolute bottom-1 left-5 top-1 w-0.5 -translate-x-1/2 bg-gradient-to-b from-gold-light via-gold to-gold-dark opacity-60 sm:left-7" />
        {data.items.map((r, i) => <Role key={`${r.company}-${i}`} role={r} index={i} />)}
      </div>
      <Reveal className="mx-auto mt-16 max-w-3xl rounded-2xl border border-gold/30 bg-gradient-to-r from-gold-light/20 via-gold/20 to-gold-dark/20 p-8 text-center">
        <h3 className="heading mb-4 text-2xl font-bold">{data.cta.title}</h3>
        <p className="body-text mb-6">{data.cta.text}</p>
        {showContact && <button type="button" className="btn-primary" onClick={() => scrollToId('contact')}>{data.cta.button}</button>}
      </Reveal>
    </Section>
  );
}

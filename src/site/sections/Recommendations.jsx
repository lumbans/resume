import { Linkedin, Quote } from 'lucide-react';
import { ExtLink, Reveal, Section } from '../ui.jsx';

export default function Recommendations({ data, linkedin }) {
  return (
    <Section id="recommendations" data={data} className="bg-white/50 dark:bg-navy-light/30">
      {data.items.length ? (
        <div className="grid gap-8 md:grid-cols-2">
          {data.items.map((r, i) => (
            <Reveal key={`${r.name}-${i}`} delay={i * 80} className="card flex flex-col p-8">
              <Quote size={28} className="mb-4 text-gold-dark dark:text-gold-light" />
              <blockquote className="mb-6 flex-grow leading-relaxed text-slate-700 dark:text-slate-200">“{r.quote}”</blockquote>
              <div className="heading font-semibold">{r.name}</div><div className="text-sm text-gold-dark dark:text-gold-light">{r.title}</div>
            </Reveal>
          ))}
        </div>
      ) : (
        <Reveal className="card mx-auto max-w-2xl p-10 text-center">
          <p className="body-text mb-8 text-lg">{data.emptyText}</p>
          <ExtLink href={linkedin} className="btn-primary"><Linkedin size={18} />{data.emptyButton}</ExtLink>
        </Reveal>
      )}
    </Section>
  );
}

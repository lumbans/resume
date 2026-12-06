import { ArrowRight, FileText, Mic } from 'lucide-react';
import Icon from '../../shared/Icon.jsx';
import { isSafeLink } from '../../shared/urls.js';
import { ExtLink, Reveal, Section, scrollToId } from '../ui.jsx';

const COLORS = ['text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light'];

export default function Insights({ data, showContact }) {
  const linkClass = 'inline-flex items-center gap-2 self-start font-semibold text-gold-dark dark:text-gold-light';
  return (
    <Section id="insights" data={data} className="bg-slate-100/30 dark:bg-navy-light/20">
      <div className="grid gap-8 md:grid-cols-2">
        {data.items.map((x, i) => {
          const body = <>{data.linkLabel}<ArrowRight size={16} /></>;
          return (
            <Reveal key={`${x.title}-${i}`} delay={i * 80} className="card flex flex-col p-8">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="pill text-sm">{x.category}</span>
                <span className="muted flex items-center gap-1 text-xs uppercase tracking-wide">{x.format === 'Talk' ? <Mic size={14} /> : <FileText size={14} />}{x.format}</span>
              </div>
              <div className="mb-4 flex items-start gap-4"><Icon name={x.icon} size={22} className={`mt-1 flex-shrink-0 ${COLORS[i % 4]}`} /><h3 className="heading text-xl font-bold">{x.title}</h3></div>
              <p className="body-text mb-6 flex-grow leading-relaxed">{x.abstract}</p>
              {isSafeLink(x.url) ? <ExtLink href={x.url} className={linkClass}>{body}</ExtLink> : showContact && <button type="button" className={linkClass} onClick={() => scrollToId('contact')}>{body}</button>}
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}

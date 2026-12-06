import { ArrowUpRight } from 'lucide-react';
import Icon from '../../shared/Icon.jsx';
import { isSafeLink } from '../../shared/urls.js';
import { ExtLink, Reveal, Section } from '../ui.jsx';

export default function Research({ data }) {
  return (
    <Section id="research" data={data}>
      <div className="grid gap-8 lg:grid-cols-2">
        {data.items.map((x, i) => (
          <Reveal key={`${x.title}-${i}`} delay={i * 80} className="card flex flex-col p-8">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="pill text-sm">{x.type}</span>
              {x.year && <span className="muted text-xs uppercase tracking-wide">{x.year}</span>}
            </div>
            <div className="mb-3 flex items-start gap-4">
              <Icon name={x.icon} size={22} className="mt-1 flex-shrink-0 text-gold-dark dark:text-gold-light" />
              <h3 className="heading text-xl font-bold">{x.title}</h3>
            </div>
            <div className="mb-1 text-sm font-medium text-gold-dark dark:text-gold-light">{x.venue}</div>
            {x.authors && <div className="muted mb-4 text-sm">{x.authors}</div>}
            <p className="body-text mb-5 flex-grow leading-relaxed">{x.abstract}</p>
            {x.keywords.length > 0 && <div className="mb-6 flex flex-wrap gap-2">{x.keywords.map((k) => <span key={k} className="soft body-text px-3 py-1 text-xs">{k}</span>)}</div>}
            {isSafeLink(x.url) && <ExtLink href={x.url} className="inline-flex items-center gap-2 self-start font-semibold text-gold-dark dark:text-gold-light">{data.linkLabel}<ArrowUpRight size={16} /></ExtLink>}
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

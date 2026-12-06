import { Award, BookOpen, Calendar, GraduationCap } from 'lucide-react';
import Icon from '../../shared/Icon.jsx';
import { Reveal, Section } from '../ui.jsx';

const COLORS = ['text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light'];
const badge = (done) => `rounded-full border px-3 py-1 text-xs ${done ? 'border-green-500/30 bg-green-600/20 text-green-700 dark:text-green-400' : 'border-gold/30 bg-gold/20 text-gold-dark dark:text-gold-light'}`;

function Heading({ Icon: I, color, children }) {
  return <h3 className="heading mb-6 flex items-center gap-3 text-2xl font-bold"><I size={28} className={color} />{children}</h3>;
}

export default function Certifications({ data }) {
  return (
    <Section id="certifications" data={data} className="bg-white/50 dark:bg-navy-light/30">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Heading Icon={Award} color="text-gold-dark dark:text-gold-light">{data.certificatesTitle}</Heading>
          <div className="space-y-6">
            {data.items.map((c, i) => (
              <Reveal key={`${c.name}-${i}`} className="soft flex items-start gap-4 !rounded-xl p-6">
                <Icon name={c.icon} className={`flex-shrink-0 ${COLORS[i % 4]}`} />
                <div className="min-w-0 flex-grow">
                  <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row">
                    <div><h4 className="heading text-lg font-semibold">{c.name}</h4><div className="font-medium text-gold-dark dark:text-gold-light">{c.issuer}</div></div>
                    <div className="flex flex-shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-2"><span className={badge(c.status === 'Certified')}>{c.status}</span><span className="muted flex items-center gap-1 text-sm"><Calendar size={14} />{c.year}</span></div>
                  </div>
                  <p className="body-text mb-4 leading-relaxed">{c.description}</p>
                  <div className="flex flex-wrap gap-2">{c.skills.map((s, j) => <span key={j} className="soft body-text !rounded px-2 py-1 text-sm">{s}</span>)}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <div className="space-y-8">
          <div>
            <Heading Icon={GraduationCap} color="text-gold-dark dark:text-gold-light">{data.educationTitle}</Heading>
            <div className="space-y-4">
              {data.education.map((e, i) => (
                <Reveal key={`${e.degree}-${i}`} className="soft p-6">
                  <h4 className="heading mb-2 text-lg font-semibold">{e.degree}</h4>
                  <div className="mb-2 font-medium text-gold-dark dark:text-gold-light">{e.institution}</div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="muted flex items-center gap-1 text-sm"><Calendar size={14} />{e.period}</span><span className={badge(e.status === 'Completed')}>{e.status}</span></div>
                  <p className="body-text text-sm leading-relaxed">{e.description}</p>
                </Reveal>
              ))}
            </div>
          </div>
          <div>
            <Heading Icon={BookOpen} color="text-gold-dark dark:text-gold-light">{data.developmentTitle}</Heading>
            <div className="space-y-4">
              {data.development.map((d, i) => (
                <Reveal key={`${d.title}-${i}`} className="soft flex items-start gap-3 p-4">
                  <Icon name={d.icon} size={20} className={`flex-shrink-0 ${COLORS[i % 4]}`} />
                  <div><h4 className="heading mb-1 font-semibold">{d.title}</h4><p className="body-text text-sm leading-relaxed">{d.description}</p></div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Reveal className="mt-16 rounded-2xl border border-gold/30 bg-gradient-to-r from-gold-light/20 via-gold/20 to-gold-dark/20 p-8 text-center">
        <h3 className="heading mb-6 text-2xl font-bold">{data.statsTitle}</h3>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {data.stats.map((s, i) => <div key={i}><Icon name={s.icon} size={32} className={`mx-auto mb-3 ${COLORS[i % 4]}`} /><div className="heading mb-1 text-2xl font-bold">{s.value}</div><div className="muted">{s.label}</div></div>)}
        </div>
      </Reveal>
    </Section>
  );
}

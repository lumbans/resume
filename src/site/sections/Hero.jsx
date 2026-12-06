import { ChevronDown } from 'lucide-react';
import Icon from '../../shared/Icon.jsx';
import { Rich, scrollToId, useAsset } from '../ui.jsx';

const BADGES = [
  ['-top-4 -left-4', 'text-gold-dark dark:text-gold-light'],
  ['-bottom-4 -right-2 sm:-right-4', 'text-gold-dark dark:text-gold-light'],
  ['top-1/2 -right-2 sm:-right-8', 'text-gold-dark dark:text-gold-light'],
];

export default function Hero({ data, profile, visible }) {
  const asset = useAsset();
  const bg = asset(data.background);
  const cv = profile.cvFile && asset(profile.cvFile);
  const name = `${profile.firstName} ${profile.lastName}`;
  return (
    <section id="hero" className="relative flex min-h-screen items-center overflow-hidden bg-slate-50 dark:bg-navy">
      <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center brightness-[1.18]" style={bg && { backgroundImage: `url("${bg}")` }} />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/70 to-white/40 dark:from-navy/90 dark:via-navy/75 dark:to-navy/45" />
      <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(at 14% 18%, rgba(37,99,235,.28) 0, transparent 45%), radial-gradient(at 84% 26%, rgba(217,70,239,.24) 0, transparent 45%), radial-gradient(at 60% 88%, rgba(124,58,237,.22) 0, transparent 45%), radial-gradient(at 92% 80%, rgba(6,182,212,.18) 0, transparent 45%)' }} />
      <div className="container relative z-10 mx-auto px-6 pb-24 pt-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h1 className="mb-4 text-5xl font-bold lg:text-7xl"><span className="gradient-text">{profile.firstName}</span><br /><span className="heading">{profile.lastName}</span></h1>
            <p className="body-text mb-6 text-xl font-light lg:text-2xl">{data.headline}</p>
            <div className="mb-8 space-y-4">
              {data.paragraphs.map((p, i) => <p key={i} className={`leading-relaxed ${i ? 'body-text' : 'text-lg text-slate-700 dark:text-slate-200'}`}><Rich text={p} /></p>)}
            </div>
            <div className="flex flex-col gap-4 sm:flex-row">
              {visible.contact && <button type="button" className="btn-primary" onClick={() => scrollToId('contact')}>{data.primaryButton}</button>}
              {visible.experience && <button type="button" className="rounded-lg border-2 border-gold px-8 py-3 font-semibold text-gold-dark dark:text-gold-light transition hover:bg-gold hover:text-white" onClick={() => scrollToId('experience')}>{data.secondaryButton}</button>}
              {cv && <a href={cv} download className="rounded-lg border-2 border-slate-300 px-8 py-3 text-center font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/20 dark:text-slate-200 dark:hover:bg-white/10">{data.cvButton}</a>}
            </div>
          </div>
          <div className="relative">
            <div className="relative mx-auto h-72 w-72 sm:h-80 sm:w-80 lg:h-96 lg:w-96">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-gold-light via-gold to-gold-dark opacity-40 blur-lg" />
              <img src={asset(profile.photo)} alt={name} width="384" height="384" fetchpriority="high" className="relative h-full w-full rounded-full border-4 border-white object-cover object-top shadow-2xl dark:border-navy-light" />
            </div>
            {data.badges.slice(0, 3).map((b, i) => (
              <div key={i} className={`card absolute flex items-center gap-3 !rounded-lg p-3 shadow-lg sm:p-4 ${BADGES[i][0]}`}>
                <Icon name={b.icon} className={BADGES[i][1]} />
                <div><div className="heading font-semibold">{b.value}</div><div className="body-text text-sm">{b.label}</div></div>
              </div>
            ))}
          </div>
        </div>
        {visible.experience && (
          <button type="button" onClick={() => scrollToId('experience')} className="heading absolute bottom-4 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-sm lg:flex">
            Scroll to explore<ChevronDown className="motion-safe:animate-bounce" />
          </button>
        )}
      </div>
    </section>
  );
}

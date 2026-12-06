import { ArrowUp, Github, Linkedin, Mail, MapPin } from 'lucide-react';
import Icon from '../../shared/Icon.jsx';
import { ExtLink, scrollToId } from '../ui.jsx';
import { Brand, SocialLinks } from './Header.jsx';
import { bare } from './Contact.jsx';

export default function Footer({ data, profile, links }) {
  const h = 'heading mb-6 text-lg font-semibold';
  const contacts = [[Mail, `mailto:${profile.email}`, profile.email], profile.linkedin && [Linkedin, profile.linkedin, bare(profile.linkedin)], profile.github && [Github, profile.github, bare(profile.github)]].filter(Boolean);
  const colors = ['text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light', 'text-gold-dark dark:text-gold-light'];
  return (
    <footer className="border-t border-slate-200/50 bg-white dark:border-white/10 dark:bg-navy-light">
      <div className="container mx-auto px-6">
        <div className="grid gap-8 py-16 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-4"><Brand profile={profile} /></div>
            <p className="muted mb-6 leading-relaxed">{data.about}</p>
            <div className="flex flex-wrap gap-3">{data.tags.map((t, i) => <span key={i} className="soft body-text flex items-center gap-2 px-3 py-2 text-sm"><Icon name={t.icon} size={16} className="text-gold-dark dark:text-gold-light" />{t.label}</span>)}</div>
          </div>
          <div>
            <h3 className={h}>Quick Links</h3>
            <ul className="space-y-3">{links.map((l) => <li key={l.id}><button type="button" className="muted hover:text-gold-dark dark:hover:text-gold-light" onClick={() => scrollToId(l.id)}>{l.label}</button></li>)}</ul>
          </div>
          <div>
            <h3 className={h}>Contact</h3>
            <ul className="space-y-3 text-sm">
              {contacts.map(([I, href, label]) => <li key={href} className="flex items-center gap-3"><I size={16} className="flex-shrink-0 text-gold-dark dark:text-gold-light" /><ExtLink href={href} className="muted break-all hover:text-gold-dark dark:hover:text-gold-light">{label}</ExtLink></li>)}
              <li className="flex items-center gap-3"><MapPin size={16} className="flex-shrink-0 text-gold-dark dark:text-gold-light" /><span className="muted">{profile.locationLong}</span></li>
            </ul>
          </div>
          <div>
            <h3 className={h}>{data.highlightsTitle}</h3>
            <div className="space-y-4">{data.highlights.map((s, i) => <div key={i} className="soft p-4 text-center"><div className={`mb-1 text-2xl font-bold ${colors[i % 3]}`}>{s.value}</div><div className="muted text-sm">{s.label}</div></div>)}</div>
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200/50 py-8 dark:border-white/10 md:flex-row">
          <p className="muted text-sm">© {new Date().getFullYear()} {profile.firstName} {profile.lastName}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <SocialLinks profile={profile} size={18} />
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2 rounded-lg border border-gold/30 bg-gold/20 px-4 py-2 text-sm text-gold-dark dark:text-gold-light" title="Back to top"><ArrowUp size={16} />Top</button>
          </div>
        </div>
        {data.quote && <p className="muted mx-auto max-w-2xl border-t border-slate-200/50 pb-4 pt-8 text-center text-sm italic dark:border-white/10">&quot;{data.quote}&quot;</p>}
      </div>
    </footer>
  );
}

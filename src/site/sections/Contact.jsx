import { useState } from 'react';
import { CheckCircle, Clock, Github, Linkedin, Mail, MapPin, Send, XCircle } from 'lucide-react';
import { isSafeLink } from '../../shared/urls.js';
import { ExtLink, Reveal, Section } from '../ui.jsx';

const FIELDS = [['name', 'text', 'Full Name'], ['email', 'email', 'Email Address'], ['subject', 'text', 'Subject']];
export const bare = (url) => url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');

export default function Contact({ data, profile }) {
  const [status, setStatus] = useState('idle');
  const enabled = isSafeLink(data.formEndpoint) && data.formEndpoint.startsWith('https://');
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setStatus('sending');
    try {
      const res = await fetch(data.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...body, _subject: `New contact message from ${body.name}` }) });
      if (!res.ok) throw new Error(String(res.status));
      form.reset(); setStatus('success');
    } catch { setStatus('error'); }
  }
  const row = (I, href, label) => <div className="flex items-center gap-4"><I size={22} className="flex-shrink-0 text-gold-dark dark:text-gold-light" /><ExtLink href={href} className="break-all text-gold-dark dark:text-gold-light hover:underline">{label}</ExtLink></div>;
  const box = 'rounded-2xl border border-slate-200 bg-white p-8 dark:border-white/10 dark:bg-navy-light';
  return (
    <Section id="contact" data={data} className="bg-slate-100 dark:bg-navy">
      <div className={`grid gap-12 ${enabled ? 'lg:grid-cols-2' : 'mx-auto max-w-2xl'}`}>
        {enabled && (
          <Reveal className={box}>
            <h3 className="heading mb-6 text-xl font-semibold">{data.formTitle}</h3>
            <div role="status">
              {status === 'success' && <p className="mb-6 flex items-center gap-3 rounded-lg border border-green-500/30 bg-green-600/20 p-4 text-green-700 dark:text-green-400"><CheckCircle size={20} />{data.successText}</p>}
              {status === 'error' && <p className="mb-6 flex items-center gap-3 rounded-lg border border-red-500/30 bg-red-600/20 p-4 text-red-700 dark:text-red-400"><XCircle size={20} />{data.errorText}</p>}
            </div>
            <form onSubmit={submit} className="space-y-6">
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              {FIELDS.map(([name, type, label]) => <input key={name} name={name} type={type} required aria-label={label} placeholder={label} className="field" />)}
              <textarea name="message" required rows={5} aria-label="Your Message" placeholder="Your Message" className="field resize-none" />
              <button type="submit" disabled={status === 'sending'} className="btn-primary w-full">{status === 'sending' ? 'Sending…' : <><Send size={18} />{data.submitLabel}</>}</button>
            </form>
          </Reveal>
        )}
        <Reveal className="space-y-6">
          <div className={`${box} space-y-4`}>
            <h3 className="heading mb-6 text-xl font-semibold">{data.infoTitle}</h3>
            {row(Mail, `mailto:${profile.email}`, profile.email)}
            {profile.linkedin && row(Linkedin, profile.linkedin, bare(profile.linkedin))}
            {profile.github && row(Github, profile.github, bare(profile.github))}
            <div className="flex items-center gap-4"><MapPin size={22} className="text-gold-dark dark:text-gold-light" /><span className="muted">{profile.location}</span></div>
          </div>
          {data.responseText && <div className="rounded-2xl border border-gold/30 bg-gold/10 p-6"><div className="heading mb-3 flex items-center gap-3 font-medium"><Clock size={20} className="text-gold-dark dark:text-gold-light" />{data.responseTitle}</div><p className="muted text-sm">{data.responseText}</p></div>}
        </Reveal>
      </div>
    </Section>
  );
}

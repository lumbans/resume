import { useEffect, useState } from 'react';
import { Github, Linkedin, Mail, Menu, Moon, Phone, Sun, X } from 'lucide-react';
import { ExtLink, scrollToId } from '../ui.jsx';

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* penyimpanan diblokir */ }
    setDark(next);
  };
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return <button type="button" onClick={toggle} aria-label={label} title={label} className="nav-link">{dark ? <Sun size={20} /> : <Moon size={20} />}</button>;
}

export function SocialLinks({ profile, size = 20, phone = false, className = 'nav-link' }) {
  return (
    <>
      <ExtLink href={`mailto:${profile.email}`} aria-label="Email" className={className}><Mail size={size} /></ExtLink>
      <ExtLink href={profile.linkedin} aria-label="LinkedIn" className={className}><Linkedin size={size} /></ExtLink>
      <ExtLink href={profile.github} aria-label="GitHub" className={className}><Github size={size} /></ExtLink>
      {phone && profile.phone && <ExtLink href={`tel:${profile.phone}`} aria-label="Phone" className={className}><Phone size={size} /></ExtLink>}
    </>
  );
}

export function Brand({ profile }) {
  return <div className="heading text-2xl font-bold"><span className="gradient-text">{profile.firstName}</span> {profile.lastName}</div>;
}

export default function Header({ profile, nav }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const items = (cls) => nav.map((n) => <button type="button" key={n.id} className={`nav-link ${cls}`} onClick={() => { setOpen(false); scrollToId(n.id); }}>{n.label}</button>);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled || open ? 'bg-white/95 shadow-lg backdrop-blur-md dark:bg-navy/95' : ''}`}>
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <Brand profile={profile} />
          <nav className="hidden gap-7 lg:flex">{items('')}</nav>
          <div className="hidden items-center gap-4 xl:flex"><SocialLinks profile={profile} /><ThemeToggle /></div>
          <div className="flex items-center gap-4 xl:hidden">
            <ThemeToggle />
            <button type="button" className="heading lg:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && (
          <nav className="mt-4 flex max-h-[75vh] flex-col gap-4 overflow-y-auto border-t border-slate-200 py-4 dark:border-white/10 lg:hidden">
            {items('text-left')}
            <div className="flex gap-4 border-t border-slate-200 pt-4 dark:border-white/10"><SocialLinks profile={profile} phone /></div>
          </nav>
        )}
      </div>
    </header>
  );
}

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { isSafeAsset, isSafeLink } from '../shared/urls.js';

// Peta path -> blob URL untuk gambar yang belum dipublikasikan (hanya dipakai di pratinjau CMS).
export const AssetContext = createContext({});
export function useAsset() {
  const pending = useContext(AssetContext);
  return (path) => {
    if (pending[path]) return pending[path];
    if (!isSafeAsset(path)) return undefined;
    return path.startsWith('https://') ? path : import.meta.env.BASE_URL + path;
  };
}

export const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export function ExtLink({ href, children, ...props }) {
  if (!isSafeLink(href)) return null;
  const external = href.startsWith('https://');
  return <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...props}>{children}</a>;
}

export function useInView(threshold = 0.05) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || seen) return undefined;
    if (!window.IntersectionObserver) { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true); }, { threshold });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen, threshold]);
  return [ref, seen];
}

export function Reveal({ children, className = '', delay = 0 }) {
  const [ref, seen] = useInView();
  return <div ref={ref} className={`reveal ${seen ? 'shown' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

export function Section({ id, data, className, children }) {
  return (
    <section id={id} className={`py-20 ${className}`}>
      <div className="container mx-auto px-6">
        <Reveal className="mb-16 text-center">
          <h2 className="heading mb-6 text-4xl font-bold lg:text-5xl">
            {data.title} <span className="gradient-text">{data.highlight}</span>
          </h2>
          <p className="body-text mx-auto max-w-3xl text-xl">{data.subtitle}</p>
        </Reveal>
        {children}
      </div>
    </section>
  );
}

// **teks** menjadi sorotan; tidak ada HTML mentah yang dirender.
export function Rich({ text }) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <span key={i} className="font-semibold text-blue-600 dark:text-blue-400">{part}</span> : part));
}

export function Bullets({ items }) {
  return (
    <ul className="space-y-3">
      {items.map((t, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-400" />
          <span className="body-text text-sm leading-relaxed">{t}</span>
        </li>
      ))}
    </ul>
  );
}

export function Collapse({ open, id, children }) {
  return <div id={id} className={`collapse-panel ${open ? 'open' : ''}`}><div>{children}</div></div>;
}

export function Chevron({ open }) {
  return <ChevronDown size={18} aria-hidden="true" className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />;
}

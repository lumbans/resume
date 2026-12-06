import { useEffect, useState } from 'react';
import Icon from '../../shared/Icon.jsx';
import { Reveal, Section, useInView } from '../ui.jsx';

function Counter({ value, decimals, prefix, suffix }) {
  const [ref, seen] = useInView(0.3);
  const [n, setN] = useState(value);
  useEffect(() => {
    if (!seen || matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(value); return undefined; }
    let frame; const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / 1500, 1);
      setN(value * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, value]);
  const d = Math.min(Math.max(Math.round(decimals) || 0, 0), 4);
  return <span ref={ref}>{prefix}{Number(n).toFixed(d)}{suffix}</span>;
}

function Bars({ chart, gradient, format }) {
  const [ref, seen] = useInView(0.2);
  const max = Math.max(...chart.items.map((i) => i.value), 1);
  return (
    <div ref={ref} className="card p-6">
      <h3 className="heading text-lg font-bold">{chart.title}</h3>
      <p className="muted mb-6 text-sm">{chart.subtitle}</p>
      <ul className="space-y-4">
        {chart.items.map((item, i) => (
          <li key={i} className="grid grid-cols-[7.5rem_1fr_5.5rem] items-center gap-3 text-sm sm:grid-cols-[9rem_1fr_5.5rem]">
            <span className="body-text text-right">{item.name}</span>
            <span className="h-5"><span className={`block h-full min-w-1 rounded-r-md bg-gradient-to-r transition-[width] duration-1000 ${gradient}`} style={{ width: seen ? `${(item.value / max) * 100}%` : 0 }} /></span>
            <span className="body-text text-xs font-semibold">{format(item)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Metrics({ data }) {
  return (
    <Section id="metrics" data={data} className="border-y border-slate-200/50 bg-slate-100/50 dark:border-white/10 dark:bg-navy-light/20">
      <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {data.items.map((m, i) => (
          <Reveal key={i} delay={i * 60} className="card p-4 text-center sm:p-6">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10 text-gold-dark dark:text-gold-light"><Icon name={m.icon} size={22} /></div>
            <div className="gradient-text mb-2 text-3xl font-bold lg:text-4xl"><Counter {...m} /></div>
            <div className="heading font-semibold">{m.label}</div>
            <div className="muted mt-1 text-sm">{m.sublabel}</div>
          </Reveal>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Bars chart={data.outcomes} gradient="from-gold-light via-gold to-gold-dark" format={(i) => `${i.value}%`} />
        <Bars chart={data.scale} gradient="from-gold-light to-gold-dark" format={(i) => i.display} />
      </div>
      <p className="muted mx-auto mt-10 max-w-2xl text-center text-sm">{data.footnote}</p>
    </Section>
  );
}

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Ganti nilai ini jika nama repo atau domain berubah (domain sendiri: '/').
const BASE = process.env.SITE_BASE || '/resume/';
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Meta SEO, JSON-LD, dan Content-Security-Policy dibuat dari content/site.json saat build.
function htmlFromContent() {
  return {
    name: 'html-from-content',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const c = JSON.parse(readFileSync(here('./content/site.json'), 'utf8'));
        const isAdmin = ctx.filename.replace(/\\/g, '/').endsWith('/admin/index.html');
        const tags = [];
        const meta = (attrs) => tags.push({ tag: 'meta', attrs, injectTo: 'head' });
        if (!ctx.server) {
          let formOrigin = '';
          try { formOrigin = ' ' + new URL(c.contact.formEndpoint).origin; } catch { /* formulir nonaktif */ }
          const connect = isAdmin ? "'self'" : `'self'${formOrigin}`;
          meta({ 'http-equiv': 'Content-Security-Policy', content: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src ${connect}; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'` });
        }
        if (isAdmin) return tags;
        const url = c.meta.url.replace(/\/?$/, '/');
        const image = new URL(c.profile.photo, url).href;
        meta({ name: 'author', content: `${c.profile.firstName} ${c.profile.lastName}` });
        meta({ name: 'description', content: c.meta.description });
        for (const [property, content] of Object.entries({ 'og:type': 'profile', 'og:title': c.meta.title, 'og:description': c.meta.socialDescription, 'og:url': url, 'og:image': image, 'profile:first_name': c.profile.firstName, 'profile:last_name': c.profile.lastName })) meta({ property, content });
        for (const [name, content] of Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': c.meta.title, 'twitter:description': c.meta.socialDescription, 'twitter:image': image })) meta({ name, content });
        tags.push({ tag: 'link', attrs: { rel: 'canonical', href: url }, injectTo: 'head' });
        const ld = { '@context': 'https://schema.org', '@type': 'Person', name: `${c.profile.firstName} ${c.profile.lastName}`, jobTitle: c.meta.jobTitle, url, image, worksFor: { '@type': 'Organization', name: c.meta.employer }, address: { '@type': 'PostalAddress', addressLocality: 'Tangerang', addressRegion: 'Banten', addressCountry: 'ID' }, sameAs: [c.profile.linkedin, c.profile.github].filter(Boolean), knowsAbout: c.meta.knowsAbout };
        tags.push({ tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(ld).replace(/</g, '\\u003c'), injectTo: 'head' });
        return { html: html.replace('%TITLE%', esc(c.meta.title)), tags };
      },
    },
  };
}

// Halaman admin butuh server login, jadi tidak ikut ke GitHub Pages (hanya build untuk Docker).
const input = { main: here('./index.html') };
if (process.env.CMS_BUILD === '1') input.admin = here('./admin/index.html');

export default defineConfig({
  base: BASE,
  plugins: [htmlFromContent(), react()],
  build: { rollupOptions: { input } },
  // Saat pengembangan, API dilayani server CMS (service "web").
  server: { proxy: { [`${BASE}api/`]: { target: `http://127.0.0.1:${process.env.CMS_API_PORT || 8080}`, changeOrigin: false } } },
});

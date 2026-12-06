# Lumban Sopian – Portfolio Website

Personal executive portfolio for Lumban Sopian (CISO / DevOps / Cloud leadership).
Live: https://lumbans.github.io/resume/

## Stack
- React 18 + TypeScript, built with Vite 6
- Tailwind CSS + shadcn/ui (Radix primitives), Lucide icons
- Framer Motion (animations), Recharts (metrics charts), React Hook Form (contact form)
- Fonts: Source Serif 4 (headings) + Inter (body); dark theme by default (`src/hooks/use-theme.tsx`)
- Package manager: pnpm (`pnpm-lock.yaml`)

## Page structure (`src/App.tsx`)
Header → Hero → Metrics* → Experience* → Projects → Skills* → Certifications → Insights → Testimonials → Contact → Footer
(*lazy-loaded; the page is wrapped in an `ErrorBoundary`)

Experience cards are collapsed to Title + Company and expand on click.
Positioning conventions: "up to" peak-metric framing and skill tiers (not percentages); no invented numbers.

## Layout
```
src/components/   section components (+ ui/ shadcn primitives)
src/hooks/        use-theme, use-toast, use-mobile
src/lib/utils.ts  helpers
public/           Lumban-Sopian-CV.pdf, images/
```

## Commands
```
pnpm install
pnpm dev       # local dev server
pnpm build     # tsc -b && vite build -> dist/
pnpm lint
pnpm deploy    # builds, then publishes dist/ to GitHub Pages (gh-pages)
```

## Content updates
Content lives directly in the section components under `src/components/`.
Keep it consistent with the CV (`public/Lumban-Sopian-CV.pdf`) and LinkedIn.

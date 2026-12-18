# Portfolio — Manolito Almaden Jr.

Personal portfolio website showcasing my work as an AI Solution Developer. Built with Next.js 16, React 19, and Tailwind CSS 4 as a single static page with scroll-driven editorial sections, an interactive particle background, and a dark/light theme.

**Live:** [https://portfolio-8af.pages.dev](https://portfolio-8af.pages.dev)
**Repo:** [https://github.com/Lito016/Portfolio](https://github.com/Lito016/Portfolio)

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Static Export)
- **UI:** React 19, Tailwind CSS 4, Framer Motion
- **Motion:** GSAP ScrollTrigger with Lenis smooth scrolling
- **Styling:** CSS custom properties design system with dark/light theme
- **Effects:** Canvas-based interactive particle background (custom, zero dependencies)
- **Theme:** Custom theme provider (dark/light/system) with view transitions
- **Deployment:** Cloudflare Pages with GitHub Actions CI/CD

## Sections

The site is one static page (`src/app/page.tsx`). The former secondary routes
(projects, stats, blog, education, uses, now, resume) were retired in the
single-page rebuild. All copy is static data from `src/data/` — there is no
client-side fetching and no contact form.

| Section | Description |
|---------|-------------|
| Hero | Positioning statement, particle canvas, portrait, project and GitHub calls to action |
| Work | Three featured project cards plus an "Also shipped" list |
| About | Positioning statement with background metadata |
| Skills | Eight skill domains, detail revealed on hover, focus or tap |
| Experience | Work history |
| Contact | Email, LinkedIn and GitHub links with a mail-to call to action |
| Footer | Handle, location, social links |

`/resume.pdf` is served as a static file from `public/`.

## Featured Projects

- **Quill MCP** — Model Context Protocol server giving AI assistants persistent, structured memory over a Markdown notes vault
- **Barangay Digital Portal** — Document requests, resident and household records, payments and complaints
- **Inventory Management System** — Fabric trading, printing orders, inventory, and finance

Also listed under "Also shipped": University Management System, Dish Manager, NeuralAI SaaS Landing.

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production (static export to out/)
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to view the site locally.

## Deployment

Pushes to `main` automatically trigger a build and deploy to Cloudflare Pages via GitHub Actions.

Manual deploy:

```bash
npm run build
npx wrangler pages deploy out --project-name portfolio
```

## Project Structure

```
src/
├── app/                  # Single static page + metadata routes
├── components/
│   ├── hero/             # Hero composition, particle canvas, scroll cue
│   ├── layout/           # Header, Footer
│   ├── scroll/           # Scroll primitives
│   ├── sections/         # Hero, Work, About, Skills, Experience, Contact
│   ├── shared/           # Reveal wrappers, theme toggle, skeletons
│   └── work/             # Featured card, secondary row, showcase UI
├── config/               # Site config, navigation
├── data/                 # Static content (projects, skills, experience, ...)
└── lib/                  # Dates, types, scroll progress hook
```

## License

MIT

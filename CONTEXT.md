# portfolio-v2 — Engineering Context

> Up-to-date reference for `portfolio-v2` (https://shashankdhiman.in). Read before making changes.

## 1. Purpose & Audience

**Shashank Dhiman's** personal portfolio — Executive Software Developer (Backend & AI) at Masters' Union.
The site serves three audiences with plain-English stories first and collapsible `</> The technical version` proof right underneath:

1. **Hiring managers / recruiters** — clear above-the-fold positioning, clickable `ProofNumber` receipts on every metric, in-site `/resume` viewer, and `/for/[area]` team lenses.
2. **Senior engineers / tech leads** — interactive systems toys (`FailureStepper`, `RunAnExam`, `RoomsDemo`, `PaginationDemo`, `ModelCallDemo`), incident write-ups, `⌘K` REPL terminal, `/llms.txt`, and `/resume.json`.
3. **Founders / freelance & advisory contacts** — direct contact form via Resend (`/api/contact`) plus live apps (`proctoring.shashankdhiman.in`, `eventify.shashankdhiman.in`, `tracklane.shashankdhiman.in`) and the walkable 3D archipelago (`/world`).

## 2. Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16.2.6** (App Router, TypeScript) | Turbopack pinned to project root |
| React | **19.2.4** | Plain `ref` props supported |
| Styling | **Tailwind CSS v4** | CSS-first tokens in `src/app/globals.css` |
| Motion | **Framer Motion 12** + CSS animations | All motion respects `prefers-reduced-motion` |
| Typography | `next/font/google` — **Archivo** (variable width), **Figtree**, **IBM Plex Mono** | Variables: `--font-archivo`, `--font-figtree`, `--font-plex-mono` |
| 3D | **Three.js 0.185** | Lazy-loaded `AvatarDock` (`src/components/avatar-dock/`) + static archipelago in `public/world/index.html` |
| Resume Viewer | **pdfjs-dist 5.7.284** | Worker & fonts in `public/pdf/`; renders `public/Shashank_Resume.pdf` |
| Email | **Resend** | `src/app/api/contact/route.ts` (only dynamic route) |
| Telemetry | `@vercel/analytics` + `@vercel/speed-insights` | |

## 3. Route Map

| Route | Purpose |
|---|---|
| `/` | Hero + clickable proof receipts, Selected Work, Strengths Bento, Failure Stepper, Career Line + Execution Expert Award Lightbox, TrackLane bar, Closing + 3D invite |
| `/work` | Work index with team lens strip (`/for/[area]`), main case studies, and smaller work |
| `/work/proctoring-system` | Case study with `FailureStepper`, `RunAnExam` simulator, code blocks, `BeforeAfter`, and zoomable WebP architecture diagram |
| `/work/ai-features` | 3 production AI features, interactive `ModelCallDemo`, and OpenRouter gateway snippet |
| `/work/messaging-system` | Unified chat engine, `RoomsDemo`, `PaginationDemo` (`OFFSET` vs keyset cursor), Redis/SQL snippets, and zoomable WebP architecture diagram |
| `/work/tracklane` | TrackLane case study: what works today, how the database protects the record, screenshots, and the build plan & roadmap bar |
| `/for/[area]` | Tailored lenses (`payments`, `devtools`, `scale`, `ai`), `noindex` for sharing/filtering |
| `/writing` | Long reads (external) + structured production incident notes |
| `/about` | Story, Career Line, Award Card, Working Principles, `ToolGrid` |
| `/resume` | In-site `pdfjs-dist` resume viewer with zoom + download of `public/Shashank_Resume.pdf` |
| `/contact` | Resend-powered contact form + direct email/LinkedIn/GitHub/Resume links |
| `/world` | Redirects to static `public/world/index.html` (walkable 3D archipelago with tour, map, journal, and Exam Hall simulation) |
| `/llms.txt`, `/llms-full.txt`, `/resume.json` | Machine-readable profile endpoints built from the same `src/lib/*` data files |

## 4. Single Source of Truth (`src/lib/`)

- `person.ts` — Name, role, email, phone, resume paths, GitHub/LinkedIn/LeetCode/blog URLs
- `work-data.ts` — Shared `R` proof receipts, `projects`, `moreWork`, `tracklaneRoadmap`
- `experience-data.ts` — `career`, `currentRole`, `educationLine`, `recognition` (award photos/certificate)
- `skills.ts` — `STRENGTHS` and `SKILL_GROUPS` (icons resolved via `tech.ts` + `tech-brands.ts`)
- `lenses.ts` — `/for/[area]` lens definitions
- `writing.ts` — `articles`, `incidents`, `upcoming`
- `assets.ts` & `world.ts` — `assetUrl()`, `artUrl()`, and 3D world preload/handoff config
- `profile.ts` & `seo.ts` — JSON-LD graphs, JSON Resume, and `llms-full.txt` builders

## 5. Conventions & Asset Rules

- **Verify before shipping:** Run `npm run lint` and `npm run build` after changes.
- **Asset hygiene:** Keep `public/` lean — store diagrams and illustrations as `.webp`, keep local design/3D source archives in `/design/avatar` or `/prototypes` (both gitignored).
- **Editorial voice:** Plain words first, numbers backed by `Receipt` objects, no buzzword filler, collapsible `ForEngineers` for code and deep technical details.
- **Standalone demo app:** `apps/proctoring` is an independent Next.js app (deployed at `proctoring.shashankdhiman.in`).

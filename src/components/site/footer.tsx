import Link from "next/link";
import Image from "next/image";
import { Big_Shoulders } from "next/font/google";
import { person } from "@/lib/person";
import { WORLD_LINK } from "@/lib/world";
import { SOCIAL_ICONS } from "@/lib/social-icons";
import { InView } from "@/components/sections/in-view";
import { ME } from "@/components/sections/me-art";
import { NAV } from "./nav-data";
import { BackToTop, LocalTime, TerminalHint } from "./footer-bits";

const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: "900",
  display: "swap",
  preload: false,
});

/** Pages are built ahead of time, so this is the date of the last deploy. */
const BUILT = new Date();
const UPDATED = BUILT.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

const SYSTEMS = [
  { href: "/work/proctoring-system", label: "Exam Proctoring", tag: "200+" },
  { href: "/work/messaging-system", label: "Platform Chat", tag: "−70%" },
  { href: "/work/ai-features", label: "AI Features", tag: "3 live" },
  { href: "/work/tracklane", label: "Tracklane", tag: "WIP" },
] as const;

const SOCIALS = [
  { key: "github", label: "GitHub", href: person.github.url },
  { key: "linkedin", label: "LinkedIn", href: person.linkedin.url },
  { key: "leetcode", label: "LeetCode", href: person.leetcode.url },
] as const;

/**
 * Clean dark architectural footer (Discord-style proportions on warm charcoal
 * ink #121110, zero muddy gradients):
 *  - Upper row: sticker portrait + locale pill + socials on left; 3 clean link columns on right.
 *  - Middle rule: Back to top, copyright, updated stamp, and ⌘K terminal shortcut.
 *  - Bottom edge: full-width heavy Archivo wordmark anchored cleanly into the floor.
 */
export function SiteFooter() {
  return (
    <footer className="relative mt-16 overflow-hidden rounded-t-[24px] border-t border-paper/10 bg-ink text-paper sm:rounded-t-[32px] md:mt-24 md:rounded-t-[40px]">
      <div className="container-site pt-10 md:pt-16">
        {/* Upper structured grid */}
        <div className="grid gap-10 pb-10 md:grid-cols-12 md:gap-8 md:pb-14">
          {/* Brand, waving sticker portrait, locale pill & socials */}
          <div className="md:col-span-5 md:pr-6">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div
                aria-hidden
                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-paper/15 bg-paper px-1 pt-1.5 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.65)] -rotate-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-0 sm:h-16 sm:w-16"
              >
                <Image
                  src={ME.wave.src}
                  alt=""
                  width={ME.wave.w}
                  height={ME.wave.h}
                  sizes="64px"
                  quality={90}
                  className="h-full w-full object-contain object-bottom mix-blend-multiply"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-paper sm:text-[20px]">
                  {person.name}
                </p>
                <p className="mt-1 inline-flex items-center gap-2 text-[13px] text-paper/65">
                  <span aria-hidden className="foot-dot relative h-2 w-2 rounded-full bg-ok" />
                  <span>Open to backend &amp; AI roles</span>
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-[34ch] text-[14.5px] leading-relaxed text-paper/65 sm:mt-5 sm:text-[15px]">
              {person.title} at {person.company}. Building reliable backends, realtime systems, and production AI.
            </p>

            {/* Compact locale + live IST clock pill */}
            <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-paper/10 bg-paper/[0.05] px-3 py-1.5 font-mono text-[11.5px] text-paper/75 sm:mt-5 sm:px-3.5 sm:py-2 sm:text-[12px]">
              <span>{person.location}</span>
              <span aria-hidden className="text-paper/25">·</span>
              <LocalTime />
              <span className="text-paper/45">IST</span>
            </div>

            {/* Social icons + direct PDF download */}
            <div className="mt-5 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-2.5">
              {SOCIALS.map((s) => {
                const icon = SOCIAL_ICONS[s.key];
                return (
                  <a
                    key={s.key}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    data-cursor={s.label}
                    className="press grid h-10 w-10 place-items-center rounded-xl border border-paper/12 bg-paper/[0.05] text-paper/75 transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-paper/35 hover:bg-paper/12 hover:text-paper"
                  >
                    <svg viewBox={icon.viewBox} aria-hidden className="h-[17px] w-[17px]">
                      <path d={icon.d} fill="currentColor" />
                    </svg>
                  </a>
                );
              })}
              <a
                href={person.resumePdf}
                download
                className="press inline-flex h-10 items-center gap-1.5 rounded-xl border border-paper/15 bg-paper/[0.05] px-3.5 text-[13.5px] font-medium text-paper/85 transition-colors hover:border-paper/40 hover:bg-paper/12 hover:text-paper"
              >
                CV PDF <span aria-hidden>↓</span>
              </a>
            </div>
          </div>

          {/* Right link columns (weighted 2-up on phones so "Exam Proctoring 200+" stays 1 line, 3-up on sm+) */}
          <div className="grid grid-cols-[0.78fr_1.22fr] gap-x-5 gap-y-8 sm:grid-cols-3 md:col-span-7 md:gap-8">
            <nav aria-label="Footer pages">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-paper/45">
                Explore
              </p>
              <ul className="mt-3.5 space-y-2 text-[14.5px] sm:mt-4 sm:space-y-2.5">
                {[...NAV, { href: person.resumeUrl, label: "Resume" }].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex min-h-8 items-center text-paper/75 transition-colors hover:text-paper hover:underline hover:underline-offset-4">
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <a
                    href={WORLD_LINK}
                    data-cursor="Walk in"
                    className="inline-flex min-h-8 items-center gap-1 text-paper/75 transition-colors hover:text-paper hover:underline hover:underline-offset-4"
                  >
                    3D World <span aria-hidden className="text-[11px] text-paper/40">↗</span>
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Featured systems">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-paper/45">
                Systems
              </p>
              <ul className="mt-3.5 space-y-2 text-[14px] sm:mt-4 sm:space-y-2.5 sm:text-[14.5px]">
                {SYSTEMS.map((sys) => (
                  <li key={sys.href}>
                    <Link
                      href={sys.href}
                      className="group inline-flex min-h-8 items-center gap-2 whitespace-nowrap text-paper/75 transition-colors hover:text-paper"
                    >
                      <span className="group-hover:underline group-hover:underline-offset-4">{sys.label}</span>
                      <span className="shrink-0 rounded bg-paper/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-paper/50 group-hover:text-paper/80">
                        {sys.tag}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="col-span-2 border-t border-paper/10 pt-6 sm:col-span-1 sm:border-t-0 sm:pt-0">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-paper/45">
                Resources
              </p>
              <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-[14.5px] sm:mt-4 sm:block sm:space-y-2.5">
                {SOCIALS.map((s) => (
                  <li key={s.key}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 text-paper/75 transition-colors hover:text-paper hover:underline hover:underline-offset-4"
                    >
                      {s.label} <span aria-hidden className="text-[11px] text-paper/40">↗</span>
                    </a>
                  </li>
                ))}
                <li>
                  <a href="/llms.txt" className="inline-flex min-h-8 items-center font-mono text-[13px] text-paper/60 transition-colors hover:text-paper hover:underline hover:underline-offset-4">
                    llms.txt
                  </a>
                </li>
                <li>
                  <a href="/resume.json" className="inline-flex min-h-8 items-center font-mono text-[13px] text-paper/60 transition-colors hover:text-paper hover:underline hover:underline-offset-4">
                    resume.json
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Clean divider utility bar */}
        <div className="flex flex-col items-start justify-between gap-3 border-t border-paper/10 py-5 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start gap-2.5 text-[12.5px] text-paper/50 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:text-[13px]">
            <BackToTop dark />
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>© {BUILT.getFullYear()} {person.name}</span>
              <span aria-hidden className="text-paper/25">·</span>
              <span>
                Updated <time dateTime={BUILT.toISOString().slice(0, 10)}>{UPDATED}</time>
              </span>
            </span>
          </div>

          <TerminalHint dark />
        </div>
      </div>

      {/* Blueprint Poster wordmark: single-line Big Shoulders Display aligned cleanly to container-site */}
      <InView className="foot-name container-site overflow-hidden pb-5 pt-4 md:pb-7 md:pt-5">
        {/* Top architectural drafting rule with registration crosshairs & coordinates */}
        <div
          aria-hidden
          className="mb-3 flex items-center gap-3 font-mono text-[10px] tracking-[0.14em] text-paper/40 sm:mb-4 sm:text-[10.5px]"
        >
          <span className="inline-flex shrink-0 items-center gap-2">
            <svg viewBox="0 0 12 12" className="h-3 w-3 text-paper/45" fill="none">
              <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1" />
              <circle cx="6" cy="6" r="2.2" stroke="currentColor" strokeWidth="0.9" />
            </svg>
            <span>31.326° N · 75.576° E</span>
          </span>

          <svg viewBox="0 0 600 12" preserveAspectRatio="none" className="h-3 min-w-0 flex-1 text-paper/20" fill="none">
            <path d="M0 6h284M316 6h284" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <path d="M60 3v6M180 4v4M420 4v4M540 3v6" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <path d="M300 2.5 304.5 6 300 9.5 295.5 6Z" fill="var(--signal-cta)" />
          </svg>

          <span className="hidden shrink-0 items-center gap-2 sm:inline-flex">
            <span>SHEET 01 / {BUILT.getFullYear()}</span>
            <svg viewBox="0 0 12 12" className="h-3 w-3 text-paper/45" fill="none">
              <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1" />
              <circle cx="6" cy="6" r="2.2" stroke="currentColor" strokeWidth="0.9" />
            </svg>
          </span>
        </div>

        {/* Giant single-line Big Shoulders wordmark (uses <div> so global p { text-wrap: pretty } never wraps it) */}
        <div className="relative flex justify-center px-1 sm:px-3">
          <svg aria-hidden viewBox="0 0 14 14" className="pointer-events-none absolute bottom-0.5 left-0 hidden h-3 w-3 text-paper/25 sm:block" fill="none">
            <path d="M1 1v12h12" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <svg aria-hidden viewBox="0 0 14 14" className="pointer-events-none absolute bottom-0.5 right-0 hidden h-3 w-3 text-paper/25 sm:block" fill="none">
            <path d="M13 1v12H1" stroke="currentColor" strokeWidth="1.2" />
          </svg>

          <div
            aria-hidden
            className={`${bigShoulders.className} foot-name-text select-none whitespace-nowrap text-center bg-gradient-to-b from-paper via-paper/88 to-paper/22 bg-clip-text text-[clamp(2.55rem,11.2vw,8.9rem)] font-black uppercase leading-[0.86] tracking-[0.015em] text-transparent`}
          >
            {person.name}
          </div>
        </div>
      </InView>
    </footer>
  );
}

import Link from "next/link";
import Image from "next/image";
import { person } from "@/lib/person";
import { WORLD_LINK } from "@/lib/world";
import { SOCIAL_ICONS } from "@/lib/social-icons";
import { InView } from "@/components/sections/in-view";
import { ME } from "@/components/sections/me-art";
import { CopyEmail } from "@/components/sections/copy-email";
import { NAV } from "./nav-data";
import { BackToTop, LocalTime, TerminalHint } from "./footer-bits";

/** Pages are built ahead of time, so this is the date of the last deploy. */
const BUILT = new Date();
const UPDATED = BUILT.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

const SOCIALS = [
  { key: "linkedin", label: "LinkedIn", href: person.linkedin.url, brand: "#0A66C2" },
  { key: "github", label: "GitHub", href: person.github.url, brand: "#181717" },
  { key: "leetcode", label: "LeetCode", href: person.leetcode.url, brand: "#E08A00" },
] as const;

/**
 * Footer: one compact row (where I am and when, the pages, the profiles),
 * then my name drawn big across the page, inking in as you reach it, with
 * the waving drawing of me peeking over it. The ask itself lives in the
 * "Let's talk" card just above, so the footer doesn't repeat it.
 */
export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-hairline md:mt-28">
      <div className="container-site grid gap-7 pt-8 md:grid-cols-[1.2fr_1fr_auto] md:gap-10 md:pt-12">
        {/* Where and when */}
        <div className="text-[14px] text-ink-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-ink-2">
                <span aria-hidden className="foot-dot relative h-2 w-2 rounded-full bg-ok" />
                {person.locationDetail}
              </p>
              <p className="mt-1.5">
                {person.location} · <LocalTime /><span className="hidden sm:inline"> there</span>
              </p>
            </div>
            <div className="flex gap-1.5 md:hidden">
              <Socials />
            </div>
          </div>
          <div className="mt-4">
            <CopyEmail email={person.email} tone="light" />
          </div>
        </div>

        {/* Pages */}
        <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-6 gap-y-1 text-[15px] md:grid md:grid-cols-2 md:gap-x-10">
          {[...NAV, { href: person.resumeUrl, label: "Resume" }].map((l) => (
            <Link key={l.href} href={l.href} className="foot-link flex min-h-10 items-center text-ink-2 hover:text-ink md:min-h-9">
              {l.label}
            </Link>
          ))}
          <a href={WORLD_LINK} data-cursor="Walk in" className="foot-link flex min-h-10 items-center text-ink-2 hover:text-ink md:min-h-9">
            3D version
          </a>
        </nav>

        {/* Profiles (laptop column; on phones they sit beside the email) */}
        <div className="hidden items-start gap-2 md:flex md:justify-end">
          <Socials />
        </div>
      </div>

      {/* Sign-off: the name at its natural shape, underlined in pencil, with
          the waving drawing of me standing beside it. */}
      <InView className="foot-name container-site mt-10 flex items-end gap-4 border-b md:gap-8 border-hairline md:mt-16">
        <div className="pb-6 md:pb-8">
          <p className="relative inline-block">
            <span className="foot-name-text block whitespace-nowrap font-display text-[clamp(1.75rem,7.6vw,4.5rem)] leading-[0.95] tracking-[-0.02em] text-ink">
              {person.name}
            </span>
            <svg aria-hidden viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2.5 left-0 h-[10px] w-full overflow-visible md:-bottom-3.5">
              <path
                className="foot-underline nodraw"
                d="M2 7 C 70 3, 150 10, 220 6 S 285 5, 298 7"
                fill="none"
                stroke="var(--signal-cta)"
                strokeWidth="3.4"
                strokeLinecap="round"
                pathLength={1}
              />
            </svg>
          </p>
          <p className="foot-role mt-5 text-[14px] text-ink-3 md:mt-7 md:text-[15px]">{person.role}</p>
        </div>
        {/* As tall as the name and role beside it: it stands on the same line
            and its head lines up with the top of the name. */}
        <div aria-hidden className="foot-peek pointer-events-none hidden h-[152px] shrink-0 self-end lg:block">
          <Image src={ME.wave.src} alt="" width={ME.wave.w} height={ME.wave.h} sizes="140px" quality={90} className="h-full w-auto" />
        </div>
      </InView>

      {/* Bottom line. The right-hand corner stays clear for the 3D avatar. */}
      <div className="container-site flex flex-wrap items-center gap-x-5 gap-y-2 py-5 text-[13px] text-ink-4 md:py-6">
        <BackToTop />
        <span className="flex items-center gap-x-3">
          <span>© {BUILT.getFullYear()} {person.name}</span>
          <span aria-hidden className="text-line-strong">/</span>
          <span>
            Updated <time dateTime={BUILT.toISOString().slice(0, 10)}>{UPDATED}</time>
          </span>
        </span>
        <span aria-hidden className="hidden text-line-strong md:inline">/</span>
        <TerminalHint />
      </div>
    </footer>
  );
}

function Socials() {
  return (
    <>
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
            className="foot-social press grid h-11 w-11 place-items-center rounded-full border border-line text-ink-2"
            style={{ ["--brand" as string]: s.brand }}
          >
            <svg viewBox={icon.viewBox} aria-hidden className="h-[18px] w-[18px]">
              <path d={icon.d} fill="currentColor" />
            </svg>
          </a>
        );
      })}
    </>
  );
}

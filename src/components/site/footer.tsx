import Link from "next/link";
import { person } from "@/lib/person";
import { WORLD_LINK } from "@/lib/world";
import { NAV } from "./nav-data";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-hairline md:mt-32">
      <div className="container-site grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:py-16">
        <div>
          <p className="font-display text-[26px] leading-tight tracking-[-0.02em]">
            Hiring for backend or AI work?
          </p>
          <p className="mt-2 max-w-[38ch] text-[15px] text-ink-3">
            Open to backend and AI engineering roles at product companies.
          </p>
          <a
            href={`mailto:${person.email}`}
            className="mt-5 inline-flex min-h-11 items-center text-[17px] font-medium underline decoration-line-strong underline-offset-[6px] transition-colors hover:decoration-signal-cta"
          >
            {person.email}
          </a>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-6 text-[15px] md:grid-cols-1">
          {NAV.map((l) => (
            <Link key={l.href} href={l.href} className="flex min-h-11 items-center text-ink-2 hover:text-ink md:min-h-9">
              {l.label}
            </Link>
          ))}
          <a href={WORLD_LINK} className="flex min-h-11 items-center text-ink-2 hover:text-ink md:min-h-9">
            3D version
          </a>
        </nav>

        <div className="grid grid-cols-2 content-start gap-x-6 text-[15px] md:grid-cols-1">
          {[
            { href: person.linkedin.url, label: "LinkedIn" },
            { href: person.github.url, label: "GitHub" },
            { href: person.leetcode.url, label: "LeetCode" },
            { href: person.resumeUrl, label: "Resume (PDF)" },
          ].map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center text-ink-2 hover:text-ink md:min-h-9"
            >
              {l.label} <span aria-hidden className="ml-1 text-ink-4">↗</span>
            </a>
          ))}
        </div>
      </div>
      <div className="container-site flex flex-col gap-1 border-t border-hairline py-6 text-[13px] text-ink-4 sm:flex-row sm:justify-between">
        <span>
          {person.name} · {person.role}
        </span>
        <span>{person.location}</span>
      </div>
    </footer>
  );
}

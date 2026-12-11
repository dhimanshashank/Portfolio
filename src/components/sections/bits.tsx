import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/** Section heading: small kicker, serif title, optional lede and link. */
export function SectionHead({
  kicker,
  title,
  lede,
  ledeOnPhone = true,
  link,
  className,
  as: H = "h2",
}: {
  kicker?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  /** false: hide the lede below md, where the section is already obvious. */
  ledeOnPhone?: boolean;
  link?: { href: string; label: string };
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <Reveal className="max-w-[46rem]">
        {kicker && (
          <p className="kicker">
            {kicker}
          </p>
        )}
        <H className={cn(H === "h1" ? "display-xl" : "display-lg", kicker && "mt-3")}>{title}</H>
        {lede && <p className={cn("mt-4 max-w-[58ch] text-[17px] leading-relaxed text-ink-2 md:text-[18px]", !ledeOnPhone && "hidden md:block")} >{lede}</p>}
      </Reveal>
      {link && <ArrowLink href={link.href}>{link.label}</ArrowLink>}
    </div>
  );
}

export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const external = /^https?:/.test(href);
  const cls = cn(
    "group inline-flex min-h-11 shrink-0 items-center gap-2 text-[15px] font-medium text-ink underline decoration-line-strong underline-offset-[6px] transition-colors hover:decoration-signal-cta",
    className,
  );
  const arrow = (
    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
      {external ? "↗" : "→"}
    </span>
  );
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {children} {arrow}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children} {arrow}
    </Link>
  );
}

export function Button({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const external = /^https?:/.test(href);
  const cls = cn(
    "press roll-host inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[16px] font-medium transition-colors",
    variant === "primary"
      ? "btn-sheen bg-signal-cta text-white hover:bg-signal-cta-hi"
      : "border border-line-strong bg-card/60 text-ink hover:border-ink",
    className,
  );
  if (external || href.startsWith("/world")) {
    return (
      <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-line px-2.5 py-1 text-[12.5px] leading-none text-ink-3",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Project status as a signal, not a pill. Live work shows a small heartbeat
 * trace (the line an uptime monitor draws) that keeps travelling; work in
 * progress shows a short striped build bar. Text stays plain.
 */
export function StatusTag({ status }: { status: "In production" | "In development" }) {
  const live = status === "In production";
  return (
    <span className={cn("inline-flex items-center gap-2 text-[13px] font-medium", live ? "text-ok" : "text-[#8a5a08]")}>
      {live ? (
        <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden className="pulse-trace overflow-visible">
          <path d="M0 7h9l2.5-5 4 10 3-7 2 2H34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
        </svg>
      ) : (
        <span aria-hidden className="build-mini relative block h-[6px] w-[30px] overflow-hidden rounded-[2px] bg-[#8a5a08]/15" />
      )}
      {live ? "Live" : "Building"}
    </span>
  );
}

/** Tech names as a quiet mono line instead of a row of pills. */
export function StackLine({ items, className }: { items: string[]; className?: string }) {
  return (
    <p className={cn("font-mono text-[12px] leading-relaxed text-ink-4", className)}>
      {items.map((t, i) => (
        <span key={t}>
          {i > 0 && <span className="px-1.5 text-ink/20">/</span>}
          {t}
        </span>
      ))}
    </p>
  );
}

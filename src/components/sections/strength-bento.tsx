import { STRENGTHS } from "@/lib/skills";
import { cn } from "@/lib/utils";
import { InView } from "./in-view";
import { TechStack } from "./tech-stack";

/* One line drawing per strength, drawn in when the grid is reached. */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICONS = [
  // APIs and databases: a stacked database with a quick arrow through it
  <g key="db">
    <ellipse cx="24" cy="12" rx="13" ry="5" {...S} pathLength={1} />
    <path d="M11 12v22c0 2.8 5.8 5 13 5s13-2.2 13-5V12" {...S} pathLength={1} />
    <path d="M11 23c0 2.8 5.8 5 13 5s13-2.2 13-5" {...S} pathLength={1} />
    <path d="M3 30h14M13 26l4 4-4 4" {...S} stroke="var(--signal)" pathLength={1} />
  </g>,
  // Chat and live: two bubbles
  <g key="chat">
    <path d="M6 10h24a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H16l-6 5v-5H6a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" {...S} pathLength={1} />
    <path d="M38 18h4a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-2v4l-5-4h-9a4 4 0 0 1-4-4v-1" {...S} pathLength={1} />
    <path d="M10 19h16" {...S} stroke="var(--signal)" pathLength={1} />
  </g>,
  // AI with guardrails: a spark inside a shield
  <g key="ai">
    <path d="M24 4l16 6v12c0 10-7 17-16 20C15 39 8 32 8 22V10z" {...S} pathLength={1} />
    <path d="M24 13l2.4 6.6L33 22l-6.6 2.4L24 31l-2.4-6.6L15 22l6.6-2.4z" {...S} stroke="var(--signal)" pathLength={1} />
  </g>,
  // Cloud plumbing: a cloud with a queue under it
  <g key="cloud">
    <path d="M14 26a8 8 0 0 1 1-15.9A11 11 0 0 1 36 12a7 7 0 0 1 0 14z" {...S} pathLength={1} />
    <path d="M12 34h6M21 34h6M30 34h6" {...S} stroke="var(--signal)" pathLength={1} />
    <path d="M24 26v4" {...S} pathLength={1} />
  </g>,
];

/**
 * <StrengthBento>
 *
 * The four strengths as an asymmetric grid of separate tiles: a wide tile
 * and a narrow one on each row, swapped on the second row. Each tile has
 * its own drawing, the title, one plain line, and the tools in quiet mono.
 * Tiles lift a little on hover.
 */
export function StrengthBento() {
  const spans = ["col-span-4", "col-span-2", "col-span-2", "col-span-4"];
  return (
    <InView className="mt-10 grid grid-cols-6 gap-4">
      {STRENGTHS.map((s, i) => {
        const wide = spans[i] === "col-span-4";
        return (
          <article
            key={s.title}
            className={cn(
              "rise group relative flex min-h-[260px] flex-col overflow-hidden rounded-[26px] border border-line bg-card p-7 transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-line-strong hover:shadow-[0_30px_60px_-40px_rgba(18,17,16,0.45)] lg:p-8",
              spans[i],
            )}
            style={{ ["--d" as string]: i }}
          >
            <div className="flex items-start justify-between">
              <span className="draw flex h-14 w-14 items-center justify-center rounded-2xl bg-paper-soft text-ink-2 transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-3">
                <svg viewBox="0 0 48 44" className="h-9 w-9" aria-hidden>
                  {ICONS[i]}
                </svg>
              </span>
              <span className="font-mono text-[12px] text-ink-4">0{i + 1}</span>
            </div>
            <div className={cn("mt-auto pt-10", wide && "max-w-[34rem]")}>
              <h3 className={cn("font-display leading-tight", wide ? "text-[30px] lg:text-[34px]" : "text-[24px] lg:text-[26px]")}>
                {s.title}
              </h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{s.line}</p>
              <TechStack items={s.tools} className="mt-5" />
            </div>
            {wide && (
              <svg
                viewBox="0 0 48 44"
                aria-hidden
                className="pointer-events-none absolute -right-6 -top-4 h-56 w-56 text-ink/[0.045] transition-transform duration-700 group-hover:-translate-x-2 group-hover:rotate-6"
              >
                {ICONS[i]}
              </svg>
            )}
          </article>
        );
      })}
    </InView>
  );
}

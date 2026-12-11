import { career } from "@/lib/experience-data";
import { cn } from "@/lib/utils";
import { InView } from "./in-view";

/**
 * Career as a ruled log: date in mono, a hairline rule down the left that
 * draws as it scrolls into view, entries on the right. Promotions and the
 * award get a longer orange tick instead of a bullet.
 * `compact` (homepage) shows the Masters' Union years and folds the rest.
 */
export function CareerLine({ compact = false }: { compact?: boolean }) {
  const stops = compact ? career.filter((c) => c.org.startsWith("Masters")) : career;
  const earlier = compact ? career.filter((c) => !c.org.startsWith("Masters")) : [];

  return (
    <div>
      <InView as="ol" className="career-rail relative pl-6 md:pl-8">
        {stops.map((c, n) => {
          const big = c.kind === "award" || c.kind === "promotion";
          return (
            <li key={c.date + c.title} className={cn("rise relative last:pb-0", compact ? "pb-5 md:pb-7" : "pb-7")} style={{ ["--d" as string]: n }}>
              <span
                aria-hidden
                className={cn(
                  "absolute -left-6 top-[0.6em] h-[1.5px] md:-left-8",
                  big ? "w-4 bg-signal-cta md:w-6" : "w-2.5 bg-ink-4 md:w-3.5",
                )}
              />
              <p className="font-mono text-[12.5px] text-ink-4">{c.date}</p>
              <p className="mt-1 text-[17px] font-medium leading-snug">
                {c.title}
                {c.kind === "promotion" && (
                  <span className="ml-2 rounded-full border border-signal-cta/40 px-2 py-[2px] align-middle font-mono text-[11px] text-accent">
                    promoted
                  </span>
                )}
              </p>
              <p className="text-[14px] text-ink-3">{c.org}</p>
              <p className={cn("mt-1 max-w-[56ch] text-[15px] leading-relaxed text-ink-2", compact && "hidden md:block")}>
                {c.line}
              </p>
            </li>
          );
        })}
      </InView>
      {earlier.length > 0 && (
        <p className="mt-6 border-t border-line pt-4 text-[14px] leading-relaxed text-ink-3">
          <span className="text-ink-2">Before that:</span>{" "}
          {earlier.map((c) => `${c.title} (${c.org.split(",")[0]}, ${c.date})`).join(" · ")}
        </p>
      )}
    </div>
  );
}

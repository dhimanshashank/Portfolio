import { tracklaneRoadmap } from "@/lib/work-data";
import { cn } from "@/lib/utils";
import { InView } from "./in-view";

/**
 * Tracklane's versions as a segmented build bar: one segment per version,
 * solid when shipped, striped and moving while being built, empty when
 * planned. Segments fill in one after another when the bar is reached.
 * `compact` (homepage) adds a now/next line; `detail` lists what each
 * version teaches (/work/tracklane).
 */
export function TracklaneBar({ detail = false, compact = false }: { detail?: boolean; compact?: boolean }) {
  const now = tracklaneRoadmap.find((v) => v.status === "building");
  const next = tracklaneRoadmap.find((v) => v.status === "next");

  return (
    <InView>
      <ol className={cn("grid", compact ? "grid-cols-6 gap-1.5" : "grid-cols-1 gap-3 md:grid-cols-6 md:gap-1.5")}>
        {tracklaneRoadmap.map((v, i) => (
          <li key={v.v} className={cn(!compact && "grid grid-cols-[64px_1fr] items-start gap-3 md:block")}>
            <div
              className={cn(
                "rise relative h-2.5 overflow-hidden rounded-[3px]",
                !compact && "mt-2 md:mt-0",
                v.status === "shipped" && "bg-signal-cta",
                v.status === "building" && "segment-building bg-signal-cta/25",
                v.status === "next" && "bg-ink/[0.08]",
              )}
              style={{ ["--d" as string]: i }}
              aria-hidden
            />
            <div className={cn(compact ? "mt-2" : "md:mt-3")}>
              <p className="flex items-baseline gap-2 font-mono text-[12px] text-ink-3 md:text-[12.5px]">
                <span className="text-ink">{v.v}</span>
                {!compact && (
                  <span
                    className={cn(
                      v.status === "shipped" && "text-ok",
                      v.status === "building" && "text-accent",
                      v.status === "next" && "text-ink-4",
                    )}
                  >
                    {v.status === "shipped" ? "shipped" : v.status === "building" ? "building" : "planned"}
                  </span>
                )}
              </p>
              {!compact && (
                <>
                  <p className="mt-1 text-[15px] font-medium leading-snug">{v.name}</p>
                  {detail && <p className="mt-1.5 text-[14px] leading-relaxed text-ink-3">{v.teaches}</p>}
                </>
              )}
            </div>
          </li>
        ))}
      </ol>

      {compact && (
        <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-[15px] sm:grid-cols-2">
          {now && (
            <div>
              <dt className="font-mono text-[12.5px] text-accent">Building now · {now.v}</dt>
              <dd className="mt-1 font-medium">{now.name}</dd>
            </div>
          )}
          {next && (
            <div>
              <dt className="font-mono text-[12.5px] text-ink-4">Next · {next.v}</dt>
              <dd className="mt-1 font-medium">{next.name}</dd>
            </div>
          )}
        </dl>
      )}
      {compact && (
        <p className="sr-only">
          Versions: {tracklaneRoadmap.map((v) => `${v.v} ${v.name} (${v.status})`).join(", ")}
        </p>
      )}
    </InView>
  );
}

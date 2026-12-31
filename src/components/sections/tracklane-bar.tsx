import { tracklaneRoadmap, versionStatus } from "@/lib/work-data";
import { cn } from "@/lib/utils";
import { InView } from "./in-view";

/**
 * TrackLane's versions as a segmented build bar: one segment per version,
 * solid when shipped, striped and moving while being built, empty when
 * planned. Segments fill in one after another when the bar is reached. What
 * each version involves is on /work/tracklane (see <RoadmapRail>).
 */
export function TracklaneBar() {
  const now = tracklaneRoadmap.find((v) => v.status === "building");
  const next = tracklaneRoadmap.find((v) => v.status === "next");

  return (
    <InView>
      <ol className="grid grid-cols-6 gap-1.5">
        {tracklaneRoadmap.map((v, i) => (
          <li key={v.v}>
            <div
              className={cn(
                "rise relative h-2.5 overflow-hidden rounded-[3px]",
                v.status === "shipped" && "bg-signal-cta",
                v.status === "building" && "segment-building bg-signal-cta/25",
                v.status === "next" && "bg-ink/[0.08]",
              )}
              style={{ ["--d" as string]: i }}
              aria-hidden
            />
            <p className="mt-2 font-mono text-[12px] text-ink md:text-[12.5px]">{v.v}</p>
          </li>
        ))}
      </ol>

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
      <p className="sr-only">
        Versions: {tracklaneRoadmap.map((v) => `${v.v} ${v.name} (${versionStatus(v)})`).join(", ")}
      </p>
    </InView>
  );
}

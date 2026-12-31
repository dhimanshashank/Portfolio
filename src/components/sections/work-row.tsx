import type { Project } from "@/lib/work-data";
import { Reveal } from "@/components/motion/reveal";
import { SwipeDepth } from "@/components/motion/swipe-depth";
import { SwipeTabs } from "./swipe-tabs";
import { WorkCard } from "./work-card";
import { cn } from "@/lib/utils";

/**
 * The project cards. From md up, a plain two-column grid. On phones they hold
 * still while the page scrolls and slide past sideways, with a switch of
 * project names under them (.work-pin in globals.css). Phones too short to
 * show a whole card, and reduced motion, get a row you swipe by hand.
 */
export function WorkRow({
  projects,
  head,
  headHeight = 0,
  className,
}: {
  projects: Project[];
  /** The section's heading. On tall phones it stays above the cards as they slide. */
  head?: React.ReactNode;
  /** Roughly how tall that heading is on a phone, gap included, in px. */
  headHeight?: number;
  className?: string;
}) {
  return (
    <div className={cn("work-pin", className)} style={{ ["--steps" as string]: projects.length - 1, ["--head-h" as string]: `${headHeight}px` }}>
      <div className="work-stage">
        {head && <div className="work-head pb-6 md:pb-10">{head}</div>}
        <div
          id="work-row"
          className="swipe-row md:m-0 md:grid md:grid-flow-row md:grid-cols-2 md:gap-5 md:overflow-visible md:p-0"
        >
          {projects.map((p, i) => (
            <Reveal key={p.id} delay={(i % 2) * 0.12} from="scale" className="h-full" laptopOnly>
              <WorkCard project={p} />
            </Reveal>
          ))}
        </div>
        <SwipeDepth target="work-row" />
        <SwipeTabs target="work-row" labels={projects.map((p) => p.short)} />
      </div>
    </div>
  );
}

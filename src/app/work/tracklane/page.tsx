import type { Metadata } from "next";
import Link from "next/link";
import { projectById } from "@/lib/work-data";
import { caseStudyGraph } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { CaseHeader, DocSection, NextCase } from "@/components/case/case-parts";
import { TracklaneBar } from "@/components/sections/tracklane-bar";

export const metadata: Metadata = {
  title: "Tracklane: building a work record in public",
  description:
    "Tracklane keeps the story of the work between a task and a commit, and lets coding agents read and write it. Built one tested, deployed version at a time.",
  alternates: { canonical: "/work/tracklane" },
};

export default function TracklaneCase() {
  const p = projectById("tracklane")!;
  return (
    <article>
      <JsonLd data={caseStudyGraph("tracklane")} />
      <CaseHeader project={p} kicker="Build plan · updated with each version" />

      <DocSection n="01" label="Why" title="Context disappears between tickets and commits.">
        <p>
          ClickUp tells you what was assigned and Git shows the final diff, but neither records what you actually tried,
          why you dropped an approach, which branch holds half-finished work, or what to pick up tomorrow.
        </p>
        <p>
          Tracklane keeps that working log alongside your tickets and branches. Coding agents can read and append to the
          same record over MCP, so switching between your editor and an agent doesn&apos;t start from a blank slate.
        </p>
      </DocSection>

      <DocSection n="02" label="The plan" title="Six milestones, shipped incrementally." wide>
        <p className="max-w-[44rem]">
          I&apos;m building it in six small releases so every piece gets deployed and benchmarked before moving to the
          next one.
        </p>
        <div className="mt-8 rounded-[22px] border border-line bg-card p-5 md:p-8">
          <TracklaneBar detail />
        </div>
      </DocSection>

      <DocSection n="03" label="Release bar" title="What counts as shipped.">
        <p>
          Each milestone stays open until its CI suite passes, the build is deployed somewhere anyone can hit, a real
          before/after number is captured, and a short note on trade-offs goes up on the{" "}
          <Link href="/writing">Writing</Link> page.
        </p>
      </DocSection>

      <NextCase
        href="/work/proctoring-system"
        title="Online exam proctoring"
        line="From failing at five students to 200+ on one server."
      />
    </article>
  );
}

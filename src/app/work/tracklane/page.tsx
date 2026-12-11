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

      <DocSection n="01" label="Why" title="The story of the work gets lost.">
        <p>
          Task tools know what was assigned. Git knows what changed. Nothing keeps what happened in between: what you
          tried, why you chose one way, which branch it lives on, and what is still left.
        </p>
        <p>
          Tracklane keeps that record. It pulls tasks from ClickUp, links them to branches and commits, and records
          each round of work. Coding agents can read and write the same record, so the next session, human or AI,
          picks up where the last one stopped.
        </p>
      </DocSection>

      <DocSection n="02" label="The plan" title="Six versions, each one shipped for real." wide>
        <p className="max-w-[44rem]">
          Every version is tested, deployed, and comes with one measured number and a short write-up. Nothing counts
          as done until it&apos;s live.
        </p>
        <div className="mt-8 rounded-[22px] border border-line bg-card p-5 md:p-8">
          <TracklaneBar detail />
        </div>
      </DocSection>

      <DocSection n="03" label="The rules" title="How each version ships.">
        <ul>
          <li>
            <strong>Tested.</strong> Every version runs its tests in CI before it can deploy.
          </li>
          <li>
            <strong>Live.</strong> Deployed where anyone can use it, not just on my laptop.
          </li>
          <li>
            <strong>Measured.</strong> One number per version, taken the same way before and after.
          </li>
          <li>
            <strong>Written up.</strong> A short note on what I chose, what I didn&apos;t, and what broke.
          </li>
        </ul>
        <p className="text-[15px] text-ink-3">
          Write-ups appear on the <Link href="/writing">Writing</Link> page as each version ships.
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

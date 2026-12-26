import type { Metadata } from "next";
import Link from "next/link";
import { projectById, R } from "@/lib/work-data";
import { caseStudyGraph } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { CaseHeader, DocSection, ForEngineers, NextCase } from "@/components/case/case-parts";
import { ZoomFigure } from "@/components/case/zoom-figure";
import { ProofNumber } from "@/components/receipt/receipt";
import { TracklaneBar } from "@/components/sections/tracklane-bar";

export const metadata: Metadata = {
  title: "TrackLane: a work record for developers",
  description:
    "When finished work comes back, TrackLane starts a new round with its own stages, branch and log, and keeps the earlier rounds readable. Live as an early version, open to everyone.",
  alternates: { canonical: "/work/tracklane" },
};

const WORKS_TODAY: { name: string; line: string }[] = [
  { name: "Workspaces and items", line: "Each workspace holds its own items, and each item is one piece of work." },
  { name: "Rounds", line: "Work that comes back gets a new round. The earlier ones stay readable." },
  { name: "Stages", line: "Every round has its own list of steps, so you can see what is left." },
  { name: "Log entries", line: "Four kinds: progress, decision, blocker and context." },
  { name: "Git references", line: "The branch and other Git details sit next to the work they belong to." },
  { name: "Command palette", line: "Get around the app from the keyboard." },
  { name: "Copy for Claude Code", line: "Copies a round as plain text, ready to paste into an AI tool." },
];

export default function TracklaneCase() {
  const p = projectById("tracklane")!;
  return (
    <article>
      <JsonLd data={caseStudyGraph("tracklane")} />
      <CaseHeader project={p} kicker="Updated with each version" actions />

      <DocSection n="01" label="Why" title="Finished work comes back. The story behind it doesn't." wide>
        <p className="max-w-[44rem]">
          A ticket tells you what was assigned and Git shows the final diff, but neither records what you actually
          tried, why you dropped an approach, which branch holds half-finished work, or what to pick up tomorrow.
        </p>
        <p className="max-w-[44rem]">
          TrackLane keeps that story. When a finished item comes back, you start a new round on it, with its own stages,
          branch and log. The earlier rounds stay as they were, so you can read what happened last time before you
          change anything.
        </p>
        <ZoomFigure
          src="/work/tracklane/landing.webp"
          alt="TrackLane's home page. A sample item, “Export reports as PDF”, has three closed rounds and a fourth one open for a bug fix, with its log below and its stages on the right."
          width={2000}
          height={1139}
          caption="One item, four rounds. The home page shows sample data you can click through."
        />
      </DocSection>

      <DocSection n="02" label="What works today" title="An early version, open to everyone." id="today" wide>
        <p className="max-w-[44rem]">
          You can open the live demo without an account, or sign up and keep your own record. This is what works now:
        </p>
        <dl className="grid border-t border-line md:grid-cols-2 md:gap-x-10">
          {WORKS_TODAY.map((f) => (
            <div key={f.name} className="border-b border-line py-4">
              <dt className="text-[16px] font-medium text-ink">{f.name}</dt>
              <dd className="mt-1 text-[15.5px] leading-relaxed text-ink-3">{f.line}</dd>
            </div>
          ))}
        </dl>
        <p className="max-w-[44rem]">
          <strong>Not built yet:</strong>{" "}
          ClickUp and GitLab sync, live updates, and agents reading and writing over
          MCP. They&apos;re planned for v0.3, v0.4 and v0.5.
        </p>
        <ZoomFigure
          src="/work/tracklane/item.webp"
          alt="An item in TrackLane called “Filters on the order search screen”, with round 1 closed and round 2 open, a key decision, the log, and the round's stages and Git branch on the right."
          width={2000}
          height={1250}
          caption="An item in the live demo. Anything marked v0.2, v0.3 or v0.5 in the sidebar is planned."
        />
      </DocSection>

      <DocSection n="03" label="The record" title="The database protects the record." id="record">
        <p>
          A work record is only useful if you can trust it, so the most important rules live in PostgreSQL itself. If the
          app has a bug, the database still says no.
        </p>
        <ul>
          <li>
            <strong>One open round per item.</strong>{" "}
            A second open round on the same item is refused, so there is never
            a question about which one is current.
          </li>
          <li>
            <strong>Workspaces stay apart.</strong>{" "}
            A record can&apos;t be linked to something in another workspace.
          </li>
          <li>
            <strong>Sign-in keeps little to steal.</strong>{" "}
            The database stores only a hash of each session token, never
            the token itself.
          </li>
        </ul>
        <p>
          <ProofNumber receipt={R.tracklaneTests} className="font-medium">766 automated tests</ProofNumber> cover the API and the web app.
        </p>
        <ForEngineers>
          <ul>
            <li>A partial unique index allows only one open round per item.</li>
            <li>Composite foreign keys keep workspaces apart.</li>
            <li>Lists use cursor pagination.</li>
            <li>
              Sessions live on the server and travel in an <code>httpOnly</code> cookie. Passwords are hashed with
              Argon2id.
            </li>
            <li>The API route tests run against a real PostgreSQL.</li>
            <li>The web app is on Vercel, the API runs in Docker on Render, and the database is on Neon.</li>
          </ul>
        </ForEngineers>
      </DocSection>

      <DocSection n="04" label="The plan" title="Six milestones, shipped incrementally." id="plan" wide>
        <p className="max-w-[44rem]">
          The early version is already live. The v0.1 release is planned for 10 January 2027, and everything after it is
          still a plan. I&apos;m building in small releases so each piece is deployed and measured before the next one
          starts.
        </p>
        <div className="mt-8 rounded-[22px] border border-line bg-card p-5 md:p-8">
          <TracklaneBar detail />
        </div>
      </DocSection>

      <DocSection n="05" label="Release bar" title="What counts as shipped.">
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

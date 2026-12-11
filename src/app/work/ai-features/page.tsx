import type { Metadata } from "next";
import { projectById } from "@/lib/work-data";
import { caseStudyGraph } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { CaseHeader, DocSection, ForEngineers, NextCase } from "@/components/case/case-parts";
import { ModelCallDemo } from "@/components/case/model-call-demo";
import { InView } from "@/components/sections/in-view";
import { Motif } from "@/components/sections/motifs";

export const metadata: Metadata = {
  title: "AI features in production",
  description:
    "Three AI features students and staff use every day: exam summaries for reviewers, a notes assistant that remembers context, and creating work by chatting.",
  alternates: { canonical: "/work/ai-features" },
};

const FEATURES = [
  {
    n: "01",
    title: "Exam summaries for reviewers",
    who: "For reviewers",
    plain:
      "After an exam, the reviewer gets a short written summary of the session, built from what happened: looking away, tab switches, when alerts fired. One page to read instead of an hour of video.",
    tech: "Prompted over structured session events from PostgreSQL rather than raw video, so the input is small, cheap and checkable.",
  },
  {
    n: "02",
    title: "A notes assistant that remembers",
    who: "For staff",
    plain:
      "Helps staff write and refine session notes. It keeps the conversation in mind, so a follow-up like “make that shorter” works without starting over.",
    tech: "Keeps multi-turn context across the conversation, on the same OpenRouter layer as the other features.",
  },
  {
    n: "03",
    title: "Create work by chatting",
    who: "For staff",
    plain:
      "Staff describe an assignment, a class session or a job post in plain words, and the assistant creates it in the platform.",
    tech: "Chat-based creation of assignments, sessions and jobs, built on the same OpenRouter layer.",
  },
];

export default function AiCase() {
  const p = projectById("ai")!;
  return (
    <article>
      <JsonLd data={caseStudyGraph("ai")} />
      <CaseHeader project={p} kicker="Case study · about 3 minutes" />

      <DocSection n="01" label="The features" title="Three features, all in daily use." wide>
        <InView className="mt-2 grid gap-4 md:grid-cols-3">
          {FEATURES.map((f, i) => (
            <div key={f.n} className="rise flex flex-col rounded-[20px] border border-line bg-card p-5" style={{ ["--d" as string]: i }}>
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[12px] text-accent">{f.n}</span>
                <span className="text-[13px] text-ink-4">{f.who}</span>
              </div>
              <h3 className="mt-3 font-display text-[24px] font-medium leading-tight tracking-[-0.02em]">{f.title}</h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{f.plain}</p>
              <p className="mt-auto border-t border-line pt-3 text-[13.5px] leading-relaxed text-ink-3">
                <span className="font-mono text-[11px] text-ink-4">HOW · </span>
                {f.tech}
              </p>
            </div>
          ))}
        </InView>
      </DocSection>

      <DocSection n="02" label="The approach" title="Treat the model like any unreliable service.">
        <p>
          A model is a network call to someone else&apos;s computer. It can be slow, busy, down, or simply wrong. So
          every call goes through one place that routes it, keeps it within rate limits, retries it, and keeps the cost
          within budget, instead of being scattered across the codebase.
        </p>
        <p>Pick a scenario to see what happens to one request:</p>
        <ModelCallDemo />
        <ForEngineers>
          <ul>
            <li>
              <strong>Routing:</strong> OpenRouter as a single layer for providers, with fallback models configured in one
              place.
            </li>
            <li>
              <strong>Limits and retries:</strong> rate-limit handling and retries live in that layer, not in each feature.
            </li>
            <li>
              <strong>Small inputs:</strong> exam summaries are written from structured session events rather than video,
              which keeps prompts short, cheap and easier to check.
            </li>
          </ul>
        </ForEngineers>
      </DocSection>

      <DocSection n="03" label="Also AI, at the edge" title="The checking that runs in the browser.">
        <div className="draw text-ink-2" data-inview>
          <Motif id="ai" className="mb-4 h-24 w-auto" />
        </div>
        <p>
          The proctoring system&apos;s eye and tab checks are machine-learning models too. They run inside each
          student&apos;s browser, and several signals have to agree before anything is raised, so one glance away
          doesn&apos;t flag a student. Moving those models off the server is what let one server handle 200+ students.
        </p>
      </DocSection>

      <NextCase
        href="/work/messaging-system"
        title="Chat for a learning platform"
        line="Four kinds of conversation on one system. Replies 70% faster."
      />
    </article>
  );
}

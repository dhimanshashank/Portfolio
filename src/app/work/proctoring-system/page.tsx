import type { Metadata } from "next";
import Link from "next/link";
import { projectById, R } from "@/lib/work-data";
import { person } from "@/lib/person";
import { caseCode } from "@/lib/proctoring-case-study";
import { caseStudyGraph } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { ProofNumber } from "@/components/receipt/receipt";
import { FailureStepper } from "@/components/sections/failure-stepper";
import { ArrowLink } from "@/components/sections/bits";
import { CaseHeader, DocSection, BeforeAfter, ForEngineers, CodeBlock, NextCase } from "@/components/case/case-parts";
import { RunAnExam } from "@/components/case/run-an-exam";
import { ZoomFigure } from "@/components/case/zoom-figure";

export const metadata: Metadata = {
  title: "Online exam proctoring: from 5 students to 200+",
  description:
    "How an online exam proctoring system fell over at five students, and the redesign that handles 200+ on one server with alerts in 110ms.",
  alternates: { canonical: "/work/proctoring-system" },
};

export default function ProctoringCase() {
  const p = projectById("proctoring")!;
  return (
    <article>
      <JsonLd data={caseStudyGraph("proctoring")} />
      <CaseHeader project={p} kicker="Case study · about 6 minutes" />

      <DocSection n="01" label="The problem" title="Watch every student's webcam during a live exam.">
        <p>
          Masters&apos; Union runs exams online. During an exam, each student&apos;s webcam has to be watched for the
          usual signs: looking away for too long, a second face, switching to another tab. Reviewers need the
          alerts while the exam is still running, and the evidence afterwards.
        </p>
        <p>
          Paying an outside service for every exam session was expensive, so we built our own. That decision ended
          up saving about{" "}
          <ProofNumber receipt={R.saved}>₹1 lakh for every 100 exam sessions</ProofNumber>.
        </p>
      </DocSection>

      <DocSection n="02" label="What broke" title="The first design fell over at five students." wide>
        <p className="max-w-[44rem]">
          The first version looked clean on a whiteboard, passed its tests, and demoed well. Then a real exam started.
        </p>
        <div className="mt-6">
          <FailureStepper showLink={false} />
        </div>
      </DocSection>

      <DocSection n="03" label="The decision" title="Stop making the server look at video.">
        <p>
          A bigger server would only have moved the wall from five students to maybe fifteen. The real problem was that
          the server did work that grew with every student: it opened and checked every frame of every camera.
        </p>
        <p>
          So the checking moved into each student&apos;s browser, which already has the raw webcam feed and plenty of
          spare CPU. The server now forwards encoded video without opening it and processes small alert payloads instead.
          Buying a bigger box would only have delayed the wall; moving inference off the server removed it.
        </p>
        <RunAnExam />
        <ForEngineers>
          <ul>
            <li>
              <strong>Video routing:</strong> a Mediasoup SFU forwards encoded RTP without decoding it, so cost per stream
              stays roughly flat as students join.
            </li>
            <li>
              <strong>Checking in the browser:</strong> MediaPipe Tasks (WASM) runs in a worker thread on the student&apos;s
              machine; suspicion scoring stays within a 2–3 second budget for live alerts. The Python inference
              services were removed.
            </li>
            <li>
              <strong>Server as referee:</strong> it validates evidence frames, removes duplicate events, and pushes scores to
              reviewer dashboards over Socket.IO. Logs go to DynamoDB, evidence to S3.
            </li>
            <li>
              <strong>Lookups:</strong> PostgreSQL indexes matched to how reviewers search session events cut lookup time
              by about half.
            </li>
          </ul>
          <CodeBlock filename={caseCode[0].filename} code={caseCode[0].code} note={caseCode[0].context} />
        </ForEngineers>
      </DocSection>

      <DocSection n="04" label="The dashboard" title="200 students, and only one tile redraws.">
        <p>
          The reviewer&apos;s screen shows a tile per student, with scores updating many times a second. In the first
          version every update redrew all 200 tiles, and the page could not keep up.
        </p>
        <p>
          Now each tile listens only to its own student. When one score changes, one tile redraws. Alerts reach the
          reviewer in <ProofNumber receipt={R.alertDelay}>110ms</ProofNumber> instead of 820ms.
        </p>
        <ForEngineers>
          <p>
            Scores live in an external store outside React state, read through <code>useSyncExternalStore</code> with a
            per-student subscription. Writes never trigger a render of the grid.
          </p>
          <CodeBlock filename={caseCode[1].filename} code={caseCode[1].code} note={caseCode[1].context} />
        </ForEngineers>
      </DocSection>

      <DocSection n="05" label="Results" title="What changed, measured." id="results" wide>
        <BeforeAfter
          rows={[
            { label: "Students in one live exam", before: "5", after: "200+", receipt: R.students },
            { label: "Flag to reviewer's screen", before: "820ms", after: "110ms", receipt: R.alertDelay },
            { label: "Tiles redrawn per score update", before: "200", after: "1" },
            { label: "Exam sessions handled", before: "baseline", after: "+35%", receipt: R.throughput },
            { label: "Exam event lookups", before: "baseline", after: "−50%", receipt: R.queryLatency },
          ]}
        />
        <p className="mt-4 max-w-[44rem] text-[15px] text-ink-3">
          After every exam, an AI-written summary of the session goes to the reviewer, so they read one page instead
          of replaying an hour of video. <Link href="/work/ai-features" className="font-medium text-accent underline underline-offset-4">How the AI features work →</Link>
        </p>
      </DocSection>

      <DocSection n="06" label="Architecture" title="The whole system on one page." wide>
        {p.diagram && (
          <ZoomFigure
            src={p.diagram.src}
            alt={p.diagram.alt}
            width={p.diagram.width}
            height={p.diagram.height}
            caption="Proctoring system in production"
          />
        )}
      </DocSection>

      <DocSection n="07" label="What I learned" title="Three things I check early now.">
        <ul className="divide-y divide-line border-y border-line">
          {[
            [
              "Shared machines hide problems until real load arrives.",
              "Running video checking and video routing on the same box passed every dev test and only fell over during a real exam.",
            ],
            [
              "Moving work to the browser changes your trust boundary.",
              "Once detection runs on the student's machine, evidence capture, validation, and deduplication all have to be designed assuming the client can misbehave.",
            ],
            [
              "High-frequency streams don't belong in top-level React state.",
              "When dozens of socket updates land every second, each tile needs its own isolated subscription or the whole screen grinds to a halt.",
            ],
          ].map(([t, b]) => (
            <li key={t} className="py-4 first:pt-2 last:pb-2">
              <p className="font-medium text-ink">{t}</p>
              <p className="mt-1">{b}</p>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-x-6">
          <ArrowLink href={person.blog.proctoringSystem}>Read the full 24-minute write-up</ArrowLink>
          {p.live && <ArrowLink href={p.live}>Try the live demo</ArrowLink>}
        </div>
      </DocSection>

      <NextCase
        href="/work/ai-features"
        title="AI features"
        line="Exam summaries, a notes assistant that remembers context, and creating work by chatting."
      />
    </article>
  );
}

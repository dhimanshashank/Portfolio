import type { Metadata } from "next";
import Link from "next/link";
import { ResumeViewer } from "@/components/resume/resume-viewer";
import { person } from "@/lib/person";

export const metadata: Metadata = {
  title: "Resume",
  description: "Shashank Dhiman's resume: backend and AI engineering at Masters' Union. Read it here or download the PDF.",
  alternates: { canonical: "/resume" },
};

export default function ResumePage() {
  return (
    <section className="container-site pb-24 pt-8 md:pt-12">
      <div className="mx-auto mb-6 flex max-w-[860px] flex-wrap items-end justify-between gap-4 md:mb-8">
        <div>
          <p className="kicker">Resume</p>
          <h1 className="display-lg mt-3">One page, all of it.</h1>
        </div>
        <p className="max-w-[34ch] text-[15px] leading-relaxed text-ink-3">
          The longer stories are in the{" "}
          <Link href="/work" className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            case studies
          </Link>
          .
        </p>
      </div>
      <ResumeViewer src={person.resumePdf} title="Shashank_Dhiman_Resume.pdf" />
    </section>
  );
}

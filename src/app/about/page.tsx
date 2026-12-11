import type { Metadata } from "next";
import { MeArt } from "@/components/sections/me-art";
import Image from "next/image";
import { person } from "@/lib/person";
import { educationLine } from "@/lib/experience-data";
import { SKILL_GROUPS } from "@/lib/skills";
import { assetUrl } from "@/lib/assets";
import { CareerLine } from "@/components/sections/career-line";
import { AwardCard } from "@/components/sections/award-card";
import { Closing } from "@/components/sections/closing";
import { InView } from "@/components/sections/in-view";

export const metadata: Metadata = {
  title: "About",
  description:
    "Shashank Dhiman: backend and AI engineer at Masters' Union, promoted in 21 months. What I work on, how I work, and what I'm looking for next.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  ["Measure before and after.", "If I can't show the number moved, I don't claim it did. Every figure on this site has a receipt."],
  ["Assume the other side will fail.", "Networks drop, providers go down, browsers crash mid-upload. I design for that first."],
  ["Fix where the work happens.", "The biggest wins I've had came from moving work to a better place, not from making it faster where it was."],
  ["Write it down.", "A short note on what I chose and why saves the next person, often me, a day."],
];

export default function AboutPage() {
  return (
    <>
      <section className="container-site pt-10 md:pt-16">
        <div className="grid gap-10 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_340px] lg:gap-16">
          <div>
            <p className="kicker">
              About
            </p>
            <h1 className="display-xl mt-3 max-w-[14ch]">I like the part after the demo works.</h1>
            <div className="prose-doc mt-8 max-w-[40rem]">
              <p>
                I&apos;m Shashank, a backend engineer at Masters&apos; Union in India. I joined in January 2025 to work on
                the learning platform, and was promoted to Executive Software Developer in October 2026.
              </p>
              <p>
                The first time a server I built hit 100% with five people on it, I learned that a design can be wrong,
                not just slow. The rebuild that followed took that system to 200+ students, and it changed how I work:
                find where the work really happens, move it somewhere better, and measure the result.
              </p>
              <p>
                Since then: a chat system for the whole platform, an analytics pipeline, and three AI features people
                use every day. What interests me most now is AI as plumbing, not the chat window: the queues, limits and
                failures behind a feature that has to work every time.
              </p>
              <p>
                <strong>I&apos;m looking for a backend or AI engineering role at a product company.</strong> If that&apos;s
                you, I&apos;d like to hear what you&apos;re building.
              </p>
            </div>
          </div>

          <aside className="md:pt-12">
            <div className="relative overflow-hidden rounded-[24px] border border-line bg-paper-soft px-6 pt-6">
              <MeArt
                pose="servers"
                motion="rise"
                priority
                alt="Pencil sketch of Shashank sitting on a stack of servers with a laptop"
                sizes="(max-width: 768px) 80vw, 300px"
                className="mx-auto max-w-[300px]"
              />
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 text-[15px]">
              <div>
                <dt className="text-[13px] text-ink-4">Based in</dt>
                <dd className="mt-0.5">{person.location}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-4">Now</dt>
                <dd className="mt-0.5">{person.title}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-4">Studied</dt>
                <dd className="mt-0.5">B.Tech CSE, {educationLine.note}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-4">Practice</dt>
                <dd className="mt-0.5">
                  <a href={person.leetcode.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                    240+ LeetCode problems
                  </a>
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <section className="container-site mt-24 md:mt-28">
        <h2 className="display-lg">Career</h2>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
          <CareerLine />
          <AwardCard />
        </div>
      </section>

      <section className="container-site mt-24 md:mt-28">
        <div className="grid items-end gap-6 md:grid-cols-[1fr_1.1fr] md:gap-10">
          <h2 className="display-lg">How I work</h2>
          <div className="relative aspect-[16/9] overflow-hidden rounded-[22px] border border-line bg-paper-soft">
            <Image
              src="/art/about-desk.webp"
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 600px"
              className="object-cover mix-blend-multiply"
            />
          </div>
        </div>
        <InView as="ol" className="mt-8 grid gap-px overflow-hidden rounded-[22px] border border-line bg-line md:grid-cols-2">
          {PRINCIPLES.map(([t, b], i) => (
            <li key={t} className="rise bg-card p-6 md:p-8" style={{ ["--d" as string]: i }}>
              <span className="font-mono text-[12px] text-accent">0{i + 1}</span>
              <p className="mt-2 font-display text-[24px] font-medium leading-tight tracking-[-0.02em]">{t}</p>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{b}</p>
            </li>
          ))}
        </InView>
      </section>

      <section className="container-site mt-24 md:mt-28">
        <h2 className="display-lg">Tools I use</h2>
        <dl className="mt-8 grid gap-x-10 gap-y-6 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-3">
          {SKILL_GROUPS.map((g) => (
            <div key={g.label}>
              <dt className="text-[14px] font-medium">{g.label}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-ink-3">{g.items.join(" · ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Closing />
    </>
  );
}

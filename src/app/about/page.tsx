import type { Metadata } from "next";
import { MeArt } from "@/components/sections/me-art";
import Image from "next/image";
import { person } from "@/lib/person";
import { educationLine } from "@/lib/experience-data";
import { SKILL_GROUPS } from "@/lib/skills";
import { ToolGrid } from "@/components/sections/tool-grid";
import { CareerLine } from "@/components/sections/career-line";
import { AwardCard } from "@/components/sections/award-card";
import { Closing } from "@/components/sections/closing";
import { InView } from "@/components/sections/in-view";
import { artUrl } from "@/lib/assets";

export const metadata: Metadata = {
  title: "About",
  description:
    "Shashank Dhiman: backend and AI engineer at Masters' Union, promoted in 21 months. What I work on, how I work, and what I care about.",
  alternates: { canonical: "/about" },
};

const HABITS = [
  [
    "Don't trust a browser's final request.",
    "Tabs reload and laptops sleep mid-session. Save durable chunks as work happens instead of waiting for a submit button.",
  ],
  [
    "Check where the CPU burns before tuning code.",
    "Micro-optimizing on the wrong tier buys you 20%. Moving video checks from our Python service into the browser took one server from 5 students to 200+.",
  ],
  [
    "Keep hot presence reads off PostgreSQL.",
    "Online dots and unread counters hit the database every few seconds. Moving them to a Redis sorted set and batching lookups cut reply times by 70%.",
  ],
  [
    "Keep the before/after trace.",
    "Whenever a fix changes latency or spend, I keep the query plan or log line around so the next person can verify why it exists.",
  ],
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
                The first time a server I built hit 100% CPU with five people on it, optimizing loops wasn&apos;t going
                to save it. Moving frame analysis into each student&apos;s browser took that same box past 200 students,
                and shaped how I debug systems since: look at where the work runs before tuning how fast it runs.
              </p>
              <p>
                Since then I&apos;ve built the platform&apos;s chat backend, an event pipeline into ClickHouse, and
                three AI features students and staff rely on daily. The part I enjoy most is the engineering behind the
                prompt box: queues, fallback routing, schema validation, and keeping latency predictable under load.
              </p>
              <p>
                <strong>If you&apos;re hiring for backend or production AI roles, or scoping a tricky system,</strong>{" "}
                I&apos;d be glad to chat.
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

      <section className="container-site mt-20 md:mt-28">
        <div className="grid items-end gap-6 md:grid-cols-[1fr_1.1fr] md:gap-10">
          <h2 className="display-lg">Habits from production</h2>
          <div className="relative aspect-[16/9] overflow-hidden rounded-[22px] border border-line bg-paper-soft">
            <Image
              src={artUrl("/art/about-desk.webp")}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 600px"
              quality={90}
              className="object-cover mix-blend-multiply"
            />
          </div>
        </div>
        <InView as="ul" className="mt-8 grid gap-px overflow-hidden rounded-[22px] border border-line bg-line md:grid-cols-2">
          {HABITS.map(([t, b], i) => (
            <li key={t} className="rise bg-card p-6 md:p-8" style={{ ["--d" as string]: i }}>
              <p className="font-display text-[22px] font-medium leading-tight tracking-[-0.02em] md:text-[24px]">{t}</p>
              <p className="mt-2.5 text-[15.5px] leading-relaxed text-ink-2">{b}</p>
            </li>
          ))}
        </InView>
      </section>

      <section className="container-site mt-24 md:mt-28">
        <h2 className="display-lg">Tools I use</h2>
        <ToolGrid groups={SKILL_GROUPS} />
      </section>

      <Closing />
    </>
  );
}

import type { Metadata } from "next";
import { MeArt } from "@/components/sections/me-art";
import Image from "next/image";
import { person } from "@/lib/person";
import { projects, projectById, R } from "@/lib/work-data";
import { STRENGTHS } from "@/lib/skills";
import { WORLD_LINK } from "@/lib/world";
import { artUrl } from "@/lib/assets";
import { ProofTile } from "@/components/receipt/receipt";
import { SectionHead, Button, ArrowLink, StatusTag } from "@/components/sections/bits";
import { WorkCard } from "@/components/sections/work-card";
import { FailureStepper } from "@/components/sections/failure-stepper";
import { CareerLine } from "@/components/sections/career-line";
import { AwardCard } from "@/components/sections/award-card";
import { TracklaneBar } from "@/components/sections/tracklane-bar";
import { Closing } from "@/components/sections/closing";
import { TiltCard } from "@/components/sections/tilt-card";
import { HeroPortrait } from "@/components/sections/hero-portrait";
import { Magnetic } from "@/components/sections/magnetic";
import { SwipeHint } from "@/components/sections/swipe-hint";
import { StrengthBento } from "@/components/sections/strength-bento";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ScrollInk } from "@/components/motion/scroll-ink";
import { ScrollTicker } from "@/components/motion/scroll-ticker";
import { SwipeDepth } from "@/components/motion/swipe-depth";
import { RollText, SwapArrow } from "@/components/motion/roll-text";
import { CubeIcon } from "@/components/site/nav-data";
import { Fragment } from "react";
import { JsonLd } from "@/components/seo/json-ld";
import { profilePageGraph } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Hero headline words, each rising out of its own line (see .hero-words). */
function Words({ text, from }: { text: string; from: number }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w">
            <span style={{ ["--i" as string]: from + i }}>{w}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

export default function Home() {
  return (
    <>
      <JsonLd data={profilePageGraph()} />
      {/* ─── Hero ─────────────────────────────────────────────────────── */}
      <section className="container-site pt-8 md:pt-16">
        <div className="grid items-start gap-10 md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_360px] lg:gap-16">
          <div>
            <div className="flex items-center gap-3">
              <Image
                src={artUrl("/hero/head.webp")}
                alt=""
                width={112}
                height={112}
                priority
                quality={90}
                className="h-14 w-14 rounded-full border border-line bg-paper-soft object-cover md:hidden"
              />
              <p className="text-[15px] leading-snug text-ink-3">
                <span className="text-ink">Hi, I&apos;m Shashank.</span>
                <br className="md:hidden" />
                <span className="md:ml-1.5">{person.role}.</span>
              </p>
            </div>

            <h1 className="display-xl hero-words mt-6 max-w-[19ch] md:mt-8 md:text-[clamp(40px,4.7vw,68px)]">
              <Words text="I build backends that don't break when" from={0} />{" "}
              <span className="scribble w-free" style={{ ["--i" as string]: 7 }}>
                hundreds
                <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden>
                  <path d="M3 13 C 40 7, 90 6, 197 9" fill="none" stroke="var(--signal)" strokeWidth="5" strokeLinecap="round" pathLength={1} />
                  <path d="M14 18 C 70 13, 130 13, 186 15" fill="none" stroke="var(--signal)" strokeWidth="3" strokeLinecap="round" pathLength={1} opacity="0.7" />
                </svg>
              </span>{" "}
              <Words text="of people show up." from={8} />
            </h1>
            <p className="hero-after mt-5 max-w-[50ch] text-[18px] leading-relaxed text-ink-2 md:text-[20px]">
              At Masters&apos; Union I took the exam system from 5 students to 200+ on one server, made chat
              replies 70% faster and shipped three AI features. Promoted in 21 months.
            </p>

            <div className="hero-after mt-8 flex flex-col gap-3 sm:flex-row sm:items-center" style={{ ["--i" as string]: 1 }}>
              <Magnetic className="flex sm:inline-flex">
                <Button href="/work" className="w-full sm:w-auto">
                  <RollText text="See the work" /> <SwapArrow dir="right" />
                </Button>
              </Magnetic>
              <Magnetic className="flex sm:inline-flex" strength={0.2}>
                <Button href={person.resumeUrl} variant="secondary" className="w-full sm:w-auto">
                  <RollText text="Resume" /> <SwapArrow dir="right" />
                </Button>
              </Magnetic>
              <a
                href={WORLD_LINK}
                data-cursor="Walk in"
                className="roll-host group inline-flex min-h-11 items-center justify-center gap-2 px-2 text-[15px] text-ink-3 transition-colors hover:text-ink sm:justify-start"
              >
                <CubeIcon className="cube-spin h-[18px] w-[18px]" />
                <span className="underline decoration-line-strong underline-offset-[6px] group-hover:decoration-ink">or walk the 3D version</span>
              </a>
            </div>
          </div>

          <figure className="hero-after relative hidden md:block" style={{ ["--i" as string]: 0.5 }}>
            <Parallax distance={70}>
            <TiltCard className="rounded-[26px]">
            <HeroPortrait />
            </TiltCard>
            </Parallax>
            <figcaption className="mt-3 flex items-center justify-between text-[13px] text-ink-4">
              <span>{person.location}</span>
              <span className="inline-flex items-center gap-1.5">
                Replies within a day
              </span>
            </figcaption>
          </figure>
        </div>

        {/* Proof row */}
        <div className="hero-after mt-10 border-t border-line pt-5 md:mt-16 md:pt-6" style={{ ["--i" as string]: 2 }}>
          <p className="mb-5 flex items-center gap-2 text-[14px] text-ink-3">
            <span aria-hidden className="inline-block h-[2px] w-5 bg-signal-cta" />
            Every underlined number opens its proof.
          </p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
            <ProofTile receipt={R.students} />
            <ProofTile receipt={R.chatLatency} />
            <ProofTile receipt={R.aiFeatures} />
            <ProofTile receipt={R.promotion} />
          </div>
        </div>
      </section>

      {/* ─── Scroll-linked drafting ticker ────────────────────────────── */}
      <ScrollTicker className="mt-12 md:mt-20" />

      {/* ─── Work ─────────────────────────────────────────────────────── */}
      <section className="container-site relative mt-14 md:mt-24" aria-labelledby="work-h">
        {/* Laptop: me, pointing at the heading (drawing flipped to face it). */}
        <Reveal from="right" delay={0.15} className="pointer-events-none absolute -top-14 right-[150px] hidden w-[150px] lg:block xl:right-[190px] xl:w-[165px]">
          <Parallax through distance={36} turn={1.5}>
            <MeArt pose="point" mirror sizes="165px" />
          </Parallax>
        </Reveal>
        <SectionHead
          kicker="Selected work"
          title={<span id="work-h">Three systems in daily use, and one I&apos;m building.</span>}
          lede="Open any card for the full story."
          ledeOnPhone={false}
          link={{ href: "/work", label: "All work" }}
        />
        <div className="swipe-row mt-6 md:mt-10 md:grid md:grid-flow-row md:grid-cols-2 md:gap-5 md:overflow-visible md:p-0 md:m-0" id="work-row">
          {projects.map((p, i) => (
            <Reveal key={p.id} delay={(i % 2) * 0.12} from="scale" className="h-full" laptopOnly>
              <WorkCard project={p} index={i} />
            </Reveal>
          ))}
        </div>
        <SwipeDepth target="work-row" />
        <SwipeHint target="work-row" count={projects.length} />

        {/* Phones: the strengths fold in here as one short list instead of a
            section of their own. Laptops get the full section below. */}
        <div className="mt-8 rounded-[20px] border border-line bg-card px-5 py-4 md:hidden">
          <p className="kicker">What I&apos;m good at</p>
          <ul className="mt-3 divide-y divide-line">
            {STRENGTHS.map((s) => (
              <li key={s.title} className="py-2.5 text-[15.5px] font-medium leading-snug">
                {s.title}
                <span className="mt-0.5 block font-mono text-[12px] font-normal text-ink-4">
                  {s.tools.slice(0, 3).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── Strengths (laptop; folded into Work on phones) ───────────── */}
      <section className="container-site mt-32 hidden md:block">
        <SectionHead kicker="What I'm good at" title="What I can take off your team's plate." />
        <StrengthBento />
      </section>

      {/* ─── Scroll-scrubbed engineering note ─────────────────────────── */}
      <section className="container-site mt-16 border-y border-line/80 py-10 md:mt-28 md:py-16">
        <p className="kicker">Field note</p>
        <ScrollInk
          text="Most backend bottlenecks clear up once you move the heavy work to the *right* layer."
          className="mt-4 max-w-[24ch] text-[clamp(28px,4.2vw,52px)] font-bold"
        />
      </section>

      {/* ─── What broke ───────────────────────────────────────────────── */}
      <section className="container-site relative mt-14 md:mt-24">
        <Reveal from="up" delay={0.1} className="pointer-events-none absolute -top-12 right-8 hidden w-[160px] lg:block xl:right-16">
          <Parallax through distance={36} turn={-1.5}>
            <MeArt pose="oops" motion="shrug" sizes="160px" />
          </Parallax>
        </Reveal>
        <SectionHead
          kicker="What broke"
          title="The day it fell over at five students."
          lede="Most of what I know about systems came from things that failed first. Here is the clearest one, in three steps."
          ledeOnPhone={false}
        />
        <div className="mt-6 md:mt-10">
          <FailureStepper />
        </div>
      </section>

      {/* ─── Career + award ───────────────────────────────────────────── */}
      <section className="container-site mt-14 md:mt-32">
        <SectionHead
          kicker="Career"
          title="Two years, one promotion, one award."
          link={{ href: "/about", label: "More about me" }}
        />
        <div className="mt-6 grid gap-8 md:mt-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
          <CareerLine compact />
          <AwardCard />
        </div>
      </section>

      {/* ─── Now building ─────────────────────────────────────────────── */}
      <section className="container-site mt-14 md:mt-32">
        <div className="group rounded-[26px] border border-line bg-card p-5 md:p-10">
          <div className="grid gap-6 md:grid-cols-[1.25fr_0.95fr] md:items-center md:gap-10">
            <div className="max-w-[44rem]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="kicker">
                  Now building
                </p>
                <StatusTag status={projectById("tracklane")!.status} />
              </div>
              <h2 className="display-md mt-3">
                TrackLane: a work record for when finished work comes back.
              </h2>
              <p className="mt-3 hidden text-[16px] leading-relaxed text-ink-2 md:block">
                Each return starts a new round with its own stages, branch and log, and the earlier rounds stay
                readable. It&apos;s my own product, built in public. Open the live demo without an account, or sign up.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-7 gap-y-1">
                <ArrowLink href={projectById("tracklane")!.live!}>Open TrackLane</ArrowLink>
                <ArrowLink href="/work/tracklane">The build plan</ArrowLink>
              </div>
            </div>
            <div className="relative aspect-[16/9] overflow-hidden rounded-[18px] border border-line bg-paper-soft">
              <Image
                src="/art/tracklane-workbench.webp"
                alt="Pencil sketch of an open developer logbook with a branching milestone track, drafting compass, ruler, and a burnt-orange flag pin"
                fill
                sizes="(max-width: 768px) 100vw, 440px"
                quality={90}
                className="object-cover mix-blend-multiply transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
              />
            </div>
          </div>
          <div className="mt-6 md:mt-10">
            <TracklaneBar compact />
          </div>
        </div>
      </section>

      <Closing />
    </>
  );
}

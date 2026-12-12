import { person } from "@/lib/person";
import { WORLD_LINK } from "@/lib/world";
import { MeArt } from "@/components/sections/me-art";
import { InView } from "@/components/sections/in-view";
import { CubeIcon } from "@/components/site/nav-data";
import { Button } from "./bits";
import { CopyEmail } from "./copy-email";
import { Magnetic } from "./magnetic";
import { Spotlight } from "@/components/motion/spotlight";
import { RollText, SwapArrow } from "@/components/motion/roll-text";

/** End of most pages: a direct ask, plus the one 3D invitation. */
export function Closing({
  title = "Let's talk about your backend.",
  line = "Building something with a tricky backend, or an AI feature that has to hold up? Tell me about it. I like comparing notes.",
}: {
  title?: string;
  line?: string;
}) {
  return (
    <section className="container-site mt-14 md:mt-32">
      <div className="grid gap-4 md:grid-cols-[1.6fr_1fr]">
        <Spotlight className="rounded-[26px] bg-ink p-6 text-paper md:p-12" color="rgb(206 74 13 / 0.32)" size={520}>
          <h2 className="display-lg max-w-[16ch]">{title}</h2>
          <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-paper/75">{line}</p>
          <div className="mt-6 flex flex-col gap-3 md:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
            <Magnetic className="flex sm:inline-flex">
              <Button href="/contact" className="w-full sm:w-auto">
                <RollText text="Write to me" /> <SwapArrow dir="right" />
              </Button>
            </Magnetic>
            <CopyEmail email={person.email} />
          </div>
        </Spotlight>
        <Spotlight className="rounded-[26px]" size={360}>
        <a
          href={WORLD_LINK}
          data-cursor="Walk in"
          className="press roll-host group relative flex h-full flex-row items-center gap-4 overflow-hidden rounded-[26px] border border-line bg-card/70 p-5 transition-colors hover:border-ink md:flex-col md:items-start md:justify-between md:gap-8 md:p-8"
        >
          <InView className="walk-in pointer-events-none absolute -bottom-3 right-5 hidden w-[74px] md:block lg:w-[88px]">
            <MeArt pose="walk" motion="stroll" sizes="88px" />
          </InView>
          <span className="world-orbit relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-paper-soft md:h-16 md:w-16">
            <CubeIcon className="cube-spin h-7 w-7 text-ink-2 md:h-9 md:w-9" />
          </span>
          <div className="relative md:pr-[84px] lg:pr-[96px]">
            <p className="font-display text-[20px] font-medium leading-tight tracking-[-0.02em] md:text-[26px]">
              Prefer to explore?
            </p>
            <p className="mt-2 hidden text-[15px] leading-relaxed text-ink-3 md:block">
              The same work as a small 3D town you can walk around. Best on a laptop or Wi-Fi.
            </p>
            <span className="mt-1 inline-flex items-center gap-2 text-[15px] font-medium md:mt-5">
              <RollText text="Walk the 3D version" /> <SwapArrow dir="right" />
            </span>
          </div>
        </a>
        </Spotlight>
      </div>
    </section>
  );
}

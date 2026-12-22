import Image from "next/image";
import { person } from "@/lib/person";
import { WORLD_LINK } from "@/lib/world";
import { CubeIcon } from "@/components/site/nav-data";
import { Button } from "./bits";
import { CopyEmail } from "./copy-email";
import { Magnetic } from "./magnetic";
import { Spotlight } from "@/components/motion/spotlight";
import { RollText, SwapArrow } from "@/components/motion/roll-text";

/** End of most pages: direct contact card + painted 3D archipelago preview card. */
export function Closing({
  title = "Let's talk about your backend.",
  line = "Building something with a tricky backend, or an AI feature that has to hold up? Tell me about it. I like comparing notes.",
}: {
  title?: string;
  line?: string;
}) {
  return (
    <section className="container-site mt-16 md:mt-28">
      <div className="grid gap-4 md:grid-cols-[1.35fr_1fr]">
        {/* Contact card */}
        <Spotlight
          className="flex flex-col justify-between rounded-[24px] bg-ink p-6 text-paper sm:p-8 md:rounded-[28px] md:p-11"
          color="rgb(245 241 232 / 0.08)"
          size={480}
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-paper/45">
              Start a conversation
            </p>
            <h2 className="display-lg mt-3 max-w-[15ch]">{title}</h2>
            <p className="mt-4 max-w-[44ch] text-[16px] leading-relaxed text-paper/75 md:text-[17px]">
              {line}
            </p>
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center md:mt-9">
            <Magnetic className="flex sm:inline-flex">
              <Button href="/contact" className="w-full sm:w-auto">
                <RollText text="Write to me" /> <SwapArrow dir="right" />
              </Button>
            </Magnetic>
            <CopyEmail email={person.email} />
          </div>
        </Spotlight>

        {/* 3D Archipelago preview card — shows the real painted diorama */}
        <a
          href={WORLD_LINK}
          data-cursor="Walk in"
          className="press roll-host group relative flex flex-col overflow-hidden rounded-[24px] border border-line bg-card transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-ink/60 hover:shadow-[0_24px_48px_-32px_rgba(18,17,16,0.35)] md:rounded-[28px]"
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-line bg-paper-soft md:aspect-[16/10]">
            <Image
              src="/world/cover.webp"
              alt="Painted miniature diorama of Shashank's two-island 3D portfolio"
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              quality={85}
              className="object-cover object-[72%_55%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
            />
            <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-ink/12 bg-paper/92 px-3 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink shadow-[0_6px_16px_-8px_rgba(18,17,16,0.35)] backdrop-blur-sm">
              <CubeIcon className="h-4 w-4 text-ink" />
              Interactive 3D
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between p-5 sm:p-6 md:p-7">
            <div>
              <p className="font-display text-[22px] font-medium leading-tight tracking-[-0.02em] text-ink md:text-[25px]">
                Walk the 3D islands
              </p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2 md:text-[15px]">
                Two islands, nine stops, from college in Ludhiana to the exam room, post office and AI desk at Masters’ Union.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-2 text-[14.5px] font-medium text-ink">
              <RollText text="Enter 3D world" /> <SwapArrow dir="right" />
            </span>
          </div>
        </a>
      </div>
    </section>
  );
}

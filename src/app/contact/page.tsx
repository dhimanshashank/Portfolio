import type { Metadata } from "next";
import { MeArt } from "@/components/sections/me-art";
import { person } from "@/lib/person";
import { ContactForm } from "@/components/contact/contact-form";
import { CopyEmail } from "@/components/sections/copy-email";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to Shashank Dhiman about backend systems and AI features.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <section className="container-site pt-10 md:pt-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div>
          <p className="kicker">
            Say hello
          </p>
          <div className="flex items-end justify-between gap-4">
            <h1 className="display-xl mt-3 max-w-[12ch]">Let&apos;s talk.</h1>
            <MeArt pose="wave" motion="wave" priority sizes="(max-width: 768px) 112px, 170px" className="-mb-3 w-[112px] shrink-0 md:w-[150px] lg:w-[170px]" />
          </div>
          <p className="mt-5 max-w-[44ch] text-[18px] leading-relaxed text-ink-2">
            Hiring for a backend or AI engineering team, scoping a freelance/advisory build, or want to compare notes on a
            tricky system? Write to me and I&apos;ll reply within a day.
          </p>

          <div className="mt-8 grid gap-3">
            <CopyEmail email={person.email} tone="light" />
            <div className="grid grid-cols-3 gap-2.5">
              <a
                href={person.linkedin.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-line-strong text-[14.5px] hover:border-ink"
              >
                LinkedIn ↗
              </a>
              <a
                href={person.github.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-line-strong text-[14.5px] hover:border-ink"
              >
                GitHub ↗
              </a>
              <a
                href={person.resumeUrl}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-line-strong text-[14.5px] hover:border-ink"
              >
                Resume ↗
              </a>
            </div>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-line pt-6 text-[15px]">
            <div>
              <dt className="text-[13px] text-ink-4">Based in</dt>
              <dd className="mt-1">{person.location}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-ink-4">Open to</dt>
              <dd className="mt-1">Backend &amp; AI roles, select freelance &amp; architecture chats</dd>
            </div>
          </dl>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

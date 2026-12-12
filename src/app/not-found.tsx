import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { assetUrl } from "@/lib/assets";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <section className="container-site grid min-h-[70vh] items-center gap-10 py-16 md:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col items-start">
      <div className="receipt-slip w-full max-w-[360px] -rotate-1">
        <div className="text-[11px] tracking-[0.12em] text-ink-4">RECEIPT</div>
        <div className="mt-1 font-sans text-[30px] font-semibold leading-none text-ink">404</div>
        <div className="mt-1 font-sans text-[14px] text-ink-2">page not found</div>
        <dl className="mt-3 border-t border-dashed border-ink/25 pt-2.5">
          <div className="flex justify-between">
            <dt className="text-ink-4">expected</dt>
            <dd>a page</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-4">got</dt>
            <dd>nothing</dd>
          </div>
        </dl>
      </div>
      <h1 className="display-lg mt-10 max-w-[18ch]">This page doesn&apos;t exist, or it moved.</h1>
      <p className="mt-3 max-w-[48ch] text-[17px] text-ink-2">
        Older links to the log and the drawing board now point to the homepage and Writing.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="press btn-sheen inline-flex min-h-12 items-center rounded-full bg-signal-cta px-6 font-medium text-white hover:bg-signal-cta-hi">
          Go home
        </Link>
        <Link href="/work" className="press inline-flex min-h-12 items-center rounded-full border border-line-strong px-6 hover:border-ink">
          See the work
        </Link>
      </div>
      </div>
      <div className="relative order-first aspect-[16/9] w-full md:order-none">
        <Image src={assetUrl("/art/not-found.webp")} alt="" fill sizes="(max-width: 768px) 100vw, 640px" className="object-contain mix-blend-multiply" priority />
      </div>
    </section>
  );
}

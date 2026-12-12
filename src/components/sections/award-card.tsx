"use client";

import Image from "next/image";
import { useState } from "react";
import { recognition } from "@/lib/experience-data";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { ProofNumber } from "@/components/receipt/receipt";
import { R } from "@/lib/work-data";
import { InView } from "./in-view";
import { cn } from "@/lib/utils";

/**
 * The Execution Expert award: photo + certificate (tap to read them full
 * size), the wording on the certificate, and the money it saved.
 */
export function AwardCard() {
  const [open, setOpen] = useState<number | null>(null);
  const r = recognition;

  return (
    <div id="award" className="scroll-mt-24 overflow-hidden rounded-[22px] border border-line bg-card">
      {/* Two prints on a desk: they drop in when reached and fan apart on
          hover. Each opens full size. */}
      <InView className="award-desk group/desk relative aspect-[16/9.6] overflow-hidden border-b border-line bg-paper-soft">
        {r.assets.map((a, i) => (
          <button
            key={a.src}
            type="button"
            onClick={() => setOpen(i)}
            data-cursor="View"
            className={cn("award-print press group absolute", i === 0 ? "award-print--photo" : "award-print--cert")}
            aria-label={`Open ${i === 0 ? "award photo" : "certificate"} full size`}
          >
            <span className="relative block overflow-hidden rounded-[6px] bg-paper-deep" style={{ aspectRatio: `${a.width} / ${a.height}` }}>
              <Image
                src={a.src}
                alt={a.alt}
                fill
                sizes="(max-width: 768px) 70vw, 380px"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                style={{ objectPosition: a.focus }}
              />
            </span>
            <span className="mt-1.5 flex items-center justify-between px-0.5 font-mono text-[10.5px] text-ink-4">
              {i === 0 ? "Aug 2026 · the stage" : "The certificate"}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
            </span>
          </button>
        ))}
      </InView>
      <div className="p-5 md:p-6">
        <p className="text-[13px] text-ink-4">
          {r.kind} · {r.issued}
        </p>
        <h3 className="mt-1 font-display text-[28px] font-medium leading-tight tracking-[-0.02em]">
          {r.award}
        </h3>
        <p className="mt-1 text-[14px] text-ink-3">
          {r.org} · signed by {r.signedBy}, {r.signedByTitle.split(",")[0]}
        </p>
        <p className="mt-3 hidden text-[15px] leading-relaxed text-ink-2 md:block">
          Given for a year of platform work, including building our own exam proctoring instead of paying for a
          service.
        </p>
        <div className="mt-4 border-t border-line pt-4">
          <ProofNumber receipt={R.saved} className="font-display text-[30px] font-medium leading-none tracking-[-0.02em]" />
          <span className="mt-1 block text-[13px] text-ink-3">{R.saved.label}</span>
        </div>
      </div>
      <ImageLightbox
        images={r.assets.map((a) => ({ ...a }))}
        index={open}
        onIndex={setOpen}
        onClose={() => setOpen(null)}
        label="Award photo and certificate"
      />
    </div>
  );
}

"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { recognition } from "@/lib/experience-data";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { ProofNumber } from "@/components/receipt/receipt";
import { R } from "@/lib/work-data";
import { canTilt, tiltRest, tiltTo } from "@/lib/tilt";
import { InView } from "./in-view";
import { cn } from "@/lib/utils";

const PHOTO = 0;
const CERT = 1;
const TABS = ["Photo", "Certificate"];
const VIEWER_IMAGES = recognition.assets.map((a, i) => ({ ...a, tab: TABS[i] }));

/**
 * The Execution Expert award: photo + certificate (tap to read them full
 * size), the wording on the certificate, and the money it saved.
 */
export function AwardCard() {
  const [open, setOpen] = useState<number | null>(null);
  const [front, setFront] = useState<number | null>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const r = recognition;

  const printAt = useCallback(
    (i: number) => deskRef.current?.querySelector<HTMLElement>(`[data-print="${i}"]`) ?? null,
    [],
  );

  /* Which print you're on goes by where they rest, not by which one is raised,
     so lifting the photo never puts the certificate out of reach. */
  const under = (x: number, y: number) =>
    [CERT, PHOTO].find((i) => {
      const b = printAt(i)?.getBoundingClientRect();
      return b && x > b.left && x < b.right && y > b.top && y < b.bottom;
    }) ?? null;

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const now = under(e.clientX, e.clientY);
    setFront(now);
    [PHOTO, CERT].forEach((i) => {
      const el = printAt(i);
      if (!el) return;
      if (i === now && canTilt(e.pointerType)) tiltTo(el, el.getBoundingClientRect(), e.clientX, e.clientY, 8);
      else tiltRest(el);
    });
  };
  const onLeave = () => {
    setFront(null);
    [PHOTO, CERT].forEach((i) => {
      const el = printAt(i);
      if (el) tiltRest(el);
    });
  };

  return (
    <div id="award" className="scroll-mt-24 overflow-hidden rounded-[22px] border border-line bg-card">
      {/* Two prints on a sunlit desk. They drop in when reached; the one you
          point at comes forward and straightens, and the other makes room. */}
      <InView className="award-desk grain grain--paper relative border-b border-line">
        <div
          ref={deskRef}
          className="absolute inset-0 [perspective:1300px]"
          data-front={front ?? undefined}
          data-cursor={front === null ? "" : front === CERT ? "Read the certificate" : "See the photo"}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          onClick={(e) => {
            // detail is 0 when a key pressed the button
            const key = (e.target as Element).closest<HTMLElement>("[data-print]")?.dataset.print;
            const i = e.detail ? under(e.clientX, e.clientY) : key ? Number(key) : null;
            if (i === null) return;
            onLeave();
            setOpen(i);
          }}
        >
          {r.assets.map((a, i) => (
            <button
              key={a.src}
              type="button"
              data-print={i}
              data-raised={front === i || undefined}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setFront(i)}
              onBlur={() => setFront(null)}
              className={cn("award-print absolute", i === PHOTO ? "award-print--photo" : "award-print--cert")}
              aria-label={`Open ${i === PHOTO ? "award photo" : "certificate"} full size`}
            >
              <span className="award-sheet">
                <span data-lift-pic className="award-pic">
                  <span data-lift-img className="award-img">
                    <Image src={a.src} alt={a.alt} fill sizes="(max-width: 768px) 110vw, 560px" quality={90} className="object-cover" />
                  </span>
                </span>
                <span className="award-cap">
                  {i === PHOTO ? (
                    <>
                      On stage<span className="hidden md:inline">, {r.issued}</span>
                    </>
                  ) : (
                    "The certificate"
                  )}
                </span>
                <span aria-hidden className="tilt-light" />
              </span>
            </button>
          ))}
        </div>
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
        <div className="mt-4 border-t border-line pt-5">
          <ProofNumber receipt={R.saved} className="font-display text-[30px] font-medium leading-none tracking-[-0.02em]" />
          <span className="mt-1.5 block text-[13px] text-ink-3">{R.saved.label}</span>
        </div>
      </div>
      <ImageLightbox
        images={VIEWER_IMAGES}
        index={open}
        onIndex={setOpen}
        onClose={() => setOpen(null)}
        label="Award photo and certificate"
        originFor={printAt}
      />
    </div>
  );
}

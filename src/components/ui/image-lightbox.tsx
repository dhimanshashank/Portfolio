"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export type LightboxImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
};

type Props = {
  images: LightboxImage[];
  /** Index of the open image, or null when closed. */
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  /** Accessible name for the dialog, e.g. "Award photos". */
  label: string;
};

/**
 * <ImageLightbox>
 *
 * Photo viewer over a warm, heavily blurred backdrop. Glass controls: a round
 * close button, side arrows, and a bottom bar with the caption, thumbnails
 * and a counter. Images slide in from the side you're heading to; on touch,
 * drag sideways to change image. Scrim click, Escape and arrow keys work;
 * body scroll is locked and focus is kept inside, then restored on close.
 */
export function ImageLightbox({ images, index, onIndex, onClose, label }: Props) {
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const open = index !== null;
  const many = images.length > 1;
  // Which way the last step went, so the next image enters from that side.
  const [dir, setDir] = useState(1);
  const go = (step: 1 | -1) => {
    if (index === null) return;
    setDir(step);
    onIndex((index + step + images.length) % images.length);
  };

  // Portals need a DOM, and createPortal can't run during SSR. This is the
  // effect-free "am I hydrated yet" read: false on the server and through
  // hydration, true on every render after.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Keyboard: escape closes, arrows step. Bound only while open.
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight" && many) {
        setDir(1);
        onIndex((index + 1) % images.length);
      } else if (e.key === "ArrowLeft" && many) {
        setDir(-1);
        onIndex((index - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, images.length, many, onIndex, onClose]);

  // Scroll lock + focus handoff and restore.
  useEffect(() => {
    if (!open) return;
    const restore = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(id);
      restore?.focus?.();
    };
  }, [open]);

  // Lightweight focus trap — anything that escapes the panel gets pulled
  // back to the close button.
  useEffect(() => {
    if (!open) return;
    const onFocusIn = (e: FocusEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        closeRef.current?.focus();
      }
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, [open]);

  if (!mounted) return null;

  const img = index === null ? null : images[index];
  const ease = [0.16, 1, 0.3, 1] as const;
  const shift = reduce ? 0 : 70;
  const arrowCls =
    "glass-dark press absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full text-[18px] transition-[transform,background-color] hover:bg-white/15 md:grid";

  return createPortal(
    <AnimatePresence>
      {img && (
        <motion.div
          key="lightbox-scrim"
          className="fixed inset-0 z-[95] flex items-center justify-center p-3 md:p-8"
          style={{ background: "rgb(20 17 14 / 0.72)", WebkitBackdropFilter: "blur(18px) saturate(1.2)", backdropFilter: "blur(18px) saturate(1.2)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onMouseDown={onClose}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="relative flex w-full max-w-[1120px] flex-col items-center"
            initial={{ opacity: 0, transform: reduce ? "none" : "translateY(16px) scale(0.96)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transform: reduce ? "none" : "translateY(10px) scale(0.98)" }}
            transition={{ duration: 0.32, ease }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Top: what this is, and close */}
            <div className="mb-4 flex w-full items-center justify-between gap-4 text-[#f5f1e8]">
              <p className="text-[14px] font-medium text-[#f5f1e8]/80">{label}</p>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="glass-dark press grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-white/15"
              >
                <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* The image: slides in from the side you're heading to; drag on touch */}
            <div className="relative grid h-[58svh] w-full place-items-center md:h-[66svh]">
              <AnimatePresence initial={false} custom={dir}>
                <motion.div
                  key={img.src}
                  custom={dir}
                  className="col-start-1 row-start-1 flex h-full w-full touch-pan-y items-center justify-center"
                  initial={{ opacity: 0, transform: `translateX(${dir * shift}px) scale(0.98)` }}
                  animate={{ opacity: 1, transform: "translateX(0px) scale(1)" }}
                  exit={{ opacity: 0, transform: `translateX(${-dir * shift}px) scale(0.98)` }}
                  transition={{ duration: 0.4, ease }}
                  drag={many ? "x" : false}
                  dragSnapToOrigin
                  dragElastic={0.18}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -70 || info.velocity.x < -450) go(1);
                    else if (info.offset.x > 70 || info.velocity.x > 450) go(-1);
                  }}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    width={img.width}
                    height={img.height}
                    sizes="(max-width: 768px) 94vw, 1100px"
                    priority
                    draggable={false}
                    className="h-auto max-h-full w-auto max-w-full select-none rounded-[18px] object-contain shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)] ring-1 ring-white/10"
                  />
                </motion.div>
              </AnimatePresence>

              {many && (
                <>
                  <button type="button" aria-label="Previous image" onClick={() => go(-1)} className={arrowCls + " left-2 md:-left-16"}>
                    <span aria-hidden>←</span>
                  </button>
                  <button type="button" aria-label="Next image" onClick={() => go(1)} className={arrowCls + " right-2 md:-right-16"}>
                    <span aria-hidden>→</span>
                  </button>
                </>
              )}
            </div>

            {/* Bottom bar: caption, thumbnails, counter */}
            <div className="glass-dark mt-5 flex w-full max-w-[760px] items-center gap-4 rounded-[20px] p-2.5 pl-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={img.src}
                  className="min-w-0 flex-1 text-[14px] leading-snug text-[#f5f1e8]/85"
                  initial={{ opacity: 0, transform: "translateY(6px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  exit={{ opacity: 0, transform: "translateY(-6px)" }}
                  transition={{ duration: 0.2, ease }}
                >
                  {img.caption}
                </motion.p>
              </AnimatePresence>
              {many && (
                <div className="flex shrink-0 items-center gap-2">
                  {images.map((t, i) => (
                    <button
                      key={t.src}
                      type="button"
                      aria-label={`Show image ${i + 1} of ${images.length}`}
                      aria-current={i === index ? "true" : undefined}
                      onClick={() => {
                        if (index === null || i === index) return;
                        setDir(i > index ? 1 : -1);
                        onIndex(i);
                      }}
                      className={
                        "press relative h-11 w-14 overflow-hidden rounded-[10px] transition-[opacity,box-shadow] " +
                        (i === index ? "opacity-100 ring-2 ring-[#ce4a0d]" : "opacity-55 hover:opacity-90")
                      }
                    >
                      <Image src={t.src} alt="" fill sizes="56px" className="object-cover" />
                    </button>
                  ))}
                  <span className="ml-1 hidden font-mono text-[12px] tabular-nums text-[#f5f1e8]/55 sm:inline">
                    {(index ?? 0) + 1}/{images.length}
                  </span>
                </div>
              )}
            </div>
            {many && <p className="mt-3 text-[12px] text-[#f5f1e8]/45 md:hidden">Swipe to see the next one</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

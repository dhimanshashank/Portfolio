"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Receipt } from "@/lib/work-data";
import { emitAvatarReaction } from "@/lib/avatar-events";
import { cn } from "@/lib/utils";

/* ─── Which shape: inline slip (laptop) or bottom sheet (phone) ─────────── */

const WIDE = "(min-width: 768px)";
function subscribeWide(cb: () => void) {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
const getWide = () => window.matchMedia(WIDE).matches;
const subscribeNoop = () => () => {};

/** A loose pencil loop, a little different each time, sized to what it circles. */
function sketchRing(el: HTMLElement) {
  const em = parseFloat(getComputedStyle(el).fontSize);
  const px = 5 + em * 0.24;
  const py = 3 + em * 0.15;
  const w = el.offsetWidth + 2 * px;
  const h = el.offsetHeight + 2 * py;
  const j = (n: number) => n + (Math.random() - 0.5) * Math.min(5, h * 0.09);
  const d =
    `M${j(w * 0.7)} ${j(4)} C${w * 0.3} ${j(-3)} ${j(1)} ${h * 0.12} ${j(2)} ${j(h / 2)} ` +
    `S${w * 0.3} ${j(h + 1)} ${j(w / 2 + 6)} ${j(h - 2)} S${j(w + 1)} ${h * 0.82} ${j(w - 3)} ${h / 2 - 3} ` +
    `S${w * 0.74} ${j(2)} ${j(w * 0.44)} ${j(6)}`;
  return { d, w, h, px, py };
}

/**
 * <ProofNumber>
 *
 * Any figure on the site that can show its proof. The number itself is the
 * button (solid orange underline). Pointing at it draws a pencil circle
 * around it, and opening it prints a receipt:
 *   laptop → a slip that unrolls just under the number
 *   phone  → a sheet that slides up from the bottom of the screen
 * Escape, the scrim, or the close button put it away.
 */
export function ProofNumber({
  receipt,
  className,
  children,
}: {
  receipt: Receipt;
  className?: string;
  /** Optional custom trigger content; defaults to the value. */
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [ring, setRing] = useState<ReturnType<typeof sketchRing> | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const circle = () => setRing((cur) => cur ?? (btnRef.current ? sketchRing(btnRef.current) : null));
  const close = useCallback(() => {
    setOpen(false);
    if (!btnRef.current?.matches(":hover")) setRing(null);
    btnRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (!open) emitAvatarReaction({ kind: "receipt", label: receipt.value });
          circle();
          setOpen((v) => !v);
        }}
        onPointerEnter={(e) => e.pointerType === "mouse" && circle()}
        onPointerLeave={() => !open && setRing(null)}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && circle()}
        onBlur={() => !open && setRing(null)}
        data-circle={ring ? "on" : ""}
        data-cursor={open ? "Close" : "Open proof"}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${receipt.value} ${receipt.label}. Show the proof`}
        className={cn("proof-number relative cursor-pointer rounded-sm text-left", className)}
      >
        {children ?? receipt.value}
        {ring && (
          <svg aria-hidden className="proof-ring" width={ring.w} height={ring.h} style={{ left: -ring.px, top: -ring.py }}>
            <path pathLength={1} d={ring.d} />
          </svg>
        )}
      </button>
      {open && <ReceiptLayer id={id} receipt={receipt} anchor={btnRef} onClose={close} />}
    </>
  );
}

function ReceiptLayer({
  id,
  receipt,
  anchor,
  onClose,
}: {
  id: string;
  receipt: Receipt;
  anchor: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const wide = useSyncExternalStore(subscribeWide, getWide, () => true);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  // Laptop: place the slip under the number, kept inside the viewport.
  useLayoutEffect(() => {
    if (!wide) return;
    const place = () => {
      const a = anchor.current?.getBoundingClientRect();
      if (!a) return;
      const w = 340;
      const left = Math.min(Math.max(12, a.left - 14), window.innerWidth - w - 12);
      setPos({ top: a.bottom + window.scrollY + 10, left: left + window.scrollX });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [wide, anchor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || anchor.current?.contains(t)) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    if (wide) window.addEventListener("pointerdown", onDown);
    let prev = "";
    if (!wide) {
      prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      panelRef.current?.focus({ preventScroll: true });
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      if (!wide) document.body.style.overflow = prev;
    };
  }, [wide, onClose, anchor]);

  if (!mounted) return null;

  const slip = <ReceiptSlip receipt={receipt} onClose={onClose} />;

  if (wide) {
    if (!pos) return null;
    return createPortal(
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-label={`Proof for ${receipt.value} ${receipt.label}`}
        style={{ top: pos.top, left: pos.left, width: 340 }}
        className="absolute z-[85] origin-top motion-safe:animate-[receipt-in_0.28s_cubic-bezier(0.16,1,0.3,1)_both]"
      >
        {slip}
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[85]" role="presentation">
      <div
        className="absolute inset-0 bg-ink/35 motion-safe:animate-[fade-in_0.2s_both]"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label={`Proof for ${receipt.value} ${receipt.label}`}
        tabIndex={-1}
        data-lenis-prevent
        className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[22px] bg-paper px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 outline-none motion-safe:animate-[sheet-in_0.34s_cubic-bezier(0.16,1,0.3,1)_both]"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/20" aria-hidden />
        {slip}
      </div>
    </div>,
    document.body,
  );
}

/** The printed slip itself. Also used statically (e.g. on /work). */
export function ReceiptSlip({ receipt, onClose }: { receipt: Receipt; onClose?: () => void }) {
  return (
    <div className="receipt-slip">
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-ink/25 pb-2.5">
        <div>
          <div className="text-[12px] tracking-[0.12em] text-ink-4">RECEIPT</div>
          <div className="mt-1 font-sans text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink">
            {receipt.value}
          </div>
          <div className="mt-1 font-sans text-[14px] leading-snug text-ink-2">{receipt.label}</div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 -mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[18px] text-ink-3 hover:bg-ink/5 hover:text-ink"
            aria-label="Close"
          >
            ×
          </button>
        )}
      </div>

      {receipt.rows && (
        <dl className="border-b border-dashed border-ink/25 py-2.5">
          {receipt.rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-0.5">
              <dt className="text-ink-4">{k}</dt>
              <dd className="text-right text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="py-2.5">
        <div className="text-[12px] tracking-[0.12em] text-ink-4">WHAT DID IT</div>
        <p className="mt-1 font-sans text-[14px] leading-relaxed text-ink-2">{receipt.how}</p>
      </div>

      {(receipt.source || receipt.pending) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink/25 pt-2.5">
          {receipt.source &&
            (receipt.source.href ? (
              receipt.source.href.startsWith("/") ? (
                <Link href={receipt.source.href} onClick={onClose} className="font-medium text-accent underline underline-offset-4">
                  {receipt.source.label} →
                </Link>
              ) : (
                <a href={receipt.source.href} target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-4">
                  {receipt.source.label} ↗
                </a>
              )
            ) : (
              <span>{receipt.source.label}</span>
            ))}
          {receipt.pending && <span className="text-ink-4">{receipt.pending}</span>}
        </div>
      )}
    </div>
  );
}

/** A big figure with its label: the proof tiles in heroes and case studies. */
export function ProofTile({ receipt, className }: { receipt: Receipt; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <ProofNumber
        receipt={receipt}
        className="font-display text-[40px] font-medium leading-none tracking-[-0.03em] md:text-[52px]"
      >
        {receipt.value}
      </ProofNumber>
      <p className="mt-2 text-[14px] leading-snug text-ink-3 md:text-[15px]">{receipt.label}</p>
    </div>
  );
}

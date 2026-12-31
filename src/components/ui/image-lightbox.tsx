"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { LiquidPill } from "@/components/motion/liquid-pill";
import { cn } from "@/lib/utils";

export type LightboxImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
  /** Short name on the switch, when there is more than one image. */
  tab?: string;
};

type Props = {
  images: LightboxImage[];
  /** Index of the open image, or null when closed. */
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  /** Accessible name for the dialog, e.g. "Award photos". */
  label: string;
  /**
   * The element an image lifts out of and returns to. Its picture is the
   * [data-lift-pic] inside it (else the element itself), and the image inside
   * that is [data-lift-img] (else the first img). A tilt is read from --r.
   */
  originFor?: (i: number) => HTMLElement | null;
};

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const ZOOM = 2.2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * <ImageLightbox>
 *
 * Opens a picture as a print on a dark desk. It lifts out of the one you
 * clicked and goes back to it on close. Click or tap to zoom, move or drag to
 * look around. With two or more images a switch at the bottom moves the same
 * way as the site nav, and the prints travel with it. On touch: swipe to
 * change, pull down to close. Escape and the arrow keys work.
 */
export function ImageLightbox(props: Props) {
  // Portals need a DOM: false on the server and through hydration, then true.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!mounted || props.index === null) return null;
  return createPortal(<Viewer {...props} index={props.index} />, document.body);
}

type Size = { w: number; h: number };

/** Where a print rests: always whole, clear of the top bar and the caption. */
function fit(img: LightboxImage, v: Size) {
  const phone = v.w < 768;
  const pad = phone ? 7 : 11;
  const top = phone ? 74 : 72;
  const bottom = phone ? 136 : 96;
  const side = phone ? 14 : 40;
  const s = Math.min((v.w - 2 * (side + pad)) / img.width, (v.h - top - bottom - 2 * pad) / img.height, 1.15);
  const w = img.width * s + 2 * pad;
  const h = img.height * s + 2 * pad;
  return { w, h, x: (v.w - w) / 2, y: top + (v.h - top - bottom - h) / 2, pad };
}

function Viewer({ images, index, onIndex, onClose, label, originFor }: Props & { index: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Lifting in or going back: the picture itself ignores the pointer meanwhile.
  const busy = useRef(false);
  const leaving = useRef(false);
  const opening = useRef<Animation[]>([]);
  const [size, setSize] = useState<Size>(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const [zoomed, setZoomed] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);

  const many = images.length > 1;
  const current = images[index];

  const printAt = (i: number) => rootRef.current?.querySelectorAll<HTMLElement>(".viewer-print")[i] ?? null;

  /** Runs the print between its place on the page and its place on screen. */
  const lift = useCallback(
    (back: boolean): Animation[] => {
      const print = printAt(index);
      const art = print?.querySelector<HTMLElement>(".viewer-art");
      if (!print || !art) return [];
      const f = fit(images[index], { w: window.innerWidth, h: window.innerHeight });
      const quiet = still();
      const opts: KeyframeAnimationOptions = {
        duration: quiet ? 1 : back ? 400 : 540,
        easing: EASE,
        fill: back ? "forwards" : "none",
      };
      const origin = originFor?.(index);
      const pic = origin?.querySelector<HTMLElement>("[data-lift-pic]") ?? origin;
      const img = pic?.querySelector<HTMLElement>("[data-lift-img]") ?? pic?.querySelector<HTMLElement>("img");
      if (!origin || !pic || !img) {
        const from = { opacity: 0, scale: quiet ? "1" : "0.96" };
        const to = { opacity: 1, scale: "1" };
        return [print.animate(back ? [to, from] : [from, to], opts)];
      }
      const box = origin.getBoundingClientRect();
      const inside = pic === origin ? 0 : pic.offsetTop;
      const w = pic.offsetWidth + 2 * f.pad;
      const h = pic.offsetHeight + 2 * f.pad;
      const px = (n: number) => `${n}px`;
      const rest = {
        left: px(box.left + (box.width - w) / 2),
        top: px(box.top + inside - f.pad),
        width: px(w),
        height: px(h),
        rotate: getComputedStyle(origin).getPropertyValue("--r").trim() || "0deg",
      };
      const full = { left: px(f.x), top: px(f.y), width: px(f.w), height: px(f.h), rotate: "0deg" };
      const pct = (n: number, of: number) => `${(n / of) * 100}%`;
      const crop = {
        left: pct(img.offsetLeft, pic.offsetWidth),
        top: pct(img.offsetTop, pic.offsetHeight),
        width: pct(img.offsetWidth, pic.offsetWidth),
        height: pct(img.offsetHeight, pic.offsetHeight),
      };
      const whole = { left: "0%", top: "0%", width: "100%", height: "100%" };
      return [
        print.animate(back ? [full, rest] : [rest, full], opts),
        art.animate(back ? [whole, crop] : [crop, whole], opts),
      ];
    },
    [images, index, originFor],
  );

  // Lift in once. The page's own copy waits hidden while its print is up here.
  const liftRef = useRef(lift);
  useEffect(() => {
    liftRef.current = lift;
  }, [lift]);
  useLayoutEffect(() => {
    // The page already has a copy of each picture: show it until the large one is in.
    rootRef.current?.querySelectorAll<HTMLElement>(".viewer-art").forEach((el, i) => {
      const seen = originFor?.(i)?.querySelector("img")?.currentSrc;
      if (seen) el.style.backgroundImage = `url("${seen}")`;
    });
    const running = liftRef.current(false);
    opening.current = running;
    busy.current = running.length > 0;
    let live = true;
    Promise.allSettled(running.map((a) => a.finished)).then(() => {
      if (live) busy.current = false;
    });
    return () => {
      live = false;
      running.forEach((a) => a.cancel());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, []);
  useLayoutEffect(() => {
    const el = originFor?.(index);
    if (!el) return;
    el.style.visibility = "hidden";
    return () => {
      el.style.visibility = "";
    };
  }, [index, originFor]);

  const unzoom = useCallback(() => {
    setZoomed(false);
    rootRef.current?.querySelectorAll<HTMLElement>(".viewer-zoom").forEach((el) => (el.style.transform = ""));
  }, []);

  /** Keys and buttons never wait for the picture to finish lifting in. */
  const settle = () => {
    opening.current.forEach((a) => a.finish());
    opening.current = [];
    busy.current = false;
  };

  const go = useCallback(
    (to: number) => {
      if (leaving.current || to === index || to < 0 || to >= images.length) return;
      settle();
      unzoom();
      onIndex(to);
    },
    [index, images.length, onIndex, unzoom],
  );

  const close = useCallback(() => {
    if (leaving.current) return;
    settle();
    leaving.current = true;
    busy.current = true;
    unzoom();
    setClosing(true);
    Promise.allSettled(lift(true).map((a) => a.finished)).then(onClose);
  }, [lift, onClose, unzoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, go, index]);

  // Scroll lock, focus handoff and return, and anything that escapes is pulled back.
  useEffect(() => {
    const restore = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onFocusIn = (e: FocusEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeRef.current?.focus();
    };
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("resize", onResize);
      restore?.focus?.({ preventScroll: true });
    };
  }, []);

  /* ── Pointer: zoom and look around, swipe across, pull down ── */
  const look = useRef({ x: 0.5, y: 0.5 });
  const grab = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean; t: number } | null>(null);

  const aim = (print: HTMLElement, x: number, y: number) => {
    const el = print.querySelector<HTMLElement>(".viewer-zoom");
    if (!el) return;
    look.current = { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
    const shift = (n: number) => `${((0.5 - n) * (ZOOM - 1) * 100).toFixed(2)}%`;
    el.style.transform = `translate(${shift(look.current.x)}, ${shift(look.current.y)}) scale(${ZOOM})`;
  };
  const aimAt = (print: HTMLElement, e: React.PointerEvent) => {
    const r = print.getBoundingClientRect();
    aim(print, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const drag = (x: number, y: number, on: boolean) => {
    const el = rootRef.current;
    if (!el) return;
    el.style.setProperty("--dx", `${x}px`);
    el.style.setProperty("--dy", `${y}px`);
    el.toggleAttribute("data-dragging", on);
  };

  const onDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button) return;
    grab.current = { x: e.clientX, y: e.clientY, ox: look.current.x, oy: look.current.y, moved: false, t: e.timeStamp };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (zoomed && e.pointerType === "mouse") return aimAt(e.currentTarget, e);
    const g = grab.current;
    if (!g || e.pointerType === "mouse" || busy.current) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) > 8) g.moved = true;
    if (!g.moved) return;
    if (zoomed) {
      const r = e.currentTarget.getBoundingClientRect();
      aim(e.currentTarget, g.ox - dx / r.width / (ZOOM - 1), g.oy - dy / r.height / (ZOOM - 1));
    } else if (Math.abs(dx) > Math.abs(dy)) {
      drag(images[index + (dx < 0 ? 1 : -1)] ? dx : dx * 0.25, 0, true);
    } else {
      drag(0, Math.max(0, dy) * 0.85, true);
    }
  };
  const onUp = (e: React.PointerEvent<HTMLElement>) => {
    const g = grab.current;
    grab.current = null;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    drag(0, 0, false);
    if (e.type === "pointercancel" || busy.current) return;
    if (!g.moved && Math.hypot(dx, dy) < 8) {
      if (zoomed) return unzoom();
      setZoomed(true);
      return aimAt(e.currentTarget, e);
    }
    if (zoomed || e.pointerType === "mouse") return;
    const flick = Math.abs(dx) / Math.max(1, e.timeStamp - g.t) > 0.45 && Math.abs(dx) > 24;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (Math.abs(dx) > 60 || flick) go(index + (dx < 0 ? 1 : -1));
    } else if (dy > 90) close();
  };

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-lenis-prevent
      data-cursor-theme="dark"
      data-cursor="Close"
      data-closing={closing || undefined}
      className="viewer fixed inset-0 z-[95] overflow-hidden text-paper"
      onClick={(e) => {
        // Not while it opens: the second half of a double-click lands here.
        if (!busy.current && !(e.target as Element).closest(".viewer-print, .viewer-chrome")) close();
      }}
    >
      <div aria-hidden className="viewer-desk grain absolute inset-0" />

      {images.map((img, i) => {
        const f = fit(img, size);
        const here = fit(current, size);
        const side = Math.sign(i - index);
        const away = side * ((f.w + here.w) / 2 + 48 + (Math.abs(i - index) - 1) * size.w);
        const on = i === index;
        return (
          <figure
            key={img.src}
            className="viewer-print"
            data-on={on || undefined}
            aria-hidden={!on}
            data-cursor={zoomed ? "Zoom out" : "Zoom in"}
            style={{ left: f.x, top: f.y, width: f.w, height: f.h, padding: f.pad, ["--x" as string]: `${on ? 0 : away}px` }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <div className="relative h-full w-full overflow-hidden rounded-[2px] bg-white">
              <div className={cn("viewer-zoom absolute inset-0", zoomed && on && "is-live")}>
                <div className="viewer-art">
                  <Image src={img.src} alt={img.alt} fill sizes="1280px" quality={90} loading="eager" draggable={false} />
                </div>
              </div>
            </div>
          </figure>
        );
      })}

      <button
        ref={closeRef}
        type="button"
        onClick={close}
        aria-label="Close"
        data-cursor=""
        className="viewer-chrome glass-dark press absolute right-4 top-3 grid h-12 w-12 place-items-center rounded-full transition-colors hover:bg-white/15 md:right-6 md:top-4"
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
          <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>

      <div
        data-cursor=""
        className="viewer-chrome absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-5 pb-[max(20px,env(safe-area-inset-bottom))] md:flex-row md:justify-center md:px-8"
      >
        <p
          key={index}
          aria-live="polite"
          className={cn(
            "viewer-caption max-w-[46ch] text-center text-[14.5px] leading-snug text-paper/85",
            many && "md:absolute md:left-8 md:max-w-[calc(50%_-_170px)] md:text-left",
          )}
        >
          {current.caption}
        </p>
        {many && (
          <div
            role="group"
            aria-label="Pictures"
            className="liquid-nav liquid-nav--dark relative flex items-center rounded-full p-1"
            onPointerLeave={() => setHover(null)}
          >
            <LiquidPill target={hover ?? index} />
            {images.map((img, i) => (
              <button
                key={img.src}
                type="button"
                data-liquid
                aria-pressed={i === index}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                onClick={() => go(i)}
                className={cn(
                  "relative z-10 min-h-11 rounded-full px-5 text-[15px] transition-colors duration-300",
                  i === (hover ?? index) ? "text-ink" : "text-paper/75",
                )}
              >
                {img.tab ?? i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

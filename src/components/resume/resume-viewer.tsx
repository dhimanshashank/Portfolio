"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useEffect, useRef, useState } from "react";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

// Pinned to the installed pdfjs-dist version (package.json pins it exactly);
// the worker and fonts are copied into /public/pdf. Bump all three together.
const WORKER = "/pdf/pdf.worker-5.7.284.min.mjs";
const FONTS = "/pdf/standard_fonts/";

type State = "loading" | "ready" | "error";

/**
 * <ResumeViewer>
 *
 * Renders the resume PDF as real paper inside the site (pdf.js on a canvas,
 * sharp at any screen density), with a selectable text layer on top so it
 * can be read, searched and copied. Re-renders on resize and zoom.
 */
export function ResumeViewer({ src, title }: { src: string; title: string }) {
  const [state, setState] = useState<State>("loading");
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const holder = useRef<HTMLDivElement>(null);
  const doc = useRef<import("pdfjs-dist").PDFDocumentProxy | null>(null);
  const lib = useRef<typeof import("pdfjs-dist") | null>(null);
  const reduce = useReducedMotion();

  // Load pdf.js and the document once.
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = WORKER;
        const d = await pdfjs.getDocument({ url: src, standardFontDataUrl: FONTS }).promise;
        if (dead) return;
        lib.current = pdfjs;
        doc.current = d;
        setPages(d.numPages);
        setState("ready");
      } catch {
        if (!dead) setState("error");
      }
    })();
    return () => {
      dead = true;
      doc.current?.destroy();
    };
  }, [src]);

  // Draw every page at the holder's width × zoom, at device resolution.
  useEffect(() => {
    if (state !== "ready") return;
    const box = holder.current;
    const d = doc.current;
    const pdfjs = lib.current;
    if (!box || !d || !pdfjs) return;
    let gen = 0; // each draw gets a number; an older draw stops when a newer one starts
    const tasks: { cancel: () => void }[] = [];

    const draw = async () => {
      const mine = ++gen;
      const stale = () => mine !== gen;
      const width = box.clientWidth * zoom;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      for (let n = 1; n <= d.numPages; n++) {
        const page = await d.getPage(n);
        if (stale()) return;
        const base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: width / base.width });
        const sheet = box.querySelector<HTMLElement>(`[data-page="${n}"]`);
        const canvas = sheet?.querySelector("canvas");
        const text = sheet?.querySelector<HTMLElement>("[data-text]");
        if (!sheet || !canvas || !text) continue;
        sheet.style.width = `${vp.width}px`;
        sheet.style.height = `${vp.height}px`;
        canvas.width = Math.floor(vp.width * dpr);
        canvas.height = Math.floor(vp.height * dpr);
        canvas.style.width = `${vp.width}px`;
        canvas.style.height = `${vp.height}px`;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        const render = page.render({ canvasContext: ctx, canvas, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined });
        tasks.push(render);
        await render.promise.catch(() => {});
        if (stale()) return;
        // Selectable, searchable text over the drawing.
        text.replaceChildren();
        text.style.setProperty("--total-scale-factor", String(vp.scale));
        const layer = new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: text, viewport: vp });
        tasks.push(layer);
        await layer.render().catch(() => {});
      }
    };
    draw();

    let t: number | undefined;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        tasks.splice(0).forEach((k) => k.cancel());
        draw();
      }, 150);
    });
    ro.observe(box);
    return () => {
      gen++;
      window.clearTimeout(t);
      ro.disconnect();
      tasks.forEach((k) => k.cancel());
    };
  }, [state, zoom, pages]);

  return (
    <div>
      {/* Toolbar */}
      <div className="glass sticky top-[calc(var(--nav-h)+10px)] z-20 mx-auto flex max-w-[860px] items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2">
        <p className="min-w-0 truncate text-[14px] text-ink-2">
          <span className="font-medium text-ink">{title}</span>
          <span className="hidden sm:inline">{pages ? ` · ${pages} page${pages > 1 ? "s" : ""} · A4` : ""}</span>
        </p>
        <div className="flex items-center gap-1.5">
          <div className="hidden items-center rounded-full border border-line md:flex">
            <button type="button" aria-label="Zoom out" disabled={zoom <= 0.8} onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.2).toFixed(1)))} className="press grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:text-ink disabled:opacity-30">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5"><path d="M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
            <span className="w-11 text-center font-mono text-[12px] text-ink-3">{Math.round(zoom * 100)}%</span>
            <button type="button" aria-label="Zoom in" disabled={zoom >= 1.6} onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.2).toFixed(1)))} className="press grid h-9 w-9 place-items-center rounded-full text-ink-2 hover:text-ink disabled:opacity-30">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5"><path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
          <a href={src} target="_blank" rel="noopener" className="press hidden h-9 items-center rounded-full border border-line px-3.5 text-[14px] text-ink-2 hover:border-ink hover:text-ink sm:inline-flex">
            Open PDF
          </a>
          <DownloadButton src={src} className="hidden sm:inline-flex" />
        </div>
      </div>

      {/* Paper */}
      <div className="mx-auto mt-6 max-w-[860px] overflow-x-auto pb-4 md:mt-8">
        <div ref={holder} className="w-full">
          {state === "error" ? (
            <div className="grid place-items-center rounded-[18px] border border-line bg-card px-6 py-16 text-center">
              <p className="font-display text-[22px]">The preview didn&apos;t load.</p>
              <p className="mt-2 max-w-[40ch] text-[15px] text-ink-3">The PDF is still right here. Download it or open it in a new tab.</p>
              <div className="mt-5 flex gap-2">
                <DownloadButton src={src} />
                <a href={src} target="_blank" rel="noopener" className="press inline-flex h-10 items-center rounded-full border border-line px-4 text-[14px]">Open PDF</a>
              </div>
            </div>
          ) : (
            Array.from({ length: Math.max(pages, 1) }, (_, i) => (
              <motion.div
                key={i}
                initial={reduce ? false : { opacity: 0.85, transform: "translateY(12px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                transition={{ duration: 0.45, ease: EASE_OUT, delay: i * 0.06 }}
                className="mx-auto mb-6"
                style={{ width: zoom > 1 ? "max-content" : undefined }}
              >
                <div
                  data-page={i + 1}
                  className={cn("resume-sheet relative mx-auto aspect-[210/297] w-full overflow-hidden rounded-[6px] bg-white", state === "loading" && "resume-skeleton")}
                >
                  {state === "loading" && (
                    <div
                      role="status"
                      className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
                    >
                      <span className="rounded-full border border-line bg-paper/95 px-4 py-2 font-mono text-[12px] text-ink-3 shadow-sm">
                        Rendering resume…
                      </span>
                    </div>
                  )}
                  <canvas className="block" aria-label={`${title}, page ${i + 1}`} role="img" />
                  <div data-text className="textLayer" />
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Phone: download always one thumb away */}
      <div className="glass-bar is-glass fixed inset-x-0 bottom-0 z-30 border-t border-line px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 sm:hidden">
        <DownloadButton src={src} wide />
      </div>
    </div>
  );
}

function DownloadButton({ src, wide = false, className }: { src: string; wide?: boolean; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <a
      href={src}
      download="Shashank_Dhiman_Resume.pdf"
      data-cursor="Download"
      onClick={() => {
        setDone(true);
        window.setTimeout(() => setDone(false), 2200);
      }}
      className={cn(
        "roll-host fill-rise press inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-[14px] font-medium text-paper",
        wide && "h-12 w-full text-[15px]",
        className,
      )}
    >
      <span className="relative grid h-4 w-4 place-items-center overflow-hidden" aria-hidden>
        <svg viewBox="0 0 16 16" className={cn("dl-arrow absolute h-4 w-4", done && "is-done")}>
          <path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg viewBox="0 0 16 16" className={cn("dl-tick absolute h-4 w-4", done && "is-done")}>
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {done ? "Downloading" : "Download PDF"}
    </a>
  );
}

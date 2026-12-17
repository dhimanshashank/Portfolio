"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/components/diagrams/exam-flow";

type Mode = "before" | "after";

// Same layout as the case study's diagram (components/diagrams/exam-flow.tsx), with a bigger reviewer screen.
const SLOTS = [50, 104, 158, 212, 266];
const SV = { x: 300, y: 118, w: 104, h: 112 };
const REV = { x: 506, y: 110, w: 150, h: 100 };
const MIDY = SV.y + SV.h / 2;
const link = (y: number) => `M118 ${y} C 208 ${y}, ${SV.x - 90} ${MIDY}, ${SV.x} ${MIDY}`;
const OUT = `M${SV.x + SV.w} ${MIDY} C ${SV.x + SV.w + 50} ${MIDY}, ${REV.x - 50} ${REV.y + REV.h / 2}, ${REV.x} ${REV.y + REV.h / 2}`;
const LANE = `M${SV.x} ${MIDY} H${SV.x + SV.w}`;

// The only numbers shown are the case study's own: 100% at 5 students; 820ms and every tile redrawn;
// then 110ms and one tile, steady at 200+. Packet speeds are illustrative; the flag's trip is slowed 5×.
const CAP = 5;
const SLOW = 5;
const HEAP = 72;
const SVG_NS = "http://www.w3.org/2000/svg";

/** One tile per student on the reviewer's screen, laid out as square as the screen allows. */
function tileGrid(n: number) {
  const W = REV.w - 18;
  const H = REV.h - 18;
  let best = { c: 1, s: 0 };
  for (let c = 1; c <= n; c++) {
    const s = Math.min(W / c, H / Math.ceil(n / c));
    if (s > best.s) best = { c, s };
  }
  const { c, s } = best;
  const r = Math.ceil(n / c);
  const ox = REV.x + 9 + (W - c * s) / 2;
  const oy = REV.y + 9 + (H - r * s) / 2;
  const gap = Math.min(3, s * 0.14);
  return Array.from({ length: n }, (_, i) => ({
    x: ox + (i % c) * s + gap / 2,
    y: oy + Math.floor(i / c) * s + gap / 2,
    s: s - gap,
    rx: Math.min(3, s * 0.18),
  }));
}

function sentence(mode: Mode, n: number) {
  if (mode === "after")
    return "Each laptop checks its own camera and sends a flag only when something looks wrong. The server passes video along unopened, so 200 students cost it about what 5 did.";
  if (n > CAP)
    return "Past five, frames arrive faster than the server can open them. The pile at its door only grows, and a flag waits behind all of it.";
  if (n === CAP) return "Five students, and the server is already at 100%.";
  return "Every laptop sends its whole video, and the server opens each frame to check it. Slide the students up.";
}

/**
 * "Run an exam": the case study's diagram, made playable. Pick a design, slide the class size,
 * click a laptop to flag that student, and watch where the work piles up.
 */
export function RunAnExam() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("before");
  const [n, setN] = useState(3);
  const tiles = useMemo(() => tileGrid(n), [n]);

  const svgRef = useRef<SVGSVGElement>(null);
  const pkRef = useRef<SVGGElement>(null);
  const laneRef = useRef<SVGPathElement>(null);
  const outRef = useRef<SVGPathElement>(null);
  const linkRefs = useRef<(SVGPathElement | null)[]>([]);
  const heapRefs = useRef<(SVGRectElement | null)[]>([]);
  const heapTxt = useRef<SVGTextElement>(null);
  const heapTxt2 = useRef<SVGTextElement>(null);
  const flyerRef = useRef<SVGGElement>(null);
  const tilesRef = useRef<SVGGElement>(null);
  const whoRefs = useRef<(SVGGElement | null)[]>([]);
  const flagRefs = useRef<(SVGGElement | null)[]>([]);
  const raiseRef = useRef<(k: number) => void>(() => {});

  const before = mode === "before";
  const over = before && n > CAP;
  const full = before && n >= CAP;
  const load = before ? Math.min(100, (n / CAP) * 100) : 30;
  const loadColor = full ? "var(--danger)" : before ? "var(--ink-3)" : "var(--ok)";
  const active = Math.min(5, n);
  const crowd = n - 4;

  // The moving parts (video packets, the backlog, the flag) run outside React, one loop per mode and class size.
  useEffect(() => {
    const svg = svgRef.current;
    const pk = pkRef.current;
    const lane = laneRef.current;
    const out = outRef.current;
    const flyer = flyerRef.current;
    if (!svg || !pk || !lane || !out || !flyer) return;
    const links = linkRefs.current;
    const heapCells = heapRefs.current;
    const heapLabel = heapTxt.current;
    const heapLabel2 = heapTxt2.current;
    const tileEls = Array.from(tilesRef.current?.children ?? []) as SVGRectElement[];
    const isBefore = mode === "before";

    type Packet = { k: number; t: number; leg: number; e: SVGRectElement; done?: boolean };
    type Flight = { k: number; i: number; t: number; leg: number };
    const S = {
      queue: 0,
      served: 0,
      spawn: 0,
      flagAt: -1,
      flagSlot: -1,
      flagStudent: -1,
      packets: [] as Packet[],
      fly: null as Flight | null,
      lit: -1,
      litK: 0,
      allK: 0,
      looking: new Map<number, number>(),
    };

    const pathFor = (leg: number, k: number) => (leg === 0 ? links[k] : leg === 1 ? lane : out);
    const at = (path: SVGPathElement | null | undefined, t: number) =>
      path ? path.getPointAtLength(Math.max(0, Math.min(1, t)) * path.getTotalLength()) : { x: 0, y: 0 };
    const studentFromSlot = (k: number) => (n <= 5 || k < 4 ? k : 4 + Math.floor(Math.random() * (n - 4)));
    const setLook = (k: number, on: boolean) => {
      const who = whoRefs.current[k];
      const flag = flagRefs.current[k];
      if (who) who.style.transform = on ? "translateX(5px) rotate(14deg)" : "";
      if (flag) flag.style.opacity = on ? "1" : "0";
    };
    const paintTiles = () => {
      tileEls.forEach((t, i) => {
        const k = Math.max(i === S.lit ? S.litK : 0, S.allK * (i === S.lit ? 1 : 0.55));
        t.style.fill = k > 0.02 ? `color-mix(in srgb, var(--signal) ${Math.round(k * 55)}%, var(--paper-soft))` : "";
      });
    };

    raiseRef.current = (k: number) => {
      if (S.fly || S.flagAt >= 0) return; // one flag at a time keeps it readable
      const i = studentFromSlot(k);
      S.looking.set(k, 2.2);
      setLook(k, true);
      if (reduce) {
        // no travel with reduced motion: the result, straight away (a stalled flag never arrives)
        if (!(isBefore && n > CAP)) {
          S.lit = i;
          if (isBefore) S.allK = 1;
          else S.litK = 1;
          paintTiles();
          if (!running) start();
        }
        return;
      }
      if (isBefore) {
        S.flagAt = S.queue; // the flagged frame joins the back of the line
        S.queue += 1;
        S.flagSlot = k;
        S.flagStudent = i;
      } else S.fly = { k, i, t: 0, leg: 0 };
      if (!running) start();
    };

    function step(dt: number) {
      if (!reduce) {
        S.spawn += dt * Math.min(16, n * (isBefore ? 1.1 : 0.6));
        while (S.spawn >= 1) {
          S.spawn -= 1;
          const r = Math.random() * n;
          const k = n <= 5 || r < 4 ? Math.floor(r) : 4;
          const e = document.createElementNS(SVG_NS, "rect");
          const w = isBefore ? 12 : 8;
          const h = isBefore ? 7 : 5;
          e.setAttribute("width", String(w));
          e.setAttribute("height", String(h));
          e.setAttribute("x", String(-w / 2));
          e.setAttribute("y", String(-h / 2));
          e.setAttribute("rx", "2");
          e.setAttribute("fill", isBefore ? (n > CAP ? "var(--danger)" : "var(--ink)") : "var(--signal)");
          pk!.appendChild(e);
          S.packets.push({ k, t: 0, leg: 0, e });
        }
      }
      for (const p of S.packets) {
        p.t += dt / (isBefore ? 1.1 : p.leg === 1 ? 0.25 : 0.9);
        if (p.t >= 1) {
          if (isBefore) {
            p.done = true;
            S.queue += 1;
          } else if (p.leg < 2) {
            p.leg += 1;
            p.t = 0;
          } else p.done = true;
        }
        if (p.done) {
          p.e.remove();
          continue;
        }
        const q = at(pathFor(p.leg, p.k), p.t);
        p.e.setAttribute("transform", `translate(${q.x} ${q.y})`);
      }
      S.packets = S.packets.filter((p) => !p.done);

      // first design: the server opens five students' worth of frames per second
      if (isBefore) {
        S.served = Math.min(2, S.served + dt * CAP * 1.1);
        while (S.served >= 1 && S.queue > 0) {
          S.served -= 1;
          S.queue -= 1;
          if (S.flagAt >= 0 && --S.flagAt < 0) S.fly = { k: S.flagSlot, i: S.flagStudent, t: 0, leg: 2 };
        }
      }

      // the flag: laptop → server → screen in the final design; server → screen once it's finally opened in the first
      if (S.fly) {
        const F = S.fly;
        const share = isBefore ? 1 : F.leg === 2 ? 0.6 : 0.2;
        F.t += dt / ((isBefore ? 0.82 : 0.11) * SLOW * share);
        if (F.t >= 1) {
          if (F.leg < 2) {
            F.leg += 1;
            F.t = 0;
          } else {
            S.lit = F.i;
            if (isBefore) S.allK = 1;
            else S.litK = 1;
            S.fly = null;
          }
        }
        if (S.fly) {
          const q = at(pathFor(F.leg, F.k), F.t);
          flyer!.style.opacity = "1";
          flyer!.setAttribute("transform", `translate(${q.x} ${q.y - 10})`);
        } else flyer!.style.opacity = "0";
      }

      S.litK = Math.max(0, S.litK - dt * 0.4);
      S.allK = Math.max(0, S.allK - dt * 0.5);
      paintTiles();

      // the pile at the door, with the flagged frame shown where it waits
      const shown = Math.min(HEAP, S.queue);
      heapCells.forEach((c, k) => {
        if (!c) return;
        c.style.opacity = isBefore && k < shown ? "1" : "0";
        c.setAttribute("fill", S.flagAt >= 0 && k === Math.min(S.flagAt, HEAP - 1) ? "var(--signal)" : "var(--ink-4)");
      });
      if (heapLabel) heapLabel.textContent = isBefore && S.queue > 6 ? `${S.queue} frames waiting` : "";
      if (heapLabel2)
        heapLabel2.textContent = isBefore && S.queue > 6 && S.flagAt >= 0 ? `the flag is ${S.flagAt + 1} back` : "";

      // students look back once their flag has landed
      for (const [k, v] of S.looking) {
        const left = v - dt;
        const held = (S.flagAt >= 0 && S.flagSlot === k) || (S.fly !== null && S.fly.k === k);
        if (left <= 0 && !held) {
          S.looking.delete(k);
          setLook(k, false);
        } else S.looking.set(k, Math.max(0, left));
      }
    }

    let running = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    const idle = () => reduce && S.looking.size === 0 && S.litK === 0 && S.allK === 0;
    const loop = (now: number) => {
      if (!running) return;
      step(Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!visible || idle()) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
    // only animate while the drawing is on screen; with reduced motion, only while a flag is showing
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduce) start();
    });
    io.observe(svg);

    return () => {
      io.disconnect();
      running = false;
      cancelAnimationFrame(raf);
      S.packets.forEach((p) => p.e.remove());
      for (const k of S.looking.keys()) setLook(k, false);
      tileEls.forEach((t) => (t.style.fill = ""));
      heapCells.forEach((c) => c && (c.style.opacity = "0"));
      if (heapLabel) heapLabel.textContent = "";
      if (heapLabel2) heapLabel2.textContent = "";
      flyer.style.opacity = "0";
      raiseRef.current = () => {};
    };
  }, [mode, n, reduce]);

  const onLapKey = (k: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      raiseRef.current(k);
    }
  };

  return (
    <div className="mt-6 rounded-[22px] border border-line bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-1 pb-4">
        <div role="group" aria-label="Design" className="flex gap-5">
          {(["before", "after"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "border-b-2 border-transparent py-1 text-[15px] font-medium transition-colors duration-300 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                mode === m ? (m === "before" ? "border-danger text-ink" : "border-ok text-ink") : "text-ink-4 hover:text-ink",
              )}
            >
              {m === "before" ? "First design" : "Final design"}
            </button>
          ))}
        </div>
        <div className="flex min-w-[220px] flex-[1_1_240px] items-center gap-3">
          <label htmlFor="exam-students" className="font-mono text-[14px] whitespace-nowrap text-ink-3">
            Students
          </label>
          <input
            id="exam-students"
            type="range"
            min={1}
            max={200}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            aria-describedby="exam-line"
            className="exam-range flex-1"
          />
          <output htmlFor="exam-students" className="min-w-[3.2ch] text-right font-mono text-[15px] font-medium text-ink">
            {n}
          </output>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-paper p-1.5 md:p-2">
        <svg ref={svgRef} viewBox="0 0 680 330" className="block h-auto w-full overflow-visible" role="img" aria-labelledby="exam-line">
          <defs>
            <filter id="rx-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#121110" floodOpacity="0.10" />
            </filter>
          </defs>

          {/* laptop → server links; the crowd's link thickens as the room fills */}
          {SLOTS.map((y, k) => {
            const on = k < active;
            const stack = n > 5 && k === 4;
            return (
              <path
                key={k}
                ref={(e) => {
                  linkRefs.current[k] = e;
                }}
                d={link(y)}
                fill="none"
                strokeLinecap="round"
                stroke={over ? "var(--danger)" : before ? "var(--ink-2)" : "var(--ink-3)"}
                style={{
                  strokeWidth: (before ? 4.5 : 1.6) * (stack ? Math.min(2.6, 1 + crowd / 40) : 1),
                  opacity: on ? (before ? 0.35 : 0.55) : 0.1,
                  transition: "stroke .4s, stroke-width .4s, opacity .4s",
                }}
              />
            );
          })}
          <path
            ref={outRef}
            d={OUT}
            fill="none"
            strokeWidth="1.8"
            strokeLinecap="round"
            stroke={before ? "var(--ink-4)" : "var(--ok)"}
            strokeDasharray={before ? "4 6" : "0"}
          />

          {/* the pile of frames at the server's door (first design) */}
          <g aria-hidden>
            {Array.from({ length: HEAP }, (_, k) => (
              <rect
                key={k}
                ref={(e) => {
                  heapRefs.current[k] = e;
                }}
                x={SV.x - 16 - Math.floor(k / 12) * 8}
                y={SV.y + SV.h - 10 - (k % 12) * 9}
                width="6"
                height="7"
                rx="1.5"
                fill="var(--ink-4)"
                style={{ opacity: 0 }}
              />
            ))}
          </g>

          <g ref={pkRef} aria-hidden />

          {/* laptops; the fifth becomes a stack once there are more than five students */}
          {SLOTS.map((y, k) => {
            const on = k < active;
            const stack = n > 5 && k === 4;
            return (
              <g
                key={k}
                transform={`translate(40 ${y - 20})`}
                role="button"
                tabIndex={on ? 0 : -1}
                aria-label={stack ? `${crowd} more students. Make one look away` : `Student ${k + 1}. Make them look away`}
                onClick={() => raiseRef.current(k)}
                onKeyDown={onLapKey(k)}
                className="group cursor-pointer outline-none"
                style={{ opacity: on ? 1 : 0.2, pointerEvents: on ? undefined : "none", transition: "opacity .4s" }}
              >
                {[12, 6].map((d, j) => (
                  <rect
                    key={d}
                    x={d}
                    y={-d}
                    width="72"
                    height="40"
                    rx="5"
                    fill="var(--card)"
                    stroke="var(--line-strong)"
                    strokeWidth="1.4"
                    style={{ opacity: stack ? 1 - j * 0.25 : 0 }}
                  />
                ))}
                <rect
                  width="72"
                  height="40"
                  rx="5"
                  fill="var(--card)"
                  stroke="var(--ink-2)"
                  strokeWidth="1.6"
                  filter="url(#rx-soft)"
                  className="transition-[stroke] group-hover:stroke-accent group-focus-visible:stroke-accent"
                />
                <rect x="5" y="5" width="62" height="30" rx="2.5" fill="var(--paper-soft)" />
                <g
                  ref={(e) => {
                    whoRefs.current[k] = e;
                  }}
                  style={{
                    opacity: stack ? 0 : 1,
                    transformOrigin: "36px 30px",
                    transition: "transform .35s cubic-bezier(.34,1.56,.64,1)",
                  }}
                >
                  <circle cx="36" cy="16" r="5" fill="none" stroke="var(--ink-3)" strokeWidth="1.3" />
                  <path d="M26 30 q10 -9 20 0" fill="none" stroke="var(--ink-3)" strokeWidth="1.3" />
                </g>
                {stack && (
                  <text x="36" y="25" textAnchor="middle" fontSize="13" className="font-mono" fill="var(--ink-2)">
                    +{crowd}
                  </text>
                )}
                <path d="M-6 44 H78" stroke="var(--ink-2)" strokeWidth="2.4" strokeLinecap="round" />
                {/* final design: the laptop checks its own camera */}
                <g style={{ opacity: !before && on ? 1 : 0, transition: "opacity .3s" }}>
                  <rect x="62" y="-8" width="20" height="20" rx="6" fill="var(--ok)" />
                  <path d="M67 2 l3.5 3.5 6.5 -7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                <g
                  ref={(e) => {
                    flagRefs.current[k] = e;
                  }}
                  style={{ opacity: 0, transition: "opacity .25s" }}
                >
                  <path d="M-2 -16 v18" stroke="var(--ink-2)" strokeWidth="1.4" strokeLinecap="round" />
                  <path d="M-2 -16 h13 l-3.5 4.5 l3.5 4.5 h-13 z" fill="var(--signal)" />
                </g>
              </g>
            );
          })}

          {/* server */}
          <g
            className={over && !reduce ? "ef-shake" : undefined}
            style={{ transformOrigin: `${SV.x + SV.w / 2}px ${MIDY}px` }}
          >
            <rect
              x={SV.x}
              y={SV.y}
              width={SV.w}
              height={SV.h}
              rx="14"
              fill="var(--card)"
              stroke={full ? "var(--danger)" : "var(--ink-2)"}
              strokeWidth="1.8"
              filter="url(#rx-soft)"
              style={{ transition: "stroke .4s" }}
            />
            {[0, 1, 2].map((r) => (
              <g key={r}>
                <rect x={SV.x + 14} y={SV.y + 16 + r * 30} width={SV.w - 28} height="20" rx="4" fill="var(--paper-soft)" />
                <rect
                  x={SV.x + 22}
                  y={SV.y + 24 + r * 30}
                  width="18"
                  height="4"
                  rx="2"
                  fill={full ? "var(--danger)" : "var(--ink-4)"}
                  style={{ transition: "fill .4s" }}
                />
              </g>
            ))}
            {/* the lane video takes once the server stops opening it */}
            <path
              ref={laneRef}
              d={LANE}
              stroke="var(--signal)"
              strokeWidth="2"
              strokeDasharray="5 5"
              style={{ opacity: before ? 0 : 1, transition: "opacity .5s" }}
            />
          </g>

          {/* load gauge */}
          <g transform={`translate(${SV.x + SV.w / 2} ${SV.y - 22})`}>
            <path d="M-46 0 A46 46 0 0 1 46 0" fill="none" stroke="var(--line)" strokeWidth="7" strokeLinecap="round" />
            <path
              d="M-46 0 A46 46 0 0 1 46 0"
              fill="none"
              stroke={loadColor}
              strokeWidth="7"
              strokeLinecap="round"
              pathLength={100}
              style={{ strokeDasharray: `${load} 100`, transition: "stroke-dasharray .9s cubic-bezier(.16,1,.3,1), stroke .5s" }}
            />
            <text y="-8" textAnchor="middle" fontSize="14" className="font-mono" fill={loadColor} style={{ transition: "fill .5s" }}>
              {before ? `${Math.round(load)}%` : "steady"}
            </text>
          </g>

          {/* notes under the server; on phones they move to the line under the drawing */}
          <g className="font-mono max-sm:hidden" fontSize="12.5" textAnchor="middle">
            <text x={SV.x + SV.w / 2} y={SV.y + SV.h + 22} fill="var(--ink-3)">
              {before ? "opens every frame" : "passes video along unopened"}
            </text>
            <text ref={heapTxt} x={SV.x + SV.w / 2} y={SV.y + SV.h + 42} fill="var(--danger)" />
            <text ref={heapTxt2} x={SV.x + SV.w / 2} y={SV.y + SV.h + 60} fill="var(--danger)" />
          </g>

          {/* reviewer's screen: one tile per student */}
          <rect x={REV.x} y={REV.y} width={REV.w} height={REV.h} rx="8" fill="var(--card)" stroke="var(--ink-2)" strokeWidth="1.6" filter="url(#rx-soft)" />
          <path d={`M${REV.x + REV.w / 2 - 16} ${REV.y + REV.h + 12} h32`} stroke="var(--ink-2)" strokeWidth="2.4" strokeLinecap="round" />
          <g ref={tilesRef}>
            {tiles.map((t, i) => (
              <rect key={i} x={t.x} y={t.y} width={t.s} height={t.s} rx={t.rx} fill="var(--paper-soft)" />
            ))}
          </g>
          <g className="font-mono max-sm:hidden" fontSize="12.5" textAnchor="middle">
            <text x={REV.x + REV.w / 2} y={REV.y + REV.h + 38} fill={over ? "var(--danger)" : before ? "var(--ink-3)" : "var(--ok)"}>
              {before ? (over ? "flags stall" : "flag in 820ms") : "flag in 110ms"}
            </text>
            <text x={REV.x + REV.w / 2} y={REV.y + REV.h + 56} fill="var(--ink-3)">
              {before ? (n > 1 ? `then all ${n} tiles redraw` : "then the screen redraws") : "only its own tile redraws"}
            </text>
          </g>

          {/* the flag on its way */}
          <g ref={flyerRef} style={{ opacity: 0 }} aria-hidden>
            <path d="M-1 -9 v12" stroke="var(--ink-2)" strokeWidth="1.3" />
            <path d="M-1 -9 h10 l-3 3.5 l3 3.5 h-10 z" fill="var(--signal)" />
          </g>
        </svg>
      </div>

      <p className="mx-1 mt-2.5 font-mono text-[13px] leading-normal text-ink-3 sm:hidden">
        {before
          ? `Server ${Math.round(load)}% · ${over ? "flags stall" : "flag in 820ms"} · ${n} tile${n > 1 ? "s" : ""} redraw per flag`
          : "Server steady · flag in 110ms · 1 tile redraws per flag"}
      </p>
      <p id="exam-line" aria-live="polite" className="mx-1 mt-3.5 min-h-[3.1em] text-[16px] leading-[1.55] text-ink-2">
        {sentence(mode, n)}
      </p>
      <p className="mx-1 mt-1.5 font-mono text-[13px] text-ink-4">Click or tap a laptop to make that student look away.</p>
    </div>
  );
}

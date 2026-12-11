"use client";

import { useSyncExternalStore } from "react";

export type ExamState = "plan" | "five" | "fix";

const RM = "(prefers-reduced-motion: reduce)";
const sub = (cb: () => void) => {
  const m = window.matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export function useReducedMotion() {
  return useSyncExternalStore(sub, () => window.matchMedia(RM).matches, () => true);
}

const LAPTOPS = [44, 100, 156, 212, 268];
const SERVER = { x: 300, y: 98, w: 104, h: 112 };
const REVIEW = { x: 536, y: 118, w: 108, h: 72 };

function link(y: number) {
  const x1 = 118;
  const y1 = y;
  const x2 = SERVER.x;
  const y2 = SERVER.y + SERVER.h / 2;
  return `M${x1} ${y1} C ${x1 + 90} ${y1}, ${x2 - 90} ${y2}, ${x2} ${y2}`;
}
const OUT = `M${SERVER.x + SERVER.w} ${SERVER.y + SERVER.h / 2} C ${SERVER.x + SERVER.w + 60} ${SERVER.y + SERVER.h / 2}, ${REVIEW.x - 60} ${REVIEW.y + REVIEW.h / 2}, ${REVIEW.x} ${REVIEW.y + REVIEW.h / 2}`;

/**
 * Students' laptops → server → reviewer, drawn as one smooth diagram.
 *   plan  one laptop, full video to the server, which checks every frame
 *   five  five laptops, heavy red links, server shakes, gauge pinned
 *   fix   laptops check themselves (tick badges), light links, video passes
 *         straight through the server, gauge steady
 * Packets ride the links (SVG animateMotion); none with reduced motion.
 */
export function ExamFlow({ state, className }: { state: ExamState; className?: string }) {
  const reduce = useReducedMotion();
  const active = state === "plan" ? 1 : 5;
  const bad = state === "five";
  const fix = state === "fix";
  const load = state === "plan" ? 22 : bad ? 100 : 30;
  const loadColor = bad ? "var(--danger)" : fix ? "var(--ok)" : "var(--ink-3)";
  const linkColor = bad ? "var(--danger)" : fix ? "var(--ink-3)" : "var(--ink-2)";
  const linkWidth = fix ? 1.6 : 4.5;
  const speed = bad ? 3.2 : fix ? 1.1 : 1.6;

  return (
    <svg viewBox="0 0 680 310" className={className} role="img" aria-label={label(state)}>
      <defs>
        {LAPTOPS.map((y, i) => (
          <path key={i} id={`ef-l${i}`} d={link(y)} />
        ))}
        <path id="ef-out" d={OUT} />
        <filter id="ef-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#121110" floodOpacity="0.10" />
        </filter>
      </defs>

      {/* links laptop → server */}
      {LAPTOPS.map((y, i) => {
        const on = i < active;
        return (
          <g key={i} style={{ opacity: on ? 1 : 0.12, transition: "opacity .5s" }}>
            <path
              d={link(y)}
              fill="none"
              stroke={linkColor}
              strokeLinecap="round"
              style={{ strokeWidth: linkWidth, transition: "stroke .5s, stroke-width .5s" }}
              opacity={fix ? 0.55 : 0.35}
            />
            {on && !reduce && (
              <rect width={fix ? 8 : 14} height={fix ? 5 : 8} rx={2} x={fix ? -4 : -7} y={fix ? -2.5 : -4} fill={bad ? "var(--danger)" : fix ? "var(--signal)" : "var(--ink)"}>
                <animateMotion dur={`${speed}s`} begin={`${i * 0.23}s`} repeatCount="indefinite" rotate="auto">
                  <mpath href={`#ef-l${i}`} />
                </animateMotion>
              </rect>
            )}
          </g>
        );
      })}

      {/* laptops */}
      {LAPTOPS.map((y, i) => {
        const on = i < active;
        return (
          <g key={i} transform={`translate(40 ${y - 20})`} style={{ opacity: on ? 1 : 0.22, transition: "opacity .5s" }}>
            <rect width="72" height="40" rx="5" fill="var(--card)" stroke="var(--ink-2)" strokeWidth="1.6" filter="url(#ef-soft)" />
            <rect x="5" y="5" width="62" height="30" rx="2.5" fill="var(--paper-soft)" />
            <circle cx="36" cy="16" r="5" fill="none" stroke="var(--ink-3)" strokeWidth="1.3" />
            <path d="M26 30 q10 -9 20 0" fill="none" stroke="var(--ink-3)" strokeWidth="1.3" />
            <path d="M-6 44 H78" stroke="var(--ink-2)" strokeWidth="2.4" strokeLinecap="round" />
            {/* tick badge: this laptop checks its own camera */}
            <g style={{ opacity: fix && on ? 1 : 0, transform: `scale(${fix && on ? 1 : 0.4})`, transformOrigin: "74px 2px", transition: "opacity .35s, transform .45s cubic-bezier(.34,1.56,.64,1)", transitionDelay: `${i * 60}ms` }}>
              <rect x="62" y="-8" width="20" height="20" rx="6" fill="var(--ok)" />
              <path d="M67 2 l3.5 3.5 6.5 -7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        );
      })}
      {fix && (
        <text x="76" y="306" textAnchor="middle" className="fill-ink-3 font-mono" fontSize="13">200+ in total</text>
      )}

      {/* server */}
      <g className={bad && !reduce ? "ef-shake" : undefined} style={{ transformOrigin: `${SERVER.x + SERVER.w / 2}px ${SERVER.y + SERVER.h / 2}px` }}>
        <rect x={SERVER.x} y={SERVER.y} width={SERVER.w} height={SERVER.h} rx="14" fill="var(--card)" stroke={bad ? "var(--danger)" : "var(--ink-2)"} strokeWidth="1.8" filter="url(#ef-soft)" style={{ transition: "stroke .4s" }} />
        {[0, 1, 2].map((r) => (
          <g key={r}>
            <rect x={SERVER.x + 14} y={SERVER.y + 16 + r * 30} width={SERVER.w - 28} height="20" rx="4" fill="var(--paper-soft)" />
            <rect x={SERVER.x + 22} y={SERVER.y + 24 + r * 30} width="18" height="4" rx="2" fill={bad ? "var(--danger)" : "var(--ink-4)"} style={{ transition: "fill .4s" }}>
              {bad && !reduce && <animate attributeName="opacity" values="1;.2;1" dur=".5s" begin={`${r * 0.15}s`} repeatCount="indefinite" />}
            </rect>
          </g>
        ))}
        {/* pass-through lane once the server stops opening video */}
        <path d={`M${SERVER.x - 2} ${SERVER.y + SERVER.h / 2} H${SERVER.x + SERVER.w + 2}`} stroke="var(--signal)" strokeWidth="2" strokeDasharray="5 5" style={{ opacity: fix ? 1 : 0, transition: "opacity .5s" }} />
      </g>

      {/* load gauge */}
      <g transform={`translate(${SERVER.x + SERVER.w / 2} ${SERVER.y - 22})`}>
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
          {bad ? "100%" : fix ? "steady" : "fine"}
        </text>
      </g>

      {/* server → reviewer */}
      <path d={OUT} fill="none" stroke={fix ? "var(--ok)" : "var(--ink-4)"} strokeWidth="1.8" strokeLinecap="round" strokeDasharray={fix ? "0" : "4 6"} style={{ transition: "stroke .5s" }} />
      {!reduce && (
        <rect width="10" height="6" rx="2" x="-5" y="-3" fill={fix ? "var(--ok)" : "var(--ink-4)"}>
          <animateMotion dur={fix ? "0.9s" : "2.6s"} repeatCount="indefinite" rotate="auto">
            <mpath href="#ef-out" />
          </animateMotion>
        </rect>
      )}

      {/* reviewer screen */}
      <g>
        <rect x={REVIEW.x} y={REVIEW.y} width={REVIEW.w} height={REVIEW.h} rx="8" fill="var(--card)" stroke="var(--ink-2)" strokeWidth="1.6" filter="url(#ef-soft)" />
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <rect key={k} x={REVIEW.x + 10 + (k % 3) * 30} y={REVIEW.y + 10 + Math.floor(k / 3) * 27} width="26" height="22" rx="3" fill={fix && k === 1 ? "var(--signal-dim)" : "var(--paper-soft)"} stroke={fix && k === 1 ? "var(--signal)" : "none"} style={{ transition: "fill .4s" }} />
        ))}
        <path d={`M${REVIEW.x + 40} ${REVIEW.y + REVIEW.h + 12} h28`} stroke="var(--ink-2)" strokeWidth="2.4" strokeLinecap="round" />
        <text x={REVIEW.x + REVIEW.w / 2} y={REVIEW.y + REVIEW.h + 36} textAnchor="middle" fontSize="14" className="font-mono" fill={bad ? "var(--danger)" : fix ? "var(--ok)" : "var(--ink-3)"}>
          {fix ? "alert in 110ms" : bad ? "alerts stall" : "alert in 820ms"}
        </text>
      </g>
    </svg>
  );
}

function label(s: ExamState) {
  if (s === "plan") return "One student laptop sends full video to the server, which checks every frame. Server load is fine.";
  if (s === "five") return "Five laptops send full video. The server is at 100% and alerts stall.";
  return "Each laptop checks its own camera and sends small alerts. Video passes through the server unopened. Load is steady and alerts reach the reviewer in 110ms.";
}

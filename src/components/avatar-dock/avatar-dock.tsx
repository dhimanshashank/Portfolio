"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import type * as THREE_NS from "three";
import type { Avatar, AvatarClip, AvatarExpr } from "./avatar-rig";
import { AVATAR_REACT_EVENT, type AvatarReactionDetail } from "@/lib/avatar-events";
import { AVATAR_ASSETS, STAGE_CAMERA, WORLD_COVER, WORLD_PRELOAD } from "@/lib/world";
import s from "./avatar-dock.module.css";

/**
 * <AvatarDock> — the heavy half. Loaded by <AvatarDockMount> only once the
 * page is idle, so three.js and the 2.8 MB rig never touch first paint.
 *
 * He peeks up from the bottom edge, rises, waves and talks (lip-synced)
 * through a short script that ends on one question. Left alone he sinks back
 * to a peeking face.
 *
 * "Explore in 3D" never leaves the page: the world loads in a full-screen
 * frame underneath while he cheers. A watercolour wash of the island painting
 * spreads out from behind him over the site; he turns and walks into the
 * painting as it slowly pushes in. When the world is ready, clouds roll in,
 * the painting is swapped for the live 3D world behind them, and they part on
 * him standing at the gate. Back (or the world's "Classic site") closes it.
 */

type Mode = "hidden" | "dismissed" | "peek" | "full" | "travel" | "away";
type Activity = "stand" | "code";
/** `*bold*` and `_accent_` are the only markup. */
type Line = { text: string; clip?: AvatarClip; expr: AvatarExpr; hold?: number; ask?: boolean };
type Pt = [number, number];

const HOOD_PALETTE = ["Cream", "Navy", "Teal", "Terracotta", "Mustard", "Sage"] as const;
const CHEER_QUIPS = [
  "Build green, *ship it.*",
  "Zero N+1 queries *today.*",
  "200+ students, *zero sweat.*",
  "Drag me to spin *360°* — or hit 3D.",
] as const;

const ASK: Line = { text: "Want to explore my story _in 3D?_", clip: "wave", expr: "happy", ask: true };

type RouteTheme = {
  hood: string;
  jeans: string;
  shoes: string;
  accessory: "Headphones" | "Glasses" | null;
  ask: Line;
};

function getRouteTheme(pathname: string | null): RouteTheme {
  const p = pathname ?? "/";
  if (p.startsWith("/work/proctoring-system")) {
    return {
      hood: "Navy",
      jeans: "Charcoal",
      shoes: "Clay",
      accessory: "Headphones",
      ask: { text: "This one broke at *5 students* before holding 200+. Ring the exam bell _in 3D?_", clip: "wave", expr: "happy", ask: true },
    };
  }
  if (p.startsWith("/work/messaging-system")) {
    return {
      hood: "Teal",
      jeans: "Charcoal",
      shoes: "White",
      accessory: "Headphones",
      ask: { text: "Redis presence and *−70%* reply time. Visit the Post Office _in 3D?_", clip: "wave", expr: "happy", ask: true },
    };
  }
  if (p.startsWith("/work/ai-features")) {
    return {
      hood: "Terracotta",
      jeans: "Charcoal",
      shoes: "White",
      accessory: "Glasses",
      ask: { text: "Three AI features with hard budgets. Switch the model off _in 3D?_", clip: "wave", expr: "happy", ask: true },
    };
  }
  if (p.startsWith("/work/tracklane")) {
    return {
      hood: "Mustard",
      jeans: "Indigo",
      shoes: "White",
      accessory: "Glasses",
      ask: { text: "TrackLane is *live* as an early version. Walk the rest of my story _in 3D?_", clip: "wave", expr: "happy", ask: true },
    };
  }
  if (p.startsWith("/writing")) {
    return {
      hood: "Sage",
      jeans: "Charcoal",
      shoes: "White",
      accessory: "Glasses",
      ask: { text: "Three real outages, zero sugar-coating. Need a scenic break _in 3D?_", clip: "wave", expr: "content", ask: true },
    };
  }
  if (p.startsWith("/work") || p.startsWith("/for/") || p.startsWith("/resume")) {
    return {
      hood: "Navy",
      jeans: "Indigo",
      shoes: "White",
      accessory: null,
      ask: { text: "Want the walkable tour of these systems _in 3D?_", clip: "wave", expr: "happy", ask: true },
    };
  }
  return {
    hood: "Cream",
    jeans: "Charcoal",
    shoes: "White",
    accessory: null,
    ask: ASK,
  };
}

function applyRouteTheme(av: Avatar, theme: RouteTheme) {
  av.setLook({ hood: theme.hood, jeans: theme.jeans, shoes: theme.shoes });
  if (av.props.Headphones) av.props.Headphones.on = theme.accessory === "Headphones";
  if (av.props.Glasses) av.props.Glasses.on = theme.accessory === "Glasses";
}
const FIRST: Line[] = [
  { text: "Hi, I’m *Shashank.*", clip: "wave", expr: "happy", hold: 2.3 },
  { text: "You’re reading the short version.", expr: "content", hold: 2.5 },
  {
    text: "The long one is a tiny world you can walk: two islands, nine stops and three systems you can run yourself.",
    expr: "thinking",
    hold: 4.6,
  },
  ASK,
];
const RETURNING: Line[] = [{ text: "Back again? The islands are still lit.", expr: "happy", hold: 2.7 }, ASK];
const GO: Line = { text: "Yes! Come on, follow me.", expr: "laugh" };

/** Left alone after the question, he sinks back to a peeking face. */
const IDLE_MS = 9000;
const KEY = "avatar-dock:v1";
const HASH = "#3d";

type Store = { seen?: number; dismissed?: number };
const readStore = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Store;
  } catch {
    return {};
  }
};
const writeStore = (v: Store) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {}
};
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const plain = (t: string) => t.replace(/[*_]/g, "");

/** Camera framings. `full` is shared with the world's cover stage. */
type Frame = { fov: number; pos: readonly number[]; look: readonly number[]; rotY: number };
const FRAMES: Record<"full" | "peek" | "sit" | "travel", Frame> = {
  full: STAGE_CAMERA,
  // head and collar, filling the strip that shows above the screen edge
  peek: { fov: 22, pos: [0.04, 0.874, 4.83], look: [0.02, 0.844, 0], rotY: -0.14 }, // head to mid-chest in the top --peek px
  // seated on his crate with coffee mug or laptop framed cleanly inside the stage
  sit: { fov: 29, pos: [0.12, 0.82, 4.35], look: [0, 0.68, 0], rotY: -0.26 },
  // walking away from us into the painting, three-quarter back
  travel: { ...STAGE_CAMERA, rotY: 2.7 },
};

const SESSION_HIDDEN_KEY = "avatar-dock:hidden";
const isSessionHidden = () => {
  try {
    return sessionStorage.getItem(SESSION_HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
};
const setSessionHidden = () => {
  try {
    sessionStorage.setItem(SESSION_HIDDEN_KEY, "1");
  } catch {}
};

const TRIP_ART = {
  wash: "/avatar/trip/wash.webp?v=2",
  bank: "/avatar/trip/cloud-bank.webp?v=2",
  puff: "/avatar/trip/cloud-puff.webp?v=2",
  wisp: "/avatar/trip/cloud-wisp.webp?v=2",
};

/** Where he starts walking from: front and centre, feet near the bottom. */
function walkStart(vw: number, vh: number) {
  const w = Math.round(vw > 760 ? Math.min(360, (vh * 0.62) / 1.25) : Math.min(vw * 0.64, 280));
  const h = w * 1.25;
  return { x: (vw - w) / 2, y: vh - h * 1.02, w, h };
}

/** Words that fade in one after another; markup becomes <b>/<em>. */
function Words({ text }: { text: string }) {
  let i = 0;
  return (
    <>
      {text.split(/(\*[^*]+\*|_[^_]+_)/).map((part, pi) => {
        if (!part) return null;
        const Tag = part[0] === "*" ? "b" : part[0] === "_" ? "em" : null;
        const body = Tag ? part.slice(1, -1) : part;
        const words = body.split(/(?<=\s)/).map((w) => (
          <span key={i} className={s.w} style={{ "--i": i++ } as CSSProperties}>
            {w}
          </span>
        ));
        return Tag ? <Tag key={pi}>{words}</Tag> : <span key={pi}>{words}</span>;
      })}
    </>
  );
}

export default function AvatarDock({ href }: { href: string }) {
  const pathname = usePathname();
  const routeThemeRef = useRef<RouteTheme>(getRouteTheme(pathname));
  const stageRef = useRef<HTMLButtonElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const avRef = useRef<Avatar | null>(null);
  const projRef = useRef<(() => { feet: Pt; head: Pt }) | null>(null);
  const runRef = useRef(0);
  const busyRef = useRef(false);
  const gestureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverRef = useRef(false);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.5, active: false });
  const dragSpinRef = useRef<{ active: boolean; pointerId: number | null; startX: number; lastX: number; moved: number; angle: number }>({
    active: false,
    pointerId: null,
    startX: 0,
    lastX: 0,
    moved: 0,
    angle: 0,
  });
  const suppressClickRef = useRef(false);
  const scrollTiltRef = useRef(0);
  const lastActivityRef = useRef(0);
  const sleepyRef = useRef(false);
  const activityRef = useRef<Activity>("stand");
  const hoodIdxRef = useRef(0);
  const quipIdxRef = useRef(0);
  const lastWave = useRef(0); // a hover never waves again right after a wave
  const reducedRef = useRef(false);
  const modeRef = useRef<Mode>("hidden");
  const askRef = useRef(false);
  const fpsRef = useRef(30);
  const prefetched = useRef<Set<string>>(new Set());
  const tripRef = useRef(0); // >0 while a trip or the world is open; bumping it cancels a trip
  const readyRef = useRef<{ feet: Pt; head: Pt } | null>(null);
  const readyWait = useRef<((v: { feet: Pt; head: Pt }) => void) | null>(null);
  const fetchedRef = useRef(false);
  const fetchedWait = useRef<(() => void) | null>(null);

  const [mode, setModeState] = useState<Mode>("hidden");
  const [activity, setActivityState] = useState<Activity>("stand");
  const [dragging, setDragging] = useState(false);
  const [hoodName, setHoodName] = useState<string>(() => getRouteTheme(pathname).hood);
  const [sayOn, setSayOn] = useState(false);
  const [ask, setAskState] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  const [lineKey, setLineKey] = useState(0);
  const [typing, setTyping] = useState(false);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [scene, setScene] = useState<"off" | "wash" | "walk">("off");
  const [clouds, setClouds] = useState<"off" | "in" | "part">("off");
  const [washAt, setWashAt] = useState<[number, number]>([0, 0]);
  const [status, setStatus] = useState(false);
  const awayRef = useRef(false); // facing away (walking into the painting)
  const [frameSrc, setFrameSrc] = useState<string | null>(null);
  const [frameShown, setFrameShown] = useState(false);
  const [progress, setProgress] = useState(0);
  const [slow, setSlow] = useState(false);
  const [stageStyle, setStageStyle] = useState<CSSProperties | undefined>(undefined);

  // the island painting the trip walks into: only used once it has actually loaded (until then, a painted sky)
  const [art, setArt] = useState<CSSProperties>({});
  useEffect(() => {
    let live = true;
    if (!href) return;
    for (const [url, prop] of [[WORLD_COVER.wide, "--art"], [WORLD_COVER.narrow, "--art-m"]] as const) {
      if (!url) continue;
      const img = new Image();
      img.onload = () => live && setArt((a) => ({ ...a, [prop]: `url(${url})` }));
      img.src = url;
    }
    return () => {
      live = false;
    };
  }, [href]);
  const worldOrigin = (() => {
    try {
      return new URL(href).origin;
    } catch {
      return "";
    }
  })();

  const setMode = useCallback((m: Mode) => {
    modeRef.current = m;
    setModeState(m);
  }, []);
  const setAsk = useCallback((v: boolean) => {
    askRef.current = v;
    setAskState(v);
  }, []);
  const setActivity = useCallback((a: Activity) => {
    activityRef.current = a;
    setActivityState(a);
  }, []);

  const clearSeatImmediate = useCallback(() => {
    if (seatTimer.current) clearTimeout(seatTimer.current);
    seatTimer.current = null;
    if (activityRef.current === "stand") return;
    setActivity("stand");
    const av = avRef.current;
    if (av) {
      if (av.props.Crate) av.props.Crate.on = false;
      if (av.props.Laptop) av.props.Laptop.on = false;
      if (av.props.Mug) av.props.Mug.on = false;
      av.play("idle", 0.25);
    }
  }, [setActivity]);

  // ── warm the world's files in the HTTP cache (the frame reuses them)
  const prefetch = useCallback(
    (tier: "light" | "heavy") => {
      let base: URL;
      try {
        base = new URL(href);
      } catch {
        return;
      }
      if (tier === "light") for (const u of Object.values(TRIP_ART)) new Image().src = u;
      const isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
      for (const u of WORLD_PRELOAD[tier]) {
        const target =
          isLocal && /^https?:\/\/assets\.shashankdhiman\.in\//i.test(u)
            ? u.replace(/^https?:\/\/assets\.shashankdhiman\.in/i, "")
            : u;
        const abs = new URL(target, base).toString();
        if (prefetched.current.has(abs)) continue;
        prefetched.current.add(abs);
        const l = document.createElement("link");
        l.rel = "prefetch";
        l.href = abs;
        // the world fetches these in CORS mode; a plain prefetch from another host wouldn't be reused
        if (new URL(abs).origin !== window.location.origin) l.crossOrigin = "anonymous";
        document.head.appendChild(l);
      }
    },
    [href]
  );

  const gesture = useCallback((clip?: AvatarClip, expr?: AvatarExpr, holdMs = 2300) => {
    const av = avRef.current;
    if (!av) return;
    av.matchExpr = false;
    if (expr) av.setExpr(expr);
    if (clip && !reducedRef.current) {
      av.play(clip, 0.25);
      if (clip === "wave") lastWave.current = performance.now();
      // one pass of the move, never a second loop (a wave is 1.46 s; holding 2.3 s started another):
      // hand back to idle early enough that the 0.4 s blend out also ends inside the first pass
      const once = av.actions[clip]?.getClip().duration;
      if (once) holdMs = Math.min(holdMs, once * 1000 - 450);
      busyRef.current = true;
      if (gestureTimer.current) clearTimeout(gestureTimer.current);
      gestureTimer.current = setTimeout(() => {
        if (!tripRef.current) avRef.current?.play("idle", 0.4);
        busyRef.current = false;
      }, holdMs);
    }
  }, []);

  const clearIdle = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = null;
  };

  const showReaction = useCallback(
    (text: string, expr: AvatarExpr, opts?: { clip?: AvatarClip; durationMs?: number; wake?: boolean; keepAsk?: boolean }) => {
      if (tripRef.current) return;
      const m = modeRef.current;
      if (m === "dismissed" || m === "hidden" || m === "away") return;
      if (reactTimer.current) clearTimeout(reactTimer.current);
      const wasPeek = m === "peek";
      if (opts?.wake && wasPeek) {
        clearSeatImmediate();
        setMode("full");
      }
      runRef.current++;
      setTyping(false);
      setAsk(Boolean(opts?.keepAsk));
      setLine({ text, expr, clip: opts?.clip });
      setLineKey((k) => k + 1);
      setSayOn(true);
      const av = avRef.current;
      if (av) {
        if (activityRef.current === "stand" && opts?.clip) {
          gesture(opts.clip, expr);
        } else {
          av.matchExpr = false;
          av.setExpr(expr);
        }
        if (!reducedRef.current) av.say(plain(text));
      }
      const dur = opts?.durationMs ?? 4000;
      reactTimer.current = setTimeout(() => {
        reactTimer.current = null;
        if (tripRef.current) return;
        if (!hoverRef.current && !askRef.current) {
          setSayOn(false);
          if (opts?.wake && wasPeek && activityRef.current === "stand") {
            setMode("peek");
            avRef.current?.setExpr("content");
          }
        }
      }, dur);
    },
    [clearSeatImmediate, gesture, setAsk, setMode]
  );

  const standUp = useCallback(
    (after?: () => void) => {
      if (seatTimer.current) clearTimeout(seatTimer.current);
      seatTimer.current = null;
      const av = avRef.current;
      if (!av || activityRef.current === "stand") {
        setActivity("stand");
        after?.();
        return;
      }
      if (av.props.Laptop) av.props.Laptop.on = false;
      if (av.props.Mug) av.props.Mug.on = false;
      if (reducedRef.current) {
        if (av.props.Crate) av.props.Crate.on = false;
        av.play("idle", 0);
        av.setExpr("content");
        setActivity("stand");
        after?.();
        return;
      }
      av.play("sit-to-stand", 0.25);
      const dur = (av.actions["sit-to-stand"]?.getClip().duration ?? 0.9) * 1000;
      seatTimer.current = setTimeout(() => {
        seatTimer.current = null;
        if (avRef.current?.props.Crate) avRef.current.props.Crate.on = false;
        setActivity("stand");
        if (!tripRef.current) {
          avRef.current?.play("idle", 0.3);
          avRef.current?.setExpr("happy");
        }
        after?.();
      }, Math.max(400, dur - 120));
    },
    [setActivity]
  );

  const toggleCode = useCallback(() => {
    const av = avRef.current;
    if (!av || tripRef.current) return;
    clearIdle();
    lastActivityRef.current = performance.now();
    sleepyRef.current = false;
    if (activityRef.current === "code") {
      standUp();
      return;
    }
    if (seatTimer.current) clearTimeout(seatTimer.current);
    seatTimer.current = null;
    if (gestureTimer.current) clearTimeout(gestureTimer.current);
    busyRef.current = false;
    setActivity("code");
    const enterPose = () => {
      const curAv = avRef.current;
      if (!curAv || tripRef.current) return;
      if (curAv.props.Crate) curAv.props.Crate.on = true;
      if (curAv.props.Mug) curAv.props.Mug.on = false;
      if (curAv.props.Laptop) curAv.props.Laptop.on = true;
      if (reducedRef.current) {
        curAv.play("type", 0);
        curAv.setExpr("focused");
        return;
      }
      curAv.play("sit-to-type", 0.25);
      curAv.setExpr("focused");
      const dur = (curAv.actions["sit-to-type"]?.getClip().duration ?? 0.9) * 1000;
      seatTimer.current = setTimeout(() => {
        seatTimer.current = null;
        if (!tripRef.current && activityRef.current === "code") {
          avRef.current?.play("type", 0.25);
        }
      }, Math.max(350, dur - 100));
    };

    if (reducedRef.current) {
      enterPose();
    } else {
      if (av.props.Crate) av.props.Crate.on = true;
      av.play("stand-to-sit", 0.25);
      av.setExpr("neutral");
      const dur = (av.actions["stand-to-sit"]?.getClip().duration ?? 0.9) * 1000;
      seatTimer.current = setTimeout(enterPose, Math.max(400, dur - 120));
    }
  }, [setActivity, standUp]);

  const cycleOutfit = useCallback(() => {
    const av = avRef.current;
    if (!av || tripRef.current) return;
    clearIdle();
    lastActivityRef.current = performance.now();
    const curIdx = HOOD_PALETTE.indexOf(hoodName as (typeof HOOD_PALETTE)[number]);
    const nextIdx = (curIdx >= 0 ? curIdx + 1 : hoodIdxRef.current + 1) % HOOD_PALETTE.length;
    hoodIdxRef.current = nextIdx;
    const nextHood = HOOD_PALETTE[nextIdx];
    setHoodName(nextHood);
    av.setLook({ hood: nextHood });
    showReaction(`Switched to the *${nextHood}* hoodie.`, "wink", { durationMs: 2600, keepAsk: askRef.current });
  }, [hoodName, showReaction]);

  const playCheer = useCallback(() => {
    if (tripRef.current) return;
    clearIdle();
    lastActivityRef.current = performance.now();
    const quip = CHEER_QUIPS[quipIdxRef.current % CHEER_QUIPS.length];
    quipIdxRef.current++;
    if (activityRef.current !== "stand") {
      standUp(() => showReaction(quip, "laugh", { clip: "cheer", durationMs: 3200, keepAsk: askRef.current }));
    } else {
      showReaction(quip, "laugh", { clip: "cheer", durationMs: 3200, keepAsk: askRef.current });
    }
  }, [showReaction, standUp]);

  const dismiss = useCallback(() => {
    runRef.current++;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (reactTimer.current) clearTimeout(reactTimer.current);
    clearSeatImmediate();
    setSayOn(false);
    setAsk(false);
    setMode("dismissed");
    writeStore({ ...readStore(), dismissed: Date.now() });
    setSessionHidden();
    window.dispatchEvent(new Event("avatar-dock:dismissed"));
  }, [clearSeatImmediate, setAsk, setMode]);

  const collapse = useCallback(
    (remember: boolean) => {
      runRef.current++;
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (reactTimer.current) clearTimeout(reactTimer.current);
      clearSeatImmediate();
      setSayOn(false);
      setAsk(false);
      setMode("peek");
      avRef.current?.setExpr("content");
      if (remember) writeStore({ ...readStore(), dismissed: Date.now() });
    },
    [clearSeatImmediate, setAsk, setMode]
  );

  const armIdle = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (modeRef.current !== "full" || !askRef.current || hoverRef.current || activityRef.current !== "stand") return;
    idleTimer.current = setTimeout(() => collapse(false), IDLE_MS);
  }, [collapse]);

  const runScript = useCallback(
    async (lines: Line[]) => {
      const id = ++runRef.current;
      const reduced = reducedRef.current;
      for (const L of reduced ? lines.slice(-1) : lines) {
        if (id !== runRef.current) return;
        setAsk(false);
        setSayOn(true);
        setTyping(true);
        avRef.current?.setExpr("thinking");
        await sleep(reduced ? 0 : 650 + Math.min(750, L.text.length * 9));
        if (id !== runRef.current) return;
        setTyping(false);
        setLine(L);
        setLineKey((k) => k + 1);
        gesture(L.clip, L.expr);
        if (!reduced) avRef.current?.say(plain(L.text));
        if (L.ask) {
          setAsk(true);
          const c = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
          if (!c.connection?.saveData && (c.connection?.effectiveType ?? "4g") === "4g") prefetch("light");
          armIdle();
          return;
        }
        await sleep((L.hold ?? 2.4) * 1000);
      }
    },
    [gesture, armIdle, prefetch, setAsk]
  );

  // ── bubble springs to the size of what it holds ─────────────────────
  useLayoutEffect(() => {
    const m = measureRef.current;
    if (!m) return;
    const read = () => {
      const r = m.getBoundingClientRect();
      setBox((b) => (b && Math.abs(b.w - r.width) < 0.5 && Math.abs(b.h - r.height) < 0.5 ? b : { w: r.width, h: r.height }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(m);
    return () => ro.disconnect();
  }, [typing, lineKey, ask]);

  // ── boot: renderer, rig, render loop, entrance ───────────────────────
  useEffect(() => {
    reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let raf = 0;
    let renderer: THREE_NS.WebGLRenderer | null = null;
    let ro: ResizeObserver | null = null;
    let lastScrollY = window.scrollY;
    let lastScrollT = performance.now();
    lastActivityRef.current = performance.now();
    const wakeIfSleepy = () => {
      lastActivityRef.current = performance.now();
      if (sleepyRef.current) {
        sleepyRef.current = false;
        if (avRef.current && !tripRef.current) {
          avRef.current.setExpr(modeRef.current === "full" ? "happy" : "content");
        }
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      wakeIfSleepy();
      if (e.pointerType !== "mouse") return;
      pointerRef.current.x = e.clientX / Math.max(1, window.innerWidth);
      pointerRef.current.y = e.clientY / Math.max(1, window.innerHeight);
      pointerRef.current.active = true;
    };
    const onPointerLeaveDoc = () => {
      pointerRef.current.active = false;
    };
    const onScrollTilt = () => {
      wakeIfSleepy();
      if (reducedRef.current) return;
      const now = performance.now();
      const dtMs = Math.max(16, now - lastScrollT);
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      lastScrollT = now;
      const vel = dy / dtMs; // px per ms
      const target = Math.max(-0.1, Math.min(0.1, -vel * 0.045));
      scrollTiltRef.current += (target - scrollTiltRef.current) * 0.45;
    };
    const onKeyWake = () => wakeIfSleepy();
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScrollTilt, { passive: true });
    window.addEventListener("keydown", onKeyWake, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeaveDoc);

    (async () => {
      const THREE = await import("three");
      const { loadAvatar } = await import("./avatar-rig");
      if (disposed || !stageRef.current) return;

      const stage = stageRef.current;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.setClearColor(0x000000, 0);
      stage.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
      scene.add(new THREE.HemisphereLight(0xfff4e2, 0x8a7352, 1.25));
      const key = new THREE.DirectionalLight(0xffe0b8, 2.4);
      key.position.set(1.6, 3, 2.4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xbfe3ff, 1.1);
      rim.position.set(-2, 2.2, -1.5);
      scene.add(rim);

      const isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
      const av = await loadAvatar({
        url: isLocal ? "/avatar/avatar.glb?v=1" : AVATAR_ASSETS.model,
        maskUrl: isLocal ? "/avatar/clothmask.png?v=1" : AVATAR_ASSETS.mask,
      });
      if (disposed) return;
      av.autoProps = false;
      applyRouteTheme(av, routeThemeRef.current);
      av.play("idle", 0);
      scene.add(av.root);
      avRef.current = av;

      // the camera eases between framings instead of cutting
      const cur = { ...FRAMES.peek, pos: [...FRAMES.peek.pos], look: [...FRAMES.peek.look] };
      av.root.rotation.y = cur.rotY;
      const look = new THREE.Vector3();
      const applyCam = () => {
        cam.fov = cur.fov;
        cam.position.set(cur.pos[0], cur.pos[1], cur.pos[2]);
        look.set(cur.look[0], cur.look[1], cur.look[2]);
        cam.lookAt(look);
        cam.updateProjectionMatrix();
      };
      const fit = () => {
        if (!renderer) return;
        const w = stage.clientWidth || 1;
        const h = stage.clientHeight || 1;
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        applyCam();
      };
      fit();
      ro = new ResizeObserver(fit);
      ro.observe(stage);

      // where his feet and head are on screen right now (page pixels)
      const v = new THREE.Vector3();
      projRef.current = () => {
        const b = stage.getBoundingClientRect();
        const px = (y: number): Pt => {
          v.set(0, y, 0).project(cam);
          return [b.left + ((v.x + 1) / 2) * b.width, b.top + ((1 - v.y) / 2) * b.height];
        };
        return { feet: px(0), head: px(1.6) };
      };
      if (process.env.NODE_ENV === "development") Object.assign(window, { __dock: { av, cam, cur, FRAMES } });

      let last = performance.now();
      let acc = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (document.hidden || document.documentElement.classList.contains("world-way") || modeRef.current === "away" || modeRef.current === "dismissed") {
          last = now;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        acc += dt;
        if (acc < 1 / fpsRef.current) return;
        const m = modeRef.current;
        const frameKey =
          m === "peek" || m === "hidden"
            ? "peek"
            : m === "travel" && awayRef.current
              ? "travel"
              : activityRef.current !== "stand" && m === "full"
                ? "sit"
                : "full";
        const want = FRAMES[frameKey];
        const k = 1 - Math.exp(-acc * 4.5);
        cur.fov += (want.fov - cur.fov) * k;
        for (let i = 0; i < 3; i++) {
          cur.pos[i] += (want.pos[i] - cur.pos[i]) * k;
          cur.look[i] += (want.look[i] - cur.look[i]) * k;
        }
        cur.rotY += (want.rotY - cur.rotY) * k;
        // Spring drag-spin smoothly back to 0 along the shortest arc once released
        if (!dragSpinRef.current.active && Math.abs(dragSpinRef.current.angle) > 0.0005) {
          let a = ((dragSpinRef.current.angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
          a *= Math.exp(-acc * 6.5);
          dragSpinRef.current.angle = Math.abs(a) < 0.0005 ? 0 : a;
        }
        av.root.rotation.y = cur.rotY + (m === "travel" ? 0 : dragSpinRef.current.angle);
        // Subtle scroll-velocity lean while standing (damps smoothly to 0 at rest)
        scrollTiltRef.current *= Math.exp(-acc * 7.5);
        if (Math.abs(scrollTiltRef.current) < 0.0004) scrollTiltRef.current = 0;
        av.root.rotation.z =
          (m === "peek" || m === "full") && activityRef.current === "stand" && !reducedRef.current
            ? scrollTiltRef.current
            : 0;
        // Autonomous idle life: nod off in peek after 22s idle
        if (
          m === "peek" &&
          !sleepyRef.current &&
          !reducedRef.current &&
          !tripRef.current &&
          now - lastActivityRef.current > 22000
        ) {
          sleepyRef.current = true;
          av.setExpr("sleepy");
        }
        applyCam();
        // Watch the visitor's cursor while peeking or idle in the corner; look at camera when traveling.
        if (pointerRef.current.active && (m === "peek" || m === "full") && !reducedRef.current) {
          av.gazeMode = "target";
          const gx = (pointerRef.current.x - 0.88) * 3.2;
          const gy = 1.45 + (0.65 - pointerRef.current.y) * 1.6;
          av.gazeTarget.set(gx, gy, 3.6);
        } else {
          av.gazeMode = "camera";
        }
        av.update(acc, cam);
        renderer!.render(scene, cam);
        acc = 0;
      };
      raf = requestAnimationFrame(loop);

      // ── entrance: he peeks up first, takes a look, then rises ──
      if (isSessionHidden()) {
        setMode("dismissed");
        return;
      }
      const store = readStore();
      writeStore({ ...store, seen: (store.seen ?? 0) + 1 });
      await sleep(reducedRef.current ? 0 : 500);
      if (disposed) return;
      av.setExpr("content");
      setMode("peek");
      if (store.dismissed) return;
      await sleep(reducedRef.current ? 0 : 2100);
      if (disposed || modeRef.current !== "peek") return;
      setMode("full");
      await sleep(reducedRef.current ? 0 : 700);
      if (disposed || (modeRef.current as Mode) !== "full") return;
      const intro = store.seen ? RETURNING.slice(0, -1) : FIRST.slice(0, -1);
      runScript([...intro, routeThemeRef.current.ask]);
    })().catch((err) => {
      console.warn("[avatar-dock] skipped:", err);
    });

    return () => {
      disposed = true;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScrollTilt);
      window.removeEventListener("keydown", onKeyWake);
      document.documentElement.removeEventListener("pointerleave", onPointerLeaveDoc);
      // runRef is a plain counter (not a DOM ref): bumping it cancels any script still running.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      runRef.current++;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      document.documentElement.classList.remove("world-trip", "world-open");
      if (gestureTimer.current) clearTimeout(gestureTimer.current);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (seatTimer.current) clearTimeout(seatTimer.current);
      if (reactTimer.current) clearTimeout(reactTimer.current);
      const av = avRef.current;
      av?.root.traverse((o) => {
        const m = o as THREE_NS.Mesh;
        if (m.isMesh) {
          m.geometry?.dispose();
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => mat?.dispose());
        }
      });
      avRef.current = null;
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, [runScript, setMode]);

  // Sync outfit palette & head accessories whenever the visitor navigates to another page.
  useEffect(() => {
    const theme = getRouteTheme(pathname);
    routeThemeRef.current = theme;
    const rafId = requestAnimationFrame(() => setHoodName(theme.hood));
    const av = avRef.current;
    if (av && !tripRef.current) applyRouteTheme(av, theme);
    return () => cancelAnimationFrame(rafId);
  }, [pathname]);

  // React live to classic-site visitor events (email copy, form send, failure stepper, proof receipts).
  useEffect(() => {
    const onReact = (e: Event) => {
      const detail = (e as CustomEvent<AvatarReactionDetail>).detail;
      if (!detail) return;
      lastActivityRef.current = performance.now();
      sleepyRef.current = false;
      switch (detail.kind) {
        case "copied":
          showReaction("Copied! I usually reply *within a day.*", "laugh", { clip: "cheer", wake: true, durationMs: 4600 });
          break;
        case "sent":
          showReaction("Got it! Checking my inbox *right now.*", "laugh", { clip: "cheer", wake: true, durationMs: 4800 });
          break;
        case "crash":
          showReaction("Five webcams and CPU hit *100%.* Rough afternoon.", "surprised", { durationMs: 3800 });
          break;
        case "fixed":
          showReaction("Moved detection into the browser — *200+ students*, zero sweat.", "wink", { clip: "wave", durationMs: 4200 });
          break;
        case "receipt":
          showReaction(
            detail.label ? `Opening the receipt for *${detail.label}* — measured in prod.` : "Every figure here has a receipt.",
            "content",
            { durationMs: 3600 }
          );
          break;
      }
    };
    window.addEventListener(AVATAR_REACT_EVENT, onReact);
    return () => window.removeEventListener(AVATAR_REACT_EVENT, onReact);
  }, [showReaction]);

  // scrolling away from the open invitation counts as "not now"
  useEffect(() => {
    if (mode !== "full" || !ask) return;
    const y0 = window.scrollY;
    const onScroll = () => {
      if (!hoverRef.current && activityRef.current === "stand" && Math.abs(window.scrollY - y0) > 160) collapse(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mode, ask, collapse]);

  // ── leaving the world: back to the page, he peeks up again ──────────
  const closeWorld = useCallback(() => {
    if (!tripRef.current) return;
    tripRef.current = 0;
    readyRef.current = null;
    readyWait.current = null;
    document.documentElement.classList.remove("world-trip", "world-open");
    setFrameShown(false);
    setScene("off");
    setClouds("off");
    setStatus(false);
    awayRef.current = false;
    setSlow(false);
    setProgress(0);
    setStageStyle(undefined);
    setSayOn(false);
    fpsRef.current = 30;
    const av = avRef.current;
    if (av) {
      av.autoProps = false;
      for (const k in av.props) av.props[k].on = false;
      applyRouteTheme(av, routeThemeRef.current);
      av.play("idle", 0);
      av.setExpr("content");
      av.headFollow = true;
    }
    setMode("hidden");
    setTimeout(() => setFrameSrc(null), 700);
    setTimeout(() => setMode("peek"), 420);
  }, [setMode]);

  // messages from the world frame (only from our own frame, on the world's origin)
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== worldOrigin || e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as { type?: string; p?: number; feet?: Pt; head?: Pt };
      if (d?.type === "world:progress" && typeof d.p === "number") {
        const p = Math.round(d.p * 50) / 50;
        setProgress((q) => (p > q ? p : q));
      } else if (d?.type === "world:fetched") {
        fetchedRef.current = true;
        fetchedWait.current?.();
        fetchedWait.current = null;
      } else if (d?.type === "world:ready" && d.feet && d.head) {
        fetchedRef.current = true; // an older world reports ready without asking to build
        fetchedWait.current?.();
        fetchedWait.current = null;
        readyRef.current = { feet: d.feet, head: d.head };
        setProgress(1);
        readyWait.current?.(readyRef.current);
        readyWait.current = null;
      } else if (d?.type === "world:close") {
        if (window.location.hash === HASH) window.history.back();
        else closeWorld();
      }
    };
    const onPop = () => {
      if (tripRef.current && window.location.hash !== HASH) closeWorld();
    };
    window.addEventListener("message", onMsg);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("message", onMsg);
      window.removeEventListener("popstate", onPop);
    };
  }, [worldOrigin, closeWorld]);

  const expand = () => {
    clearIdle();
    const st = readStore();
    delete st.dismissed;
    writeStore(st);
    setMode("full");
    setTimeout(() => runScript([routeThemeRef.current.ask]), 650);
  };

  const whenFetched = () =>
    new Promise<void>((res) => {
      if (fetchedRef.current) res();
      else fetchedWait.current = res;
    });
  const build = () => frameRef.current?.contentWindow?.postMessage({ type: "site:build" }, worldOrigin);

  const whenReady = () =>
    new Promise<{ feet: Pt; head: Pt }>((res) => {
      if (readyRef.current) res(readyRef.current);
      else readyWait.current = res;
    });

  const enter = async (e?: React.MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return; // let "open in new tab" work
    e?.preventDefault();
    if (tripRef.current) return;
    const trip = ++tripRef.current;
    const alive = () => tripRef.current === trip;
    const av = avRef.current;
    runRef.current++;
    clearIdle();
    if (reactTimer.current) clearTimeout(reactTimer.current);
    clearSeatImmediate();
    dragSpinRef.current.angle = 0;

    // the world starts loading right now, underneath everything
    const src = new URL(href);
    src.searchParams.set("embed", "1");
    readyRef.current = null;
    fetchedRef.current = false;
    setFrameSrc(src.toString());
    window.history.pushState(null, "", HASH);
    const slowT = setTimeout(() => alive() && setSlow(true), 25000);

    if (!av || reducedRef.current) {
      document.documentElement.classList.add("world-trip");
      setSayOn(false);
      setScene("walk");
      setStatus(true);
      await whenFetched();
      if (!alive()) return;
      build();
      await whenReady();
      if (!alive()) return;
      clearTimeout(slowT);
      frameRef.current?.contentWindow?.postMessage({ type: "site:landed" }, worldOrigin);
      setFrameShown(true);
      setScene("off");
      setStatus(false);
      setMode("away");
      document.documentElement.classList.add("world-open");
      frameRef.current?.focus();
      return;
    }

    // 1 · he's delighted, and the cheer gets to finish
    setAsk(false);
    setTyping(false);
    setLine(GO);
    setLineKey((k) => k + 1);
    av.say(plain(GO.text));
    const cheer = av.actions.cheer?.getClip().duration ?? 2;
    gesture("cheer", "laugh", cheer * 1000 + 400);
    await sleep(Math.min(2600, Math.max(1700, cheer * 1000 - 200)));
    if (!alive()) return;
    setSayOn(false);

    // 2 · the island painting floods out from behind him over the page; he steps to the front
    const r = stageRef.current!.getBoundingClientRect();
    setWashAt([r.left + r.width / 2, r.top + r.height * 0.5]);
    document.documentElement.classList.add("world-trip");
    setScene("wash");
    const to = walkStart(window.innerWidth, window.innerHeight);
    const geo = { left: to.x, top: to.y, width: to.w, height: to.h };
    fpsRef.current = 60;
    setStageStyle({
      ...geo,
      transform: `translate(${r.left - to.x}px, ${r.top - to.y}px) scale(${r.width / to.w})`,
      transition: "none",
    });
    setMode("travel");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setStageStyle({ ...geo, transform: "none", transition: "transform 1.2s cubic-bezier(.22,1,.36,1)" }))
    );
    av.setExpr("happy");
    av.matchExpr = false;
    av.play("wave", 0.3);
    await sleep(1400);
    if (!alive()) return;

    // 3 · he turns and walks into the painting, getting smaller as it pushes in, until the world is ready
    setScene("walk");
    setStatus(true);
    awayRef.current = true;
    av.headFollow = false;
    av.play("walk", 0.45, 1.0);
    const me = projRef.current?.();
    const fx = me ? me.feet[0] - to.x : to.w / 2;
    const fy = me ? me.feet[1] - to.y : to.h * 0.92;
    const vp: Pt = [window.innerWidth * 0.5, window.innerHeight * (window.innerWidth > 760 ? 0.56 : 0.5)];
    setStageStyle({
      ...geo,
      transformOrigin: `${fx}px ${fy}px`,
      transform: `translate(${vp[0] - (to.x + fx)}px, ${vp[1] - (to.y + fy)}px) scale(.26)`,
      transition: "transform 12s cubic-bezier(.3,.5,.3,1)",
    });
    await Promise.all([whenFetched(), sleep(3000)]);
    if (!alive()) return;

    // 4 · clouds roll in; only then does the world build (it shares this page's thread, so any stall
    //     happens behind them: the clouds keep drifting on the compositor), and they part on the live world
    setClouds("in");
    await sleep(900); // the fog has hidden him by now
    if (!alive()) return;
    build();
    await whenReady();
    if (!alive()) return;
    clearTimeout(slowT);
    setFrameShown(true);
    setScene("off");
    setStatus(false);
    setMode("away");
    awayRef.current = false;
    frameRef.current?.contentWindow?.postMessage({ type: "site:landed" }, worldOrigin);
    await sleep(350);
    if (!alive()) return;

    // 5 · the clouds part
    setClouds("part");
    document.documentElement.classList.remove("world-trip");
    document.documentElement.classList.add("world-open");
    frameRef.current?.focus();
    await sleep(1800);
    if (alive()) setClouds("off");
  };

  const skipToAsk = useCallback(() => {
    const prompt = routeThemeRef.current.ask;
    runRef.current++;
    setTyping(false);
    setLine(prompt);
    setLineKey((k) => k + 1);
    setSayOn(true);
    setAsk(true);
    gesture(prompt.clip, prompt.expr);
    prefetch("light");
    armIdle();
  }, [armIdle, gesture, prefetch, setAsk]);

  const onStage = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (tripRef.current) return;
    if (modeRef.current === "peek") expand();
    else if (activityRef.current !== "stand") standUp();
    else if (askRef.current) enter();
    else skipToAsk();
  };

  const onStagePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (tripRef.current || e.button !== 0 || modeRef.current === "travel") return;
    suppressClickRef.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragSpinRef.current.active = true;
    dragSpinRef.current.pointerId = e.pointerId;
    dragSpinRef.current.startX = e.clientX;
    dragSpinRef.current.lastX = e.clientX;
    dragSpinRef.current.moved = 0;
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragSpinRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.lastX;
    d.lastX = e.clientX;
    d.moved += Math.abs(dx);
    if (d.moved > 6) {
      suppressClickRef.current = true;
      if (!dragging) setDragging(true);
      d.angle += dx * 0.018;
      clearIdle();
      lastActivityRef.current = performance.now();
    }
  };

  const onStagePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragSpinRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    d.pointerId = null;
    if (dragging) setDragging(false);
    if (suppressClickRef.current) {
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const hover = (on: boolean) => {
    hoverRef.current = on;
    if (on) clearIdle();
    else armIdle();
  };

  return (
    <>
      {frameSrc && (
        <iframe
          ref={frameRef}
          src={frameSrc}
          className={`${s.frame} ${frameShown ? s.shown : ""}`}
          title="Shashank's 3D portfolio"
          allow="fullscreen; gamepad"
        />
      )}

      <div
        className={s.scene}
        data-s={scene}
        style={
          {
            ...art,
            "--wash": `url(${TRIP_ART.wash})`,
            "--mx": `${washAt[0]}px`,
            "--my": `${washAt[1]}px`,
          } as CSSProperties
        }
        aria-hidden
      >
        <div className={s.paint} />
        <i className={`${s.drift} ${s.d1} ${s.shBank}`} style={{ backgroundImage: `url(${TRIP_ART.bank})` }} />
        <i className={`${s.drift} ${s.d2} ${s.shWisp}`} style={{ backgroundImage: `url(${TRIP_ART.wisp})` }} />
        <i className={`${s.drift} ${s.d3} ${s.shPuff}`} style={{ backgroundImage: `url(${TRIP_ART.puff})` }} />
      </div>

      <div className={s.cover} data-c={clouds} aria-hidden>
        <div className={s.fog} />
        <i className={`${s.cl} ${s.c1} ${s.shPuff}`} style={{ backgroundImage: `url(${TRIP_ART.puff})` }} />
        <i className={`${s.cl} ${s.c2} ${s.shBank}`} style={{ backgroundImage: `url(${TRIP_ART.bank})` }} />
        <i className={`${s.cl} ${s.c3} ${s.shPuff}`} style={{ backgroundImage: `url(${TRIP_ART.puff})` }} />
        <i className={`${s.cl} ${s.c4} ${s.shBank}`} style={{ backgroundImage: `url(${TRIP_ART.bank})` }} />
        <i className={`${s.cl} ${s.c5} ${s.shWisp}`} style={{ backgroundImage: `url(${TRIP_ART.wisp})` }} />
        <span className={s.almost}>Almost there</span>
      </div>

      <div
        className={s.dock}
        data-mode={mode}
        data-activity={activity}
        onPointerEnter={() => hover(true)}
        onPointerLeave={() => hover(false)}
      >
        <div className={`${s.say} ${sayOn ? s.on : ""}`} aria-live="polite">
          <i className={`${s.puff} ${s.p1}`} aria-hidden />
          <i className={`${s.puff} ${s.p2}`} aria-hidden />
          <div className={s.bubble} style={box ? { width: box.w, height: box.h } : undefined}>
            <div ref={measureRef} className={`${s.measure} ${typing ? s.typing : ""}`}>
              {typing ? (
                <span className={s.dots} aria-label="Shashank is typing">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <>
                  <div className={s.head}>
                    <b>Shashank</b>
                    <span aria-hidden>·</span> 3D edition
                  </div>
                  {line && (
                    <p className={s.msg} key={lineKey}>
                      <Words text={line.text} />
                    </p>
                  )}
                  {ask && (
                    <div className={s.actions}>
                      <a
                        className={s.go}
                        href={href}
                        onClick={enter}
                        onPointerEnter={() => prefetch("heavy")}
                        onFocus={() => prefetch("heavy")}
                      >
                        Explore in 3D
                        <span aria-hidden>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      </a>
                      <button type="button" className={s.later} onClick={() => collapse(true)}>
                        Maybe later
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
            <button type="button" className={s.close} onClick={dismiss} aria-label="Hide 3D avatar">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {mode === "peek" && (
          <button
            type="button"
            className={s.peekClose}
            onClick={(e) => {
              e.stopPropagation();
              dismiss();
            }}
            aria-label="Dismiss 3D avatar"
            title="Hide avatar"
          >
            <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden>
              <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        )}

        {mode === "full" && (
          <div className={s.tools} role="toolbar" aria-label="Avatar interactions">
            <button
              type="button"
              className={`${s.tool} ${activity === "code" ? s.toolOn : ""}`}
              onClick={toggleCode}
              aria-pressed={activity === "code"}
              aria-label={activity === "code" ? "Close laptop and stand up" : "Open laptop and code"}
              title={activity === "code" ? "Close laptop" : "Code on laptop"}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m8 9-3 3 3 3M16 9l3 3-3 3M13 7l-2 10" />
              </svg>
            </button>
            <button
              type="button"
              className={s.tool}
              onClick={playCheer}
              aria-label="Cheer"
              title="Cheer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3 14.5 9.5 21 12 14.5 14.5 12 21 9.5 14.5 3 12 9.5 9.5Z" />
              </svg>
            </button>
            <button
              type="button"
              className={s.tool}
              onClick={cycleOutfit}
              aria-label={`Change hoodie color (current: ${hoodName})`}
              title={`Hoodie: ${hoodName} (click to swap)`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 2a10 10 0 1 0 10 10 2.5 2.5 0 0 1-2.5 2.5h-1.8a2.2 2.2 0 0 0-1.6 3.7A2.4 2.4 0 0 1 14.3 22H12" />
                <circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
                <circle cx="11.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
                <circle cx="15.5" cy="9.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </button>
          </div>
        )}

        <button
          ref={stageRef}
          type="button"
          className={s.stage}
          data-dragging={dragging ? "true" : undefined}
          style={stageStyle}
          onClick={onStage}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={onStagePointerUp}
          onPointerCancel={onStagePointerUp}
          onPointerEnter={() => {
            if (modeRef.current === "full" && activityRef.current === "stand" && !busyRef.current && performance.now() - lastWave.current > 3000)
              gesture("wave", "happy");
          }}
          aria-label={mode === "peek" ? "Open the 3D portfolio invitation" : "Shashank's avatar: drag to spin or click to explore the 3D portfolio"}
        />
        <span className={s.tag} aria-hidden>
          Walk my story <i>in 3D</i>
        </span>
      </div>

      <div className={`${s.status} ${status ? s.on : ""}`} role="status">
        <span>Heading to the islands</span>
        <i className={s.bar} style={{ "--p": progress } as CSSProperties} aria-hidden />
        {slow && (
          <a className={s.slow} href={href}>
            Taking a while? Open it on its own page
          </a>
        )}
      </div>
    </>
  );
}

import s from "./world-way.module.css";
import { WORLD_LINK } from "@/lib/world";

/**
 * The way into the 3D world, from any page. A pencil draws the college gate
 * at the pace of the real download, he is drawn last, then colour spreads
 * from his feet over the live world standing in exactly the same place.
 *
 * The world shares this page's main thread and building it freezes the page
 * for seconds, so the drawing runs on its own thread
 * (public/world/way/draw-worker.js). The messages to and from the world frame
 * are the same ones the avatar dock uses; `enter=gate` parks its camera where
 * the drawing was made from.
 */
const WAY = "/world/way/";
const HASH = "#3d";
/** How long this visitor's world took last time: sets the pace of the next drawing. */
const SECONDS_KEY = "world-way:seconds";

type Way = { gone: boolean; failed: boolean; closed?: () => void; away?: () => void };
let live: Way | null = null;
let spare: Worker | null = null;

const canDraw = () =>
  "OffscreenCanvas" in window &&
  "transferControlToOffscreen" in HTMLCanvasElement.prototype &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const newWorker = () => new Worker(`${WAY}draw-worker.js?v=1`);

/** Someone is about to click: fetch the drawing (under 400 KB) and start its thread. */
export function warmUp() {
  if (spare || live || !canDraw()) return;
  spare = newWorker();
  for (const f of ["gate.webp", "gate-order.webp", "pencil.png"]) fetch(`${WAY}${f}?v=1`).catch(() => {});
}

function readSeconds() {
  try {
    return Number(localStorage.getItem(SECONDS_KEY)) || 11;
  } catch {
    return 11;
  }
}

/** Out of his pocket when the portrait is on screen, otherwise from where the visitor clicked. */
function startPoint(link: HTMLElement, x: number, y: number) {
  const pic = document.querySelector("[data-pencil-pocket]")?.getBoundingClientRect();
  if (pic && pic.width > 0) {
    const py = pic.top + pic.height * 0.49;
    if (py > 100 && py < window.innerHeight - 40) return { from: [pic.left + pic.width * 0.713, py], pocket: true };
  }
  if (x || y) return { from: [x, y], pocket: false };
  const r = link.getBoundingClientRect();
  return { from: [r.left + r.width / 2, r.top + r.height / 2], pocket: false };
}

export function enterWorld(link: HTMLElement, x: number, y: number) {
  if (live) return;
  const me: Way = { gone: false, failed: false };
  live = me;
  const root = document.documentElement;
  const t0 = performance.now();
  const off: (() => void)[] = [];
  const start = startPoint(link, x, y);
  const drawn = canDraw();
  let ready = false;
  let opened = false;
  let worker: Worker | null = null;

  const el = document.createElement("div");
  el.className = s.way;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "3D version of the portfolio");
  const frame = document.createElement("iframe");
  frame.title = "3D version of the portfolio";
  frame.allow = "fullscreen";
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const say = document.createElement("p");
  say.className = s.say;
  say.textContent = "Drawing the way in";
  const status = document.createElement("p"); // the percentage would be read out over and over; this one speaks only when it matters
  status.className = "sr-only";
  status.setAttribute("role", "status");
  const tell = (text: string) => {
    say.textContent = text;
    status.textContent = text;
  };
  const buttons = document.createElement("div");
  buttons.className = s.do;
  const skip = document.createElement("button");
  skip.type = "button";
  skip.className = s.skip;
  skip.textContent = "Skip the drawing";
  const stay = document.createElement("button");
  stay.type = "button";
  stay.textContent = "Stay on the site";
  buttons.append(skip, stay);
  el.append(frame, canvas, say, status, buttons);
  document.body.append(el);
  (drawn ? skip : stay).focus({ preventScroll: true });
  status.textContent = "Loading the 3D version";

  // the page underneath holds still and can't be reached until we leave
  const rest = [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c !== el && !c.inert);
  const hold = (on: boolean) => {
    root.style.setProperty("--way-bar", on ? `${window.innerWidth - root.clientWidth}px` : "0px");
    root.classList.toggle("world-way", on);
    root.classList.toggle("world-trip", on); // smooth scrolling stops on this one
    rest.forEach((c) => {
      c.inert = on;
    });
  };
  const post = (type: string) => frame.contentWindow?.postMessage({ type }, window.location.origin);
  const load = () => {
    if (!frame.src) frame.src = `${WORLD_LINK}&embed=1&enter=gate`;
  };
  const land = () => {
    post("site:landed");
    el.classList.add(s.landed);
  };
  const open = () => {
    opened = true;
    el.classList.add(s.open);
    canvas.hidden = true;
    root.classList.add("world-way-open");
    frame.focus();
  };
  const listen = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void, capture = false) => {
    window.addEventListener(type, fn, capture);
    off.push(() => window.removeEventListener(type, fn, capture));
  };

  const end = () => {
    off.forEach((f) => f());
    worker?.terminate();
    el.remove();
    live = null;
    if (link.isConnected) link.focus({ preventScroll: true });
  };
  const leave = () => {
    if (me.gone) return;
    me.gone = true;
    clearTimeout(slow);
    if (!opened || !worker) {
      root.classList.remove("world-way-open");
      hold(false);
      el.classList.add(s.fade);
      setTimeout(end, 260);
      return;
    }
    // the paper closes over the world, then opens on the page exactly as it was
    canvas.hidden = false;
    me.closed = () => {
      root.classList.remove("world-way-open");
      hold(false);
      frame.remove();
      worker?.postMessage({ type: "uncover" });
    };
    me.away = end;
    worker.postMessage({ type: "cover" });
  };
  const goBack = () => {
    if (window.location.hash === HASH) window.history.back();
    else leave();
  };

  window.history.pushState(null, "", HASH);

  if (drawn) {
    const q = Math.min(window.devicePixelRatio || 1, 1.5, 1920 / window.innerWidth);
    canvas.width = Math.round(window.innerWidth * q);
    canvas.height = Math.round(window.innerHeight * q);
    const w = spare ?? newWorker();
    spare = null;
    worker = w;
    w.onmessage = ({ data }: MessageEvent<{ type: string; p?: number }>) => {
      if (data.type === "covered") {
        if (me.gone) return;
        hold(true);
        load(); // nothing is downloaded or built until the paper is down
      } else if (data.type === "level") {
        if (!me.gone && !me.failed) say.textContent = (data.p ?? 0) > 0.93 ? "Nearly there" : `Drawing the way in · ${Math.round((data.p ?? 0) * 100)}%`;
      } else if (data.type === "drawn") {
        if (me.gone) return;
        land();
        setTimeout(() => w.postMessage({ type: "flood" }), 180);
      } else if (data.type === "open") {
        if (!me.gone) open();
      } else if (data.type === "closed") me.closed?.();
      else if (data.type === "away") me.away?.();
    };
    w.onerror = () => {
      // no drawing: carry on with the still one
      worker = null;
      w.terminate();
      canvas.hidden = true;
      el.classList.add(s.still);
      if (me.gone) return;
      hold(true);
      load();
      if (ready) {
        land();
        open();
      }
    };
    const offscreen = canvas.transferControlToOffscreen();
    w.postMessage({ type: "start", canvas: offscreen, q, from: start.from, pocket: start.pocket, est: readSeconds() }, [offscreen]);
  } else {
    el.classList.add(s.still);
    say.textContent = "Loading the 3D version";
    hold(true);
    load();
  }

  listen("message", (e) => {
    if (e.source !== frame.contentWindow || e.origin !== window.location.origin) return;
    const d = e.data as { type?: string; p?: number } | null;
    if (d?.type === "world:progress") worker?.postMessage({ type: "progress", p: d.p ?? 0 });
    else if (d?.type === "world:fetched") {
      worker?.postMessage({ type: "fetched" });
      post("site:build");
    } else if (d?.type === "world:ready" && !ready && !me.gone) {
      ready = true;
      me.failed = false;
      clearTimeout(slow);
      try {
        localStorage.setItem(SECONDS_KEY, ((performance.now() - t0) / 1000).toFixed(1));
      } catch {}
      if (worker) worker.postMessage({ type: "ready" });
      else {
        land();
        open();
      }
    } else if (d?.type === "world:failed" && !ready && !me.failed) {
      me.failed = true;
      tell("The 3D version couldn’t load. You can try again, or stay on the site.");
      skip.dataset.again = "";
      skip.disabled = false;
      skip.textContent = "Try again";
    } else if (d?.type === "world:close") goBack();
  });
  listen("popstate", () => {
    if (window.location.hash !== HASH) leave();
  });
  // until the world is open, the page's own shortcuts are off and Escape means "never mind"
  listen(
    "keydown",
    (e) => {
      if (opened) return;
      e.stopImmediatePropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        goBack();
      }
    },
    true
  );
  skip.onclick = () => {
    if (me.failed) {
      me.failed = false;
      tell("Trying again");
      delete skip.dataset.again;
      skip.textContent = "Skip the drawing";
      frame.contentWindow?.location.reload();
      return;
    }
    worker?.postMessage({ type: "skip" });
    skip.disabled = true;
    skip.textContent = "Skipping when it’s ready";
    stay.focus({ preventScroll: true });
  };
  stay.onclick = goBack;
  const slow = setTimeout(() => {
    if (!ready && !me.gone && !me.failed) status.textContent = "Still loading. You can stay on the site instead.";
  }, 30000);
}

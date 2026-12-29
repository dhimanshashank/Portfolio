/**
 * The walkable 3D portfolio (the archipelago) — a secondary, "3D impression"
 * edition of this site. The classic site stays primary and links into it
 * from the avatar dock.
 *
 * It's plain static files served by this app from public/world (three.js from
 * a CDN), so it ships with every deploy at /world/index.html. Set
 * NEXT_PUBLIC_WORLD_URL only to host it somewhere else.
 *
 * The dock opens it in a full-screen frame on top of the site. Being the same
 * site, the frame shares this page's main thread, so the world only downloads
 * while the avatar walks and builds once the dock's clouds cover the screen.
 */
import { assetUrl } from "@/lib/assets";

const configured = process.env.NEXT_PUBLIC_WORLD_URL?.trim() ?? "";

/*
 * The heavy 3D files (world GLBs, textures, the avatar model, the cover
 * painting) come from the same assets domain as the site's images:
 * NEXT_PUBLIC_ASSET_URL via assetUrl(), with the same paths as in public/
 * (world/models/world.glb, avatar/avatar.glb, ...). Unset = this site serves
 * them from public/. The world page gets the same base from /world/assets.js,
 * which is built from it.
 */

export const WORLD_URL = configured || "/world/index.html";

/** Where the visitor goes from the dock (absolute). `from=site` lets the
 *  world know they came from here. */
export function worldHref(handoff = false): string {
  if (typeof window === "undefined") return "";
  const u = new URL(WORLD_URL, window.location.origin);
  u.searchParams.set("from", "site");
  if (handoff) u.searchParams.set("handoff", "1");
  return u.toString();
}

/** World files to warm before the visitor arrives: code relative to the world
 *  page, 3D files via assetUrl(). `light` goes once the invitation is on screen (fast connections only);
 *  `heavy` once they show intent (hover, focus or click on "Explore in 3D").
 *  Keep the `v=` values in step with `const V` in public/world/index.html
 *  and AVATAR_FILES in public/avatar/avatar.js. */
const THREE_CDN = "https://unpkg.com/three@0.185.1/";
export const WORLD_PRELOAD = {
  light: [
    assetUrl("world/models/world.json?v=14"),
    "assets.js",
    "look.js?v=2",
    "moves.js?v=2",
    "sound.js?v=1",
    "wake.js?v=1",
    "../avatar/avatar.js",
    THREE_CDN + "build/three.module.js",
    THREE_CDN + "build/three.core.js",
    THREE_CDN + "examples/jsm/loaders/GLTFLoader.js",
    THREE_CDN + "examples/jsm/utils/BufferGeometryUtils.js",
    THREE_CDN + "examples/jsm/libs/meshopt_decoder.module.js",
  ],
  heavy: [assetUrl("world/models/world.glb?v=14")],
};

/** Painted archipelago covers for the dock's watercolor trip (served locally from public/world/). */
export const WORLD_COVER = { wide: "/world/cover.webp?v=1", narrow: "/world/cover-m.webp?v=1" };

/**
 * Where the avatar sits for the hand-off. The world's cover uses the exact
 * same rule (`stageRect()` in public/world/index.html), so the character
 * stays put while the page underneath changes.
 */
export function stageRect(vw: number, vh: number) {
  if (vw > 760) {
    const w = Math.round(Math.min(440, Math.max(260, vw * 0.3), (vh * 0.7) / 1.25));
    const h = w * 1.25;
    return { x: vw * 0.72 - w / 2, y: vh * 0.5 - h * 0.5, w, h };
  }
  const w = Math.round(Math.min(vw * 0.6, 300, vh * 0.34));
  const h = w * 1.25;
  return { x: (vw - w) / 2, y: vh * 0.035, w, h };
}

/** Camera for the full-body view, shared by the dock and the world's cover
 *  stage so the hand-off frame matches exactly. Leaves headroom for a wave. */
export const STAGE_CAMERA = { fov: 28, pos: [0.06, 1.0, 4.1], look: [0, 0.93, 0], rotY: -0.32 } as const;

/** Avatar rig assets: the same files (and URLs) the world loads, so one download serves both. */
export const AVATAR_ASSETS = {
  model: assetUrl("avatar/avatar.glb?v=2"),
  mask: assetUrl("avatar/clothmask.png?v=1"),
};

/** Server-safe link into the 3D version, for plain <a> tags. */
export const WORLD_LINK = `${WORLD_URL}${WORLD_URL.includes("?") ? "&" : "?"}from=site`;

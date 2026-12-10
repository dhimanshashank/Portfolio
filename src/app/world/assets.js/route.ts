import { ASSET_URL } from "@/lib/assets";

/**
 * /world/assets.js: tells the static world page (public/world/index.html, via
 * public/avatar/avatar.js) where its heavy 3D files live: the same
 * NEXT_PUBLIC_ASSET_URL the rest of the site uses for its images. Empty =
 * this site's own public/ folder.
 *
 * Statically prerendered at build time, so changing the setting needs a redeploy.
 */
export const dynamic = "force-static";

export function GET() {
  const base = ASSET_URL ? `${ASSET_URL}/` : "";
  return new Response(`export const ASSET_BASE = ${JSON.stringify(base)};\n`, {
    headers: {
      "content-type": "text/javascript; charset=utf-8",
      // tiny, and must follow a redeploy at once: always revalidate (a 304 when unchanged)
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}

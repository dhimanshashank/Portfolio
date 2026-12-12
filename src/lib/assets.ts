const rawAssetBase = process.env.NEXT_PUBLIC_ASSET_URL?.trim() ?? "";

export const ASSET_URL = rawAssetBase.replace(/\/+$/, "");

export function assetUrl(path: string): string {
  if (!path) return path;
  if (/^(?:https?:)?\/\//.test(path) || path.startsWith("data:")) return path;

  const normalized = path.startsWith("/")
    ? path
    : `/${path.replace(/^\.?\//, "")}`;

  return ASSET_URL ? `${ASSET_URL}${normalized}` : normalized;
}

/**
 * Version of the drawings and illustrations. The asset host caches files for
 * a year, so when the art is re-exported this number goes up and every art
 * URL changes with it. Must match the `search` allowed in next.config.ts.
 */
export const ART_VERSION = "4";

/** URL of a drawing or illustration (public/art, public/hero), versioned. */
export function artUrl(path: string): string {
  const url = assetUrl(path);
  return ASSET_URL ? `${url}?v=${ART_VERSION}` : url;
}

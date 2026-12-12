import Image from "next/image";
import { cn } from "@/lib/utils";
import { assetUrl } from "@/lib/assets";

/** The pencil drawings of Shashank in public/art/me (see docs/character-prompts.md). */
export const ME = {
  wave: { src: assetUrl("/art/me/me-wave.webp"), w: 850, h: 1100 },
  point: { src: assetUrl("/art/me/me-point.webp"), w: 721, h: 1100 },
  think: { src: assetUrl("/art/me/me-think.webp"), w: 708, h: 1100 },
  servers: { src: assetUrl("/art/me/me-servers.webp"), w: 715, h: 1100 },
  thumbs: { src: assetUrl("/art/me/me-thumbs.webp"), w: 852, h: 1100 },
} as const;

/**
 * <MeArt pose="wave">
 *
 * One drawing, blended onto the page's paper (its white paper multiplies
 * away) with the bottom edge fading out instead of ending in a hard cut.
 * `mirror` flips it so a pointing hand can face the content it points at.
 * `motion` picks a one-off entrance from globals.css (.me-*).
 */
export function MeArt({
  pose,
  alt = "",
  className,
  mirror,
  motion,
  sizes = "220px",
  priority,
}: {
  pose: keyof typeof ME;
  alt?: string;
  className?: string;
  mirror?: boolean;
  motion?: "wave" | "pop" | "rise";
  sizes?: string;
  priority?: boolean;
}) {
  const a = ME[pose];
  return (
    <span className={cn("me-art block", mirror && "me-mirror", motion && `me-${motion}`, className)}>
      <Image src={a.src} alt={alt} width={a.w} height={a.h} sizes={sizes} priority={priority} className="h-auto w-full" />
    </span>
  );
}

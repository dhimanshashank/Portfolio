import Image from "next/image";
import { cn } from "@/lib/utils";
import { artUrl } from "@/lib/assets";

/** The pencil drawings of Shashank in public/art/me (see docs/character-prompts.md). */
export const ME = {
  wave: { src: artUrl("/art/me/me-wave-v2.webp"), w: 715, h: 800 },
  point: { src: artUrl("/art/me/me-point-v2.webp"), w: 545, h: 800 },
  think: { src: artUrl("/art/me/me-think-v2.webp"), w: 520, h: 800 },
  oops: { src: artUrl("/art/me/me-oops.webp"), w: 619, h: 800 },
  walk: { src: artUrl("/art/me/me-walk.webp"), w: 360, h: 800 },
  servers: { src: artUrl("/art/me/me-servers.webp"), w: 715, h: 1100 },
  thumbs: { src: artUrl("/art/me/me-thumbs.webp"), w: 852, h: 1100 },
} as const;

/**
 * <MeArt pose="wave">
 *
 * One drawing, blended onto the page's paper (its white paper multiplies
 * away) with the bottom edge fading out instead of ending in a hard cut.
 * `mirror` flips it so a pointing hand can face the content it points at.
 * `motion` picks a one-off entrance from globals.css (.me-*). Every drawing
 * also floats very slowly once it has settled, so it never looks pasted on.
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
  motion?: "wave" | "pop" | "rise" | "shrug" | "stroll";
  sizes?: string;
  priority?: boolean;
}) {
  const a = ME[pose];
  return (
    <span className={cn("me-art block", mirror && "me-mirror", motion && `me-${motion}`, className)}>
      <Image src={a.src} alt={alt} width={a.w} height={a.h} sizes={sizes} priority={priority} quality={90} className="h-auto w-full" />
    </span>
  );
}

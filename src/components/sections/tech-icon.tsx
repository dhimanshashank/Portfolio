/* eslint-disable @next/next/no-img-element -- tiny local SVG logos; next/image adds nothing here */
import type { Tech } from "@/lib/tech";
import { cn } from "@/lib/utils";

/** A technology logo (filled) or drawn glyph (stroked), in currentColor. */
export function TechGlyph({ tech, className }: { tech: Tech; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("shrink-0", className)}>
      {tech.style === "fill" ? (
        <path d={tech.path} fill="currentColor" />
      ) : (
        <path d={tech.path} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/**
 * The tool in colour: the full-colour logo file when there is one, else the
 * one-colour logo in its brand colour, else the drawn glyph.
 */
export function TechMark({ tech, className }: { tech: Tech; className?: string }) {
  if (tech.logo) {
    return <img src={tech.logo} alt="" aria-hidden width={24} height={24} draggable={false} className={cn("shrink-0 select-none object-contain", className)} />;
  }
  return (
    <span className={cn("inline-flex shrink-0", className)} style={{ color: tech.style === "fill" ? tech.hex : undefined }}>
      <TechGlyph tech={tech} className="h-full w-full" />
    </span>
  );
}

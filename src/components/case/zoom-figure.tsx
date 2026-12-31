"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { ImageLightbox } from "@/components/ui/image-lightbox";

/** An architecture diagram that opens full size on tap (phones can't read it inline). */
export function ZoomFigure({
  src,
  alt,
  width,
  height,
  caption,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const origin = useCallback(() => btnRef.current, []);
  return (
    <figure className="mt-6">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(0)}
        data-cursor="See it bigger"
        className="group relative block w-full overflow-hidden rounded-[18px] border border-line bg-white"
        aria-label={`Open full size: ${alt}`}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes="(max-width: 768px) 100vw, 900px"
          className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.015]"
        />
        <span className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-3 py-1.5 text-[13px] text-paper">
          Tap to zoom ⤢
        </span>
      </button>
      <figcaption className="mt-2.5 text-[14px] text-ink-4">{caption}</figcaption>
      <ImageLightbox
        images={[{ src, alt, width, height, caption }]}
        index={open}
        onIndex={setOpen}
        onClose={() => setOpen(null)}
        label={caption}
        originFor={origin}
      />
    </figure>
  );
}

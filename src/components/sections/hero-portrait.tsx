"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { artUrl } from "@/lib/assets";

/**
 * The hero drawing, with a second copy that differs only in the mouth: a
 * wider, open smile. Pointing at the card slowly fades the smile in while
 * the drawing leans in a touch. Once, shortly after the page settles, he
 * smiles on his own so people notice the drawing is alive; that one is
 * skipped with reduced motion.
 */
export function HeroPortrait() {
  const [hover, setHover] = useState(false);
  const [auto, setAuto] = useState(false);
  const [ready, setReady] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (!ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = timers.current;
    t.push(window.setTimeout(() => setAuto(true), 2200));
    t.push(window.setTimeout(() => setAuto(false), 4200));
    return () => t.splice(0).forEach(clearTimeout);
  }, [ready]);

  const on = ready && (hover || auto);

  return (
    <div
      data-pencil-pocket // the pencil that draws the way into the 3D version comes out of this pocket
      className="relative aspect-[3/4] overflow-hidden rounded-[26px] border border-line bg-paper-soft"
      onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onPointerDown={(e) => e.pointerType === "touch" && setHover((v) => !v)}
    >
      <div className="hero-face absolute inset-0" data-on={on || undefined}>
        <Image
          src={artUrl("/hero/portrait-v2.webp")}
          alt="Pencil drawing of Shashank Dhiman, arms crossed, smiling"
          fill
          priority
          sizes="(max-width: 1024px) 300px, 360px"
          quality={90}
          className="object-cover"
        />
        <Image
          src={artUrl("/hero/portrait-v2-smile.webp")}
          alt=""
          aria-hidden
          fill
          sizes="(max-width: 1024px) 300px, 360px"
          quality={90}
          onLoad={() => setReady(true)}
          className="hero-smile object-cover"
          data-on={on || undefined}
        />
      </div>
    </div>
  );
}

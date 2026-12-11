/**
 * <RollText text="Resume">
 *
 * On hover of the nearest `.roll-host`, each letter rolls up and an identical
 * copy rolls in from below, one letter after another. Screen readers get the
 * plain text once. CSS only (see .roll in globals.css).
 */
export function RollText({ text }: { text: string }) {
  return (
    <span className="roll">
      <span className="sr-only">{text}</span>
      {Array.from(text).map((ch, i) => {
        const c = ch === " " ? " " : ch;
        return (
          <span key={i} aria-hidden className="roll-ch" data-ch={c} style={{ ["--i" as string]: i }}>
            {c}
          </span>
        );
      })}
    </span>
  );
}

/** An arrow that leaves toward its direction on hover while a copy slides in behind it. */
export function SwapArrow({ dir = "out" }: { dir?: "out" | "right" }) {
  const ch = dir === "out" ? "↗" : "→";
  return (
    <span aria-hidden className={`swap-arrow swap-arrow--${dir}`}>
      <span>{ch}</span>
      <span>{ch}</span>
    </span>
  );
}

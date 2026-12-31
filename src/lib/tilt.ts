/**
 * Turning a card a few degrees toward the pointer, like a print under a lamp.
 * The angles are CSS variables: --rx/--ry for the turn, --lx/--ly for where
 * the light falls. Measure a box that is not itself turned, or the card
 * chases its own movement and shivers.
 */
export function tiltTo(el: HTMLElement, box: DOMRect, clientX: number, clientY: number, max: number) {
  const x = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
  const y = Math.min(1, Math.max(0, (clientY - box.top) / box.height));
  el.style.setProperty("--rx", `${((0.5 - y) * max).toFixed(2)}deg`);
  el.style.setProperty("--ry", `${((x - 0.5) * max).toFixed(2)}deg`);
  el.style.setProperty("--lx", `${(x * 100).toFixed(1)}%`);
  el.style.setProperty("--ly", `${(y * 100).toFixed(1)}%`);
  el.dataset.tilt = "on";
}

export function tiltRest(el: HTMLElement) {
  el.style.setProperty("--rx", "0deg");
  el.style.setProperty("--ry", "0deg");
  delete el.dataset.tilt;
}

export const canTilt = (pointerType: string) =>
  pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
